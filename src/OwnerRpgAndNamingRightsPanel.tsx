import React, { useState } from 'react';
import { ModalPortal } from './ModalPortal';
import {
  MessageSquare,
  Users,
  Shield,
  TrendingUp,
  Award,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Building2,
  Sparkles,
  DollarSign,
  Send,
  X,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Lock,
  Flame,
  RefreshCw,
  Loader2,
  Search,
  UserCheck,
  PhoneCall,
  Megaphone,
} from 'lucide-react';
import {
  ActiveSponsorContract,
  FreeAgentStaffCandidate,
  LeagueState,
  LeagueWidePoachingWireMove,
  NamingRightsOffer,
  Player,
  RpgNpcEntityType,
  RpgNpcTarget,
  SponsorContractSlotId,
  StaffMember,
  StaffRoleId,
  UdfaHiddenDevCandidate,
} from './types';
import {
  buildInitialSuperAgentRelationships,
  buildLeagueWide32TeamPoachingWire,
  buildPersonCareerDossierBundle,
  buildRpgDialogueContext,
  getOwnerDialogueName,
  personalizeOwnerDialogue,
  calculateNamingRightsWeeklyAndAnnual,
  classifyStaffCoachingArchetype,
  evaluateBears31StaffMetrics,
  evaluateSponsorContractRoi,
  getDossierPositionalRatingsAndStats,
  getLivingWorldMediaDirectory,
  getPlayerSuperAgent,
  getPositionCoachRoomTelemetry,
  isStaffPoachingCarouselWindowOpen,
  getSuperAgentNegotiationModifier,
  isStaffSeatNameVacant,
  normalizeStaffRolesAndTiers,
  RpgDialogueChoiceOption,
  syncActiveSponsorContracts,
} from './engine';
import { NoirPortraitCard } from './NoirSvgStudio';
import { evaluateStage2NegotiationBalance } from './rpgBalanceEngine';
import {
  buildStage2ReactiveDialogueBranches,
  findUdfaCandidateForTarget,
  resolveRpgNegotiationTrack,
  resolveStage3ReactiveClimax,
  RpgStage2ReactiveBranch,
  stripPositionPrefix,
  synthesizePlayerFromUdfa,
} from './narrative42Engine';
import { generateLivingWorldMediaWire } from './livingWorldMediaEngine';
import {
  buildPlayerExecutiveAnalytics64,
  buildStaffCohesionMatrixReport,
  buildStaffStrategyProfile64,
} from './executiveDossier64Engine';
import {
  PlayerDossier6TabRightPane,
  PlayerDossierLeftSidebar64,
  PlayerDossierTab64,
  StaffStrategySlidersPanel,
} from './FrontOfficeAnalytics64Panels';

// ============================================================================
// 1. UNIVERSAL "WALK THE BUILDING" FLOATING BOTTOM-RIGHT MESSAGE POP-UP (PATCH 4.2.2)
// ============================================================================

interface WalkTheBuildingBarProps {
  state: LeagueState;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  isMobileOrTablet?: boolean;
}

export const WalkTheBuildingBar: React.FC<WalkTheBuildingBarProps> = ({
  state,
  onOpenRpgModal,
  isMobileOrTablet = false,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [directoryCategory, setDirectoryCategory] = useState<RpgNpcEntityType>('PLAYER');
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const tokensLeft = state.walkAroundTokensRemaining ?? 3;
  const q = searchQuery.trim().toLowerCase();

  const playersList = state.roster
    .filter((p) =>
      !q
        ? true
        : p.name.toLowerCase().includes(q) ||
          p.pos.toLowerCase().includes(q)
    )
    .slice(0, q ? 24 : 18);

  const staffList = state.staff.filter((s) =>
    !q
      ? true
      : s.name.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q)
  );

  const rivalOwnersList = state.owners
    .filter((o) => !o.isUser)
    .filter((o) =>
      !q
        ? true
        : o.ownerName.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q) ||
          o.name.toLowerCase().includes(q) ||
          o.abbr.toLowerCase().includes(q)
    );

  const councilAndMayorList = [
    {
      id: 'MAYOR',
      name: (state.cityHall.mayorName || '').replace(/^(Mayor\s+)+/i, 'Mayor '),
      subtitle: `Mayor · ${state.cityHall.mayorApproval}% Approval`,
    },
    ...state.cityHall.council.map((c) => ({
      id: c.id,
      name: c.name,
      subtitle: `${c.district.split(' ').slice(0, 2).join(' ')} · ${c.supportScore}/100`,
    })),
  ].filter((c) =>
    !q
      ? true
      : c.name.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q)
  );

  const sponsorCeosList = (state.namingRights?.availableOffers || []).filter((sp) =>
    !q
      ? true
      : sp.ceoName.toLowerCase().includes(q) ||
        sp.companyName.toLowerCase().includes(q)
  );

  const mediaPersonalitiesList = getLivingWorldMediaDirectory(state).filter((m) =>
    !q
      ? true
      : m.name.toLowerCase().includes(q) ||
        m.outletName.toLowerCase().includes(q) ||
        m.mediaRole.toLowerCase().includes(q)
  );

  const superAgentsList = Object.values(
    state.agentRelationships || buildInitialSuperAgentRelationships()
  ).filter((ag) =>
    !q
      ? true
      : ag.agentName.toLowerCase().includes(q) ||
        ag.agencyName.toLowerCase().includes(q) ||
        ag.fullDisplayTitle.toLowerCase().includes(q)
  );

  const launchPersonMeeting = (target: RpgNpcTarget) => {
    setModalOpen(false);
    onOpenRpgModal(target);
  };

  return (
    <>
      {/* Floating Bottom-Right Walk the Building Action Button */}
      <button
        type="button"
        data-testid="walk-building-fab"
        onClick={() => setModalOpen((prev) => !prev)}
        aria-label="Open Walk the Building Face-to-Face RPG Directory"
        className={`fixed ${
          isMobileOrTablet ? 'bottom-16 right-4' : 'bottom-3.5 right-4'
        } z-30 flex items-center gap-2 px-3 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl border border-emerald-400/50 transition-all cursor-pointer`}
      >
        <MessageSquare className="w-4 h-4 shrink-0" />
        <span className="text-xs font-extrabold tracking-tight whitespace-nowrap">
          Walk Building
        </span>
        <span
          data-testid="walk-building-fab-tokens"
          className="px-1.5 py-0.5 rounded-full bg-slate-950/80 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-400/30"
        >
          {tokensLeft}/3
        </span>
      </button>

      {/* Centered Walk the Building Directory Pop-Up Modal */}
      {modalOpen && (
        <ModalPortal
          data-testid="walk-building-modal-backdrop"
          onBackdropClick={() => setModalOpen(false)}
        >
          <div
            data-testid="walk-building-modal"
            className="bg-slate-950 border border-emerald-500/40 rounded-xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
          >
            {/* Sticky Modal Header */}
            <div className="shrink-0 px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    🏢 Walk the Building — Owner Face-to-Face RPG Directory
                  </h3>
                  <div className="text-[11px] text-slate-400 flex items-center gap-2">
                    <span>Start a 3-stage face-to-face meeting across your organization or league.</span>
                    <span className="font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] shrink-0">
                      {tokensLeft}/3 Tokens
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="walk-building-modal-close-btn"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Filter Pills & Live Search Input */}
            <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  data-testid="walk-building-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search players, 31-man staff, rival owners, City Hall, or sponsor CEOs..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'PLAYER', label: `Players (${state.roster.length})` },
                    { id: 'STAFF', label: `31-Man Staff (${state.staff.length})` },
                    { id: 'MEDIA_PERSONALITY', label: `Media (${mediaPersonalitiesList.length})` },
                    { id: 'SUPER_AGENT', label: `Super-Agents (${superAgentsList.length})` },
                    { id: 'RIVAL_OWNER', label: `Rival Owners (${state.owners.filter((o) => !o.isUser).length})` },
                    { id: 'COUNCIL_MAYOR', label: 'City Hall (8)' },
                    { id: 'SPONSOR_CEO', label: `Sponsor CEOs (${(state.namingRights?.availableOffers || []).length})` },
                    { id: 'COMMISSIONER', label: 'Commissioner' },
                  ] as { id: RpgNpcEntityType; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id === 'COMMISSIONER') {
                        launchPersonMeeting({ entityType: 'COMMISSIONER', entityId: 'COMMISSIONER' });
                      } else {
                        setDirectoryCategory(tab.id);
                      }
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                      directoryCategory === tab.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Directory Grid of 1-Click Person Cards */}
            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {directoryCategory === 'PLAYER' &&
                playersList.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => launchPersonMeeting({ entityType: 'PLAYER', entityId: p.id })}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-500/50 text-left transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-amber-300">{p.pos}</span>
                        <span className="text-xs font-semibold text-white truncate">{p.name}</span>
                        {p.captainSlot && (
                          <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                            C
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {p.ovr} OVR · Morale {p.morale}
                      </div>
                    </div>
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  </button>
                ))}

              {directoryCategory === 'STAFF' &&
                staffList.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => launchPersonMeeting({ entityType: 'STAFF', entityId: s.id })}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-500/50 text-left transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono px-1 rounded bg-slate-800 text-sky-300 shrink-0">
                          T{s.bearsTier ?? 0}
                        </span>
                        <span className="text-xs font-semibold text-white truncate">{s.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{s.role}</div>
                    </div>
                    <MessageSquare className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  </button>
                ))}

              {directoryCategory === 'RIVAL_OWNER' &&
                rivalOwnersList.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => launchPersonMeeting({ entityType: 'RIVAL_OWNER', entityId: o.id })}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-500/50 text-left transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-amber-300">{o.abbr}</span>
                        <span className="text-xs font-semibold text-white truncate">{o.ownerName}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {o.city} {o.name} · Rel {o.relationship >= 0 ? `+${o.relationship}` : o.relationship}
                      </div>
                    </div>
                    <MessageSquare className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  </button>
                ))}

              {directoryCategory === 'COUNCIL_MAYOR' &&
                councilAndMayorList.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => launchPersonMeeting({ entityType: 'COUNCIL_MAYOR', entityId: c.id })}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-500/50 text-left transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{c.name}</div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">{c.subtitle}</div>
                    </div>
                    <MessageSquare className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  </button>
                ))}

              {directoryCategory === 'SPONSOR_CEO' &&
                sponsorCeosList.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    data-testid="clickable-person-name"
                    onClick={() => launchPersonMeeting({ entityType: 'SPONSOR_CEO', entityId: sp.id })}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-500/50 text-left transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{sp.ceoName}</div>
                      <div className="text-[10px] font-mono text-emerald-300 truncate">
                        {sp.companyName} · ${sp.annualCashM}M/yr
                      </div>
                    </div>
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  </button>
                ))}

              {directoryCategory === 'MEDIA_PERSONALITY' &&
                mediaPersonalitiesList.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    data-testid="clickable-person-name"
                    onClick={() =>
                      launchPersonMeeting({
                        entityType: 'MEDIA_PERSONALITY',
                        entityId: m.id,
                        contextPayload: {
                          mediaName: m.name,
                          mediaOutlet: m.outletName,
                          mediaRole: m.mediaRole,
                        },
                      })
                    }
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-amber-950/40 border border-slate-800 hover:border-amber-500/50 text-left transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{m.name}</div>
                      <div className="text-[10px] font-mono text-amber-300 truncate">
                        {m.outletName} · {m.editorialStance}
                      </div>
                    </div>
                    <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  </button>
                ))}

              {directoryCategory === 'SUPER_AGENT' &&
                superAgentsList.map((ag) => (
                  <button
                    key={ag.agentId}
                    type="button"
                    data-testid="clickable-person-name"
                    onClick={() =>
                      launchPersonMeeting({
                        entityType: 'SUPER_AGENT',
                        entityId: ag.agentId,
                      })
                    }
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{ag.agentName}</div>
                      <div className="text-[10px] font-mono text-cyan-300 truncate">
                        {ag.agencyName} · Rel {ag.relationshipScore >= 0 ? `+${ag.relationshipScore}` : ag.relationshipScore}
                      </div>
                    </div>
                    <Briefcase className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  </button>
                ))}
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
};

// Strip raw internal codes / bracket prefixes from stance headers (Patch 4.2.2)
const cleanStanceLabel = (raw?: string): string => {
  if (!raw) return 'Executive Stance';
  let s = raw.trim();
  s = s.replace(/^\d+\.\s*/, '');
  s = s.replace(/^\[[A-Z0-9_-]{5,}\s+([^\]]+)\]$/, '$1');
  s = s.replace(/\[[A-Z0-9_-]{5,}\]\s*/g, '');
  if (s.startsWith('[') && s.endsWith(']')) {
    s = s.slice(1, -1).trim();
  }
  return s || 'Executive Stance';
};

type RpgSliderMode =
  | 'WEEKLY_SUMMIT_FOOTBALL'
  | 'WEEKLY_SUMMIT_BUSINESS'
  | 'GM_FRANCHISE_TAG'
  | 'GM_FA_DRAFT'
  | 'MAYOR_STADIUM'
  | 'CEO_NAMING'
  | 'CEO_PRACTICE_FACILITY'
  | 'CEO_DEBT_CREDIT'
  | 'COACH_STAFF'
  | 'MEDIA_PRESS'
  | 'COMMISSIONER'
  | 'SUPER_AGENT'
  | 'RIVAL_OWNER'
  | 'PLAYER';

interface RpgSliderPreset {
  s1Label: string;
  s1Min: number;
  s1Max: number;
  s1Step: number;
  s1Default: number;
  s2Label: string;
  s2Min: number;
  s2Max: number;
  s2Step: number;
  s2Default: number;
  s3Label: string;
  s3Min: number;
  s3Max: number;
  s3Step: number;
  s3Default: number;
}

const getRpgSliderPreset = (
  mode: RpgSliderMode,
  ctx?: Record<string, string | number | boolean | undefined>,
  meetingCtx?: RpgNpcTarget['meetingContext']
): RpgSliderPreset => {
  if (mode === 'WEEKLY_SUMMIT_FOOTBALL') {
    const defaultEscrow = Math.min(
      10,
      Math.max(1, Math.round(Number(meetingCtx?.financialAskM || 3) * 2) / 2)
    );
    return {
      s1Label: 'Signing & Trade Escrow Pool ($M)',
      s1Min: 1,
      s1Max: 10,
      s1Step: 0.5,
      s1Default: defaultEscrow,
      s2Label: 'Cap Credit Flexibility Allocation ($M)',
      s2Min: 0.5,
      s2Max: 5,
      s2Step: 0.5,
      s2Default: 2.5,
      s3Label: `${meetingCtx?.targetUnitOrPlayer || 'Positional Unit'} Focus Intensity %`,
      s3Min: 60,
      s3Max: 100,
      s3Step: 5,
      s3Default: 85,
    };
  }
  if (mode === 'WEEKLY_SUMMIT_BUSINESS') {
    const defaultCapEx = Math.min(
      15,
      Math.max(1, Math.round(Number(meetingCtx?.financialAskM || 4.5) * 2) / 2)
    );
    const defaultDebt = Math.min(
      15,
      Math.max(1, Math.round(Number(meetingCtx?.secondaryCashDeltaM || 3) * 2) / 2)
    );
    return {
      s1Label: 'Venue & Hospitality CapEx ($M)',
      s1Min: 1,
      s1Max: 15,
      s1Step: 0.5,
      s1Default: defaultCapEx,
      s2Label: 'Syndicate Debt Paydown ($M)',
      s2Min: 1,
      s2Max: 15,
      s2Step: 0.5,
      s2Default: defaultDebt,
      s3Label: 'Suite & Corporate Yield Push %',
      s3Min: 50,
      s3Max: 100,
      s3Step: 5,
      s3Default: 80,
    };
  }
  if (mode === 'MEDIA_PRESS') {
    return {
      s1Label: 'Locker Room & Podium Access %',
      s1Min: 25,
      s1Max: 100,
      s1Step: 5,
      s1Default: 70,
      s2Label: 'Broadcast & Press Hospitality ($M)',
      s2Min: 0,
      s2Max: 2.5,
      s2Step: 0.25,
      s2Default: 0.5,
      s3Label: 'Executive Exclusives Granted',
      s3Min: 0,
      s3Max: 6,
      s3Step: 1,
      s3Default: 2,
    };
  }
  if (mode === 'COMMISSIONER') {
    return {
      s1Label: 'League Initiative & Host Bid Support %',
      s1Min: 50,
      s1Max: 100,
      s1Step: 5,
      s1Default: 80,
      s2Label: 'League Compliance Horizon (Years)',
      s2Min: 3,
      s2Max: 15,
      s2Step: 1,
      s2Default: 8,
      s3Label: 'Grassroots & Civic Charity Fund ($M)',
      s3Min: 0.5,
      s3Max: 5.0,
      s3Step: 0.5,
      s3Default: 1.5,
    };
  }
  if (mode === 'SUPER_AGENT') {
    return {
      s1Label: 'Guaranteed Bonus Structure %',
      s1Min: 40,
      s1Max: 90,
      s1Step: 5,
      s1Default: 65,
      s2Label: 'Contract Horizon Target (Years)',
      s2Min: 1,
      s2Max: 5,
      s2Step: 1,
      s2Default: 3,
      s3Label: 'VIP Client Retainer / Goodwill ($M)',
      s3Min: 0.25,
      s3Max: 4.0,
      s3Step: 0.25,
      s3Default: 1.0,
    };
  }
  if (mode === 'CEO_PRACTICE_FACILITY') {
    const nextTier = Math.min(4, Math.max(2, Number(ctx?.currentTier || 1) + 1));
    return {
      s1Label: 'Target Practice Facility Tier (Tier 2 to Tier 4)',
      s1Min: 2,
      s1Max: 4,
      s1Step: 1,
      s1Default: nextTier,
      s2Label: 'Sports Science & Sub-Room CapEx ($5M - $40M)',
      s2Min: 5,
      s2Max: 40,
      s2Step: 5,
      s2Default: 15,
      s3Label: 'Player Dining & Family Lounge Perks ($1M - $10M)',
      s3Min: 1,
      s3Max: 10,
      s3Step: 1,
      s3Default: 3,
    };
  }
  if (mode === 'CEO_DEBT_CREDIT') {
    return {
      s1Label: 'Debt Principal Paydown ($M)',
      s1Min: 10,
      s1Max: 250,
      s1Step: 10,
      s1Default: 50,
      s2Label: 'Target Interest Rate Reduction (bps)',
      s2Min: 25,
      s2Max: 200,
      s2Step: 25,
      s2Default: 75,
      s3Label: 'Escrow Reserve Buffer ($M)',
      s3Min: 5,
      s3Max: 50,
      s3Step: 5,
      s3Default: 15,
    };
  }
  if (mode === 'GM_FRANCHISE_TAG') {
    const defaultApy = Math.min(
      45,
      Math.max(5, Math.round((Number(ctx?.marketAavM || ctx?.tagCostM || 18) || 18) * 2) / 2)
    );
    const defaultBonus = Math.min(45, Math.max(4, Math.round(defaultApy * 0.7)));
    return {
      s1Label: 'Extension Offer APY ($M)',
      s1Min: 5,
      s1Max: 45,
      s1Step: 0.5,
      s1Default: defaultApy,
      s2Label: 'Guaranteed Signing Bonus ($M)',
      s2Min: 2,
      s2Max: 45,
      s2Step: 1,
      s2Default: defaultBonus,
      s3Label: 'Contract Length (Years)',
      s3Min: 1,
      s3Max: 5,
      s3Step: 1,
      s3Default: 3,
    };
  }
  if (mode === 'GM_FA_DRAFT') {
    return {
      s1Label: 'Wave-1 UFA Budget ($M)',
      s1Min: 10,
      s1Max: 120,
      s1Step: 5,
      s1Default: 45,
      s2Label: 'Max Signing Bonus Escrow ($M)',
      s2Min: 5,
      s2Max: 60,
      s2Step: 2.5,
      s2Default: 17.5,
      s3Label: 'Core Starter Retention %',
      s3Min: 50,
      s3Max: 100,
      s3Step: 5,
      s3Default: 80,
    };
  }
  if (mode === 'MAYOR_STADIUM') {
    return {
      s1Label: 'Team Private CapEx Share %',
      s1Min: 20,
      s1Max: 85,
      s1Step: 5,
      s1Default: 45,
      s2Label: 'Lease Commitment (Years)',
      s2Min: 10,
      s2Max: 35,
      s2Step: 1,
      s2Default: 20,
      s3Label: 'Civic Community Fund ($M)',
      s3Min: 0.5,
      s3Max: 10,
      s3Step: 0.5,
      s3Default: 2.5,
    };
  }
  if (mode === 'CEO_NAMING') {
    return {
      s1Label: 'Annual Rights Fee Ask ($M)',
      s1Min: 8,
      s1Max: 35,
      s1Step: 1,
      s1Default: 18,
      s2Label: 'Contract Term (Years)',
      s2Min: 5,
      s2Max: 20,
      s2Step: 1,
      s2Default: 10,
      s3Label: 'VIP Suite Inclusion Count',
      s3Min: 1,
      s3Max: 8,
      s3Step: 1,
      s3Default: 3,
    };
  }
  if (mode === 'COACH_STAFF') {
    return {
      s1Label: 'Playcall/Dept Autonomy %',
      s1Min: 50,
      s1Max: 100,
      s1Step: 5,
      s1Default: 80,
      s2Label: 'Annual Pay Raise ($M)',
      s2Min: 0.25,
      s2Max: 3.5,
      s2Step: 0.25,
      s2Default: 1.25,
      s3Label: 'Staff Hiring Budget ($M)',
      s3Min: 0.5,
      s3Max: 5.0,
      s3Step: 0.25,
      s3Default: 2.0,
    };
  }
  if (mode === 'RIVAL_OWNER') {
    return {
      s1Label: 'Vote Coalition Pledge %',
      s1Min: 50,
      s1Max: 100,
      s1Step: 5,
      s1Default: 75,
      s2Label: 'Accord Term (Years)',
      s2Min: 3,
      s2Max: 15,
      s2Step: 1,
      s2Default: 8,
      s3Label: 'Boardroom Sweetener ($M)',
      s3Min: 0.5,
      s3Max: 5.0,
      s3Step: 0.25,
      s3Default: 1.5,
    };
  }
  return {
    s1Label: 'Weekly Target/Snap Share',
    s1Min: 4,
    s1Max: 15,
    s1Step: 1,
    s1Default: 9,
    s2Label: 'Morale Cash Bonus ($M)',
    s2Min: 0.25,
    s2Max: 3.0,
    s2Step: 0.25,
    s2Default: 1.0,
    s3Label: 'Extension APY Target ($M)',
    s3Min: 4,
    s3Max: 35,
    s3Step: 1,
    s3Default: 14,
  };
};

// ============================================================================
// 2. EXECUTIVE FACE-TO-FACE RPG DIALOGUE MODAL 2.0 (3-STAGE MULTI-TURN BRANCHING & LIVE COUNTER-OFFER SLIDERS)
// ============================================================================

interface OwnerRpgDialogueModalProps {
  state: LeagueState;
  target: RpgNpcTarget;
  onClose: () => void;
  onResolveAndClose?: (target: RpgNpcTarget) => void;
  onSelectChoice: (target: RpgNpcTarget, choice: RpgDialogueChoiceOption) => void;
  onSubmitCustomStatement: (target: RpgNpcTarget, customText: string) => void;
  onExecuteLeaseCrossroadsAction?: (
    actionId:
      | 'SIGN_5YR_BRIDGE_LEASE'
      | 'SIGN_15YR_RENO_GRANT_LEASE'
      | 'BREAK_GROUND_30YR_NEW_MEGAPLEX'
      | 'TRIGGER_RELOCATION_CROSSROADS_ULTIMATUM'
  ) => void;
  onQuickPromotePlayerToStarter?: (playerId: string) => void;
  onQuickOpenContractModal?: (
    playerId: string,
    mode: 'restructure' | 'extend' | 'cut'
  ) => void;
  onQuickShopOrTradePlayer?: (playerId: string) => void;
  onQuickTogglePracticeSquad?: (playerId: string) => void;
  onSwitchRpgTarget?: (nextTarget: RpgNpcTarget) => void;
  onPromoteStaffInternally?: (sourceId: StaffRoleId, targetRoleId: StaffRoleId) => void;
  onOpenStaffHireModal?: (staff: StaffMember) => void;
  onOpenTradeDeskForTeam?: (rivalTeamId: string) => void;
  onSignHiddenDevUdfa?: (
    udfa: UdfaHiddenDevCandidate,
    destination?: 'ROSTER' | 'PRACTICE_SQUAD'
  ) => void;
}

export const OwnerRpgDialogueModal: React.FC<OwnerRpgDialogueModalProps> = ({
  state,
  target,
  onClose,
  onResolveAndClose,
  onSelectChoice,
  onSubmitCustomStatement,
  onExecuteLeaseCrossroadsAction,
  onQuickPromotePlayerToStarter,
  onQuickOpenContractModal,
  onQuickShopOrTradePlayer,
  onQuickTogglePracticeSquad,
  onSwitchRpgTarget,
  onPromoteStaffInternally,
  onOpenStaffHireModal,
  onOpenTradeDeskForTeam,
  onSignHiddenDevUdfa,
}) => {
  const profile = buildRpgDialogueContext(state, target);

  const sliderMode: RpgSliderMode =
    target.meetingContext?.sourceKind === 'WEEKLY_SUMMIT' &&
    target.meetingContext.summitCard === 'FOOTBALL_OPS'
      ? 'WEEKLY_SUMMIT_FOOTBALL'
      : target.meetingContext?.sourceKind === 'WEEKLY_SUMMIT' &&
        target.meetingContext.summitCard === 'BUSINESS_OPS'
      ? 'WEEKLY_SUMMIT_BUSINESS'
      : profile.topicId === 'CEO_PRACTICE_FACILITY_UPGRADE'
      ? 'CEO_PRACTICE_FACILITY'
      : profile.topicId === 'CEO_DEBT_AND_CREDIT_REFINANCE'
      ? 'CEO_DEBT_CREDIT'
      : profile.topicId === 'GM_FRANCHISE_TAG_DECISION'
      ? 'GM_FRANCHISE_TAG'
      : profile.topicId === 'GM_FREE_AGENCY_CAP_FLOOR' ||
        profile.topicId === 'GM_CBA_FLOOR_COMPLIANCE' ||
        profile.topicId === 'GM_DRAFT_PROSPECT_PITCH' ||
        profile.topicId === 'GM_HIGH_CONVICTION_SLEEPER' ||
        (target.entityType === 'STAFF' && target.entityId === 'gm')
      ? 'GM_FA_DRAFT'
      : profile.topicId === 'MAYOR_STADIUM_LEASE_AND_BONDS' ||
        target.entityType === 'COUNCIL_MAYOR'
      ? 'MAYOR_STADIUM'
      : profile.topicId === 'CEO_STADIUM_NAMING_RIGHTS' ||
        target.entityType === 'SPONSOR_CEO'
      ? 'CEO_NAMING'
      : target.entityType === 'STAFF' || target.entityType === 'RIVAL_STAFF'
      ? 'COACH_STAFF'
      : target.entityType === 'MEDIA_PERSONALITY'
      ? 'MEDIA_PRESS'
      : target.entityType === 'COMMISSIONER'
      ? 'COMMISSIONER'
      : target.entityType === 'SUPER_AGENT'
      ? 'SUPER_AGENT'
      : target.entityType === 'RIVAL_OWNER'
      ? 'RIVAL_OWNER'
      : 'PLAYER';

  const sliderPreset = getRpgSliderPreset(sliderMode, target.contextPayload, target.meetingContext);

  const stage1CommittedRef = React.useRef(false);
  const [customInput, setCustomInput] = useState('');
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [dossierTab, setDossierTab] = useState<'OVERVIEW' | 'CAREER_STATS' | 'ACCOMPLISHMENTS'>(
    'OVERVIEW'
  );
  const [playerDossierTab64, setPlayerDossierTab64] = useState<PlayerDossierTab64>(() =>
    target.forcedTopicId || target.contextPayload?.openRpgTab || target.meetingContext ? 'RPG' : 'PROFILE'
  );
  const [selectedStance, setSelectedStance] = useState<RpgDialogueChoiceOption | null>(null);
  const [climaxResult, setClimaxResult] = useState<{
    outcomeType: 'HANDSHAKE_DEAL' | 'BLUFF_WIN' | 'BLUFF_BACKFIRE';
    title: string;
    npcClimaxLine: string;
    summaryTerms: string;
    effectTag: string;
  } | null>(null);

  // Stage 2 Interactive Counter-Offer Sliders (dynamically mapped to active topicId & NPC)
  const [slider1, setSlider1] = useState<number>(sliderPreset.s1Default);
  const [slider2, setSlider2] = useState<number>(sliderPreset.s2Default);
  const [slider3, setSlider3] = useState<number>(sliderPreset.s3Default);

  const [aiNarrativeLoading, setAiNarrativeLoading] = useState(false);
  const [aiNarrativeError, setAiNarrativeError] = useState<string | null>(null);
  const [aiNarrativeOverride, setAiNarrativeOverride] = useState<{
    openingLine: string;
    stage2Pushback: string;
    contextHeadline?: string;
  } | null>(null);

  React.useEffect(() => {
    const p = getRpgSliderPreset(sliderMode, target.contextPayload, target.meetingContext);
    stage1CommittedRef.current = false;
    setStage(1);
    setDossierTab('OVERVIEW');
    setPlayerDossierTab64(
      target.forcedTopicId || target.contextPayload?.openRpgTab || target.meetingContext ? 'RPG' : 'PROFILE'
    );
    setSelectedStance(null);
    setClimaxResult(null);
    setAiNarrativeOverride(null);
    setAiNarrativeError(null);
    setSlider1(p.s1Default);
    setSlider2(p.s2Default);
    setSlider3(p.s3Default);
  }, [
    target.entityType,
    target.entityId,
    target.forcedTopicId,
    target.contextPayload?.openRpgTab,
    target.meetingContext?.sourceId,
    target.meetingContext?.sourceInboxId,
    sliderMode,
    state.week,
    state.phase,
  ]);
  const liveAiEnabled = Boolean(state.leagueSettings?.enableLiveGeminiNarrative);
  const logKey = `${target.entityType}_${target.entityId}`;
  const historyLogs = state.rpgConversationLogs?.[logKey] || [];
  const tokensLeft = state.walkAroundTokensRemaining ?? 3;
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];

  // Check active or broken promises in ownerPromisesLedger for this specific NPC
  const npcPromises = (state.ownerPromisesLedger || []).filter(
    (pr) =>
      pr.targetId === target.entityId ||
      pr.targetName.toLowerCase() === profile.name.toLowerCase()
  );
  const activeNpcPromise = npcPromises.find((pr) => pr.status === 'ACTIVE_PROMISE');
  const brokenNpcGrudge = npcPromises.find((pr) => pr.status === 'BROKEN_GRUDGE');

  // Identify UDFA candidate (if clicked from Undrafted Free Agent Hidden Gems or UDFA pool)
  const matchedUdfaCandidate: UdfaHiddenDevCandidate | undefined = React.useMemo(() => {
    if (target.entityType !== 'PLAYER' && target.entityType !== 'RIVAL_PLAYER') return undefined;
    return findUdfaCandidateForTarget(state, target);
  }, [target, state]);

  // Identify specific player/staff metadata across all pools for Comic-Noir SVG portrait + Full Dossier
  const matchedPlayer: Player | undefined = React.useMemo(() => {
    if (target.entityType !== 'PLAYER' && target.entityType !== 'RIVAL_PLAYER') return undefined;
    const direct =
      state.roster.find((p) => p.id === target.entityId) ||
      (state.practiceSquad || []).find((p) => p.id === target.entityId) ||
      (state.expiringContractsPool || []).find((e) => e.player.id === target.entityId)?.player ||
      (state.proceduralFreeAgentPool || []).find((p) => p.id === target.entityId) ||
      state.waiverWire.find((w) => w.player.id === target.entityId)?.player ||
      state.owners.flatMap((o) => o.rivalRoster || []).find((p) => p.id === target.entityId) ||
      Object.values(state.allTeamsLeagueRosters || {})
        .flatMap((org) => [...(org?.roster || []), ...(org?.practiceSquad || [])])
        .find((p) => p.id === target.entityId);
    if (direct) return direct;

    if (matchedUdfaCandidate) {
      return synthesizePlayerFromUdfa(matchedUdfaCandidate);
    }

    const draftPr = (state.customDraftClass || []).find((pr) => pr.id === target.entityId);
    if (draftPr) {
      return {
        id: draftPr.id,
        name: draftPr.name,
        pos: draftPr.pos,
        unit: ['QB', 'RB', 'WR', 'TE', 'OL'].includes(draftPr.pos)
          ? 'OFF'
          : draftPr.pos === 'K' || draftPr.pos === 'P'
          ? 'ST'
          : 'DEF',
        age: draftPr.age,
        accruedSeasons: 0,
        ovr: draftPr.ovr,
        pot: draftPr.pot,
        durability: 88,
        schemeFit: 82,
        morale: 84,
        fatigue: 5,
        pitchCount: false,
        captainSlot: null,
        captainStars: 0,
        suspendedGames: 0,
        suspensionReason: null,
        injuryWeeks: 0,
        injuryType: null,
        baseSalary: 1.25,
        signingBonusProrated: 1.5,
        guaranteedRemaining: 6.0,
        yearsLeft: 4,
        personalityArchetype: 'Quiet Lunch-Pail Pro',
        leadership: 75,
        egoVolatility: 40,
        xp: 50,
        college: draftPr.college,
        almaMaterCollege: draftPr.almaMaterCollege || draftPr.college,
        hometownCity: draftPr.hometownCity,
        hometownState: draftPr.hometownState,
      };
    }

    if (target.contextPayload?.playerName) {
      const pos = String(target.contextPayload.playerPos || 'WR') as Player['pos'];
      const ovr = Number(target.contextPayload.playerOvr || 56);
      const pot = Number(target.contextPayload.playerPot || Math.min(82, ovr + 14));
      return {
        id: target.entityId,
        name: String(target.contextPayload.playerName),
        pos,
        unit: ['QB', 'RB', 'WR', 'TE', 'OL'].includes(pos)
          ? 'OFF'
          : pos === 'K' || pos === 'P'
          ? 'ST'
          : 'DEF',
        age: Number(target.contextPayload.playerAge || 22),
        accruedSeasons: 0,
        ovr,
        pot,
        durability: 84,
        schemeFit: 80,
        morale: 84,
        fatigue: 0,
        pitchCount: false,
        captainSlot: null,
        captainStars: 0,
        suspendedGames: 0,
        suspensionReason: null,
        injuryWeeks: 0,
        injuryType: null,
        baseSalary: 0.88,
        signingBonusProrated: 0.12,
        guaranteedRemaining: 0.25,
        yearsLeft: 3,
        personalityArchetype: 'Quiet Lunch-Pail Pro',
        leadership: 70,
        egoVolatility: 25,
        xp: 0,
        college: String(target.contextPayload.college || 'State University'),
        almaMaterCollege: String(target.contextPayload.college || 'State University'),
      };
    }
    return undefined;
  }, [target.entityType, target.entityId, target.contextPayload, matchedUdfaCandidate, state]);

  const matchedStaff: StaffMember | undefined = React.useMemo(() => {
    if (target.entityType !== 'STAFF') return undefined;
    if (
      target.entityId === 'ceo' ||
      target.entityId === 'team_president' ||
      target.entityId === 'president'
    ) {
      const exec =
        target.entityId === 'ceo' ? state.cSuite?.ceo : state.cSuite?.president;
      if (exec) {
        const primaryRating =
          target.entityId === 'ceo'
            ? exec.capitalMarketsRating || 84
            : exec.corporatePartnerships || 84;
        return {
          id: target.entityId === 'ceo' ? 'gm' : 'hc',
          role: exec.roleTitle,
          dept: 'Front Office',
          name: exec.name,
          age: exec.age,
          rating: primaryRating,
          teachingRating:
            target.entityId === 'ceo'
              ? exec.escrowDiscipline || 82
              : exec.venueOperations || 82,
          schemeAdaptation:
            target.entityId === 'ceo'
              ? exec.boardroomInfluence || 83
              : exec.civicLobbying || 83,
          ownerRelationship: exec.ownerRelationship,
          trustScore: exec.trust,
          ambition: 'Loyal Veteran',
          salary: exec.salaryM,
          years: exec.yearsRemaining,
          desc: exec.archetype,
          almaMaterCollege: exec.almaMaterCollege,
          hometownCity: exec.hometownCity,
          hometownState: exec.hometownState,
        };
      }
    }
    const direct =
      state.staff.find((s) => s.id === target.entityId) ||
      Object.values(state.allTeamsLeagueRosters || {})
        .flatMap((org) => org?.staff || [])
        .find((s) => s.id === target.entityId);
    if (direct) return direct;

    const faCand = (state.staffMarketplace?.freeAgentPool || []).find(
      (c) => c.id === target.entityId
    );
    if (faCand) {
      return {
        id:
          faCand.roleId === 'ceo' || faCand.roleId === 'team_president'
            ? 'hc'
            : faCand.roleId,
        role: faCand.roleLabel,
        dept: 'Coaching',
        name: faCand.name,
        age: faCand.age,
        rating: faCand.rating,
        teachingRating: faCand.teachingRating,
        schemeAdaptation: faCand.schemeAdaptation,
        ownerRelationship: 20,
        trustScore: 70,
        ambition: 'HC Aspirant',
        salary: faCand.desiredSalaryM,
        years: 3,
        desc: `${faCand.specialtyTrait} · ${faCand.schemeFit}`,
        almaMaterCollege: faCand.almaMaterCollege,
        hometownCity: faCand.hometownCity,
        hometownState: faCand.hometownState,
        isFormerNfuPlayer: faCand.isFormerNfuPlayer,
        formerNfuPlayerBadge: faCand.formerNfuPlayerBadge,
        formerNfuCareerSeasons: faCand.formerNfuCareerSeasons,
      };
    }
    return state.staff[0];
  }, [target.entityType, target.entityId, state]);

  const playerDossier = React.useMemo(
    () => (matchedPlayer ? getDossierPositionalRatingsAndStats(matchedPlayer, state) : null),
    [matchedPlayer, state]
  );

  const playerAnalytics64 = React.useMemo(
    () => (matchedPlayer ? buildPlayerExecutiveAnalytics64(matchedPlayer, state) : null),
    [matchedPlayer, state]
  );

  const matchedCSuiteExec = React.useMemo(() => {
    if (target.entityType !== 'STAFF') return null;
    if (target.entityId === 'ceo') return state.cSuite?.ceo || null;
    if (target.entityId === 'team_president' || target.entityId === 'president') {
      return state.cSuite?.president || null;
    }
    return null;
  }, [target.entityType, target.entityId, state.cSuite]);

  const staffStrategy64 = React.useMemo(
    () =>
      matchedStaff
        ? buildStaffStrategyProfile64(matchedStaff, state, matchedCSuiteExec)
        : null,
    [matchedStaff, state, matchedCSuiteExec]
  );

  const careerDossier = React.useMemo(
    () => buildPersonCareerDossierBundle(state, target),
    [state, target]
  );

  // Update 5.5: Specialized Dossier Context for Position Coaches, Media, Commissioner, Super-Agents & Rival Entities
  const matchedPlayerRivalOwner = React.useMemo(() => {
    if (!matchedPlayer) return null;
    if (
      state.roster.some((p) => p.id === matchedPlayer.id) ||
      (state.practiceSquad || []).some((p) => p.id === matchedPlayer.id)
    ) {
      return null;
    }
    const payloadTeamId = String(target.contextPayload?.rivalTeamId || '');
    if (payloadTeamId) {
      const byPayload = state.owners.find((o) => o.id === payloadTeamId && !o.isUser);
      if (byPayload) return byPayload;
    }
    return (
      state.owners.find(
        (o) =>
          !o.isUser &&
          ((o.rivalRoster || []).some((p) => p.id === matchedPlayer.id) ||
            (state.allTeamsLeagueRosters?.[o.id]?.roster || []).some(
              (p) => p.id === matchedPlayer.id
            ))
      ) || null
    );
  }, [matchedPlayer, state, target.contextPayload]);

  const matchedPositionCoachTelemetry = React.useMemo(() => {
    if (!matchedStaff) return null;
    const archetype = classifyStaffCoachingArchetype(matchedStaff);
    if (archetype !== 'POSITION_COACH_TIER4_5') return null;
    return getPositionCoachRoomTelemetry(state, matchedStaff);
  }, [matchedStaff, state]);

  const matchedMediaProfile = React.useMemo(() => {
    if (target.entityType !== 'MEDIA_PERSONALITY') return null;
    const dir = getLivingWorldMediaDirectory(state);
    return (
      dir.find(
        (m) =>
          m.id === target.entityId ||
          m.name.toLowerCase() === String(target.contextPayload?.mediaName || '').toLowerCase()
      ) || dir[0] || null
    );
  }, [target.entityType, target.entityId, target.contextPayload, state]);

  const matchedSuperAgentInfo = React.useMemo(() => {
    if (target.entityType !== 'SUPER_AGENT') return null;
    const relMap = state.agentRelationships || buildInitialSuperAgentRelationships();
    const entry =
      relMap[target.entityId] ||
      Object.values(relMap).find(
        (a) =>
          a.agentId === target.entityId ||
          a.agentName.toLowerCase() === String(target.contextPayload?.agentName || '').toLowerCase()
      ) ||
      Object.values(relMap)[0];
    if (!entry) return null;
    const userClients = state.roster
      .filter((p) => getPlayerSuperAgent(p).agentId === entry.agentId)
      .sort((a, b) => b.ovr - a.ovr);
    const leagueClients = state.owners
      .filter((o) => !o.isUser)
      .flatMap((o) =>
        (state.allTeamsLeagueRosters?.[o.id]?.roster || o.rivalRoster || [])
          .filter((p) => p.ovr >= 82 && getPlayerSuperAgent(p).agentId === entry.agentId)
          .map((p) => ({ player: p, teamAbbr: o.abbr, teamId: o.id }))
      )
      .sort((a, b) => b.player.ovr - a.player.ovr)
      .slice(0, 6);
    return { entry, userClients, leagueClients };
  }, [target.entityType, target.entityId, target.contextPayload, state]);

  const matchedRivalStaffInfo = React.useMemo(() => {
    if (target.entityType !== 'RIVAL_STAFF') return null;
    const payloadTeamId = String(target.contextPayload?.rivalTeamId || '');
    const owner =
      state.owners.find((o) => o.id === payloadTeamId) ||
      state.owners.find((o) =>
        (state.allTeamsLeagueRosters?.[o.id]?.staff || []).some((s) => s.id === target.entityId)
      ) ||
      state.owners.find((o) => !o.isUser);
    const staffMember = owner
      ? (state.allTeamsLeagueRosters?.[owner.id]?.staff || []).find(
          (s) => s.id === target.entityId || s.role === target.contextPayload?.staffRole
        ) || (state.allTeamsLeagueRosters?.[owner.id]?.staff || [])[0]
      : undefined;
    return { owner, staffMember };
  }, [target.entityType, target.entityId, target.contextPayload, state]);

  // Stage 1 Situational & Memory-Aware Opener enrichment
  const memoryCalloutLine = brokenNpcGrudge
    ? ` [GRUDGE MEMORY CALLOUT]: "And don't think I forgot how you broke our Week ${brokenNpcGrudge.createdWeek} agreement ('${brokenNpcGrudge.promiseText}'). Your word carries a deficit at this desk."`
    : activeNpcPromise
    ? ` [ACTIVE PACT REMINDER]: "Keep in mind we still have our Week ${activeNpcPromise.createdWeek} commitment on the books ('${activeNpcPromise.promiseText}', due Wk ${activeNpcPromise.dueWeek})."`
    : '';

  const handleGenerateLiveAiNarrative = async () => {
    setAiNarrativeLoading(true);
    setAiNarrativeError(null);
    try {
      const resp = await fetch('/api/narrative/rpg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicId: profile.topicId,
          topicBadgeLabel: profile.topicBadgeLabel,
          npcName: profile.name,
          npcRole: profile.titleRole,
          teamName: `${userTeam.city} ${userTeam.name}`,
          seasonYear: state.seasonYear,
          phase: state.phase,
          week: state.week,
          record: `${userTeam.wins}-${userTeam.losses}`,
          isReigningChampion: Boolean(state.isReigningChampion),
          lastSeasonSummary: state.lastSeasonSummary || null,
          relationship: profile.relationship,
          trust: profile.trust,
          contextAlertNote: profile.contextAlertNote,
          deterministicOpening: profile.openingDialogue,
          selectedStance: selectedStance?.tagLabel || null,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.openingLine) {
        throw new Error(
          data.error || `Live Gemini RPG response failed (HTTP ${resp.status}).`
        );
      }
      setAiNarrativeOverride({
        openingLine: data.openingLine,
        stage2Pushback: data.stage2Pushback || '',
        contextHeadline: data.contextHeadline || '',
      });
    } catch (err) {
      setAiNarrativeError(
        err instanceof Error
          ? err.message
          : 'Live Gemini AI service unavailable. Deterministic dialogue remains active.'
      );
    } finally {
      setAiNarrativeLoading(false);
    }
  };

  // Stage 2 NPC Pushback & Counter-Offer Configuration (strictly topic-locked first)
  const getStage2PushbackText = (stance: RpgDialogueChoiceOption | null) => {
    const stanceId = stance?.id || 'MAKE_DEAL';
    if (aiNarrativeOverride?.stage2Pushback) {
      return aiNarrativeOverride.stage2Pushback;
    }
    if (profile.stage2PushbackByStance && profile.stage2PushbackByStance[stanceId]) {
      return profile.stage2PushbackByStance[stanceId];
    }
    if (target.entityType === 'PLAYER') {
      if (stanceId === 'EMPOWER') {
        return `"Words in the hallway sound great, Boss, but my agent wants concrete assurances on paper. If I'm the focal point of this Sunday's gameplan, lock in my weekly target/snap share and put a performance morale retainer in escrow right now."`;
      }
      if (stanceId === 'ACCOUNTABILITY') {
        return `"You want to question my tape in front of the position room? Fine—I'll own every rep on Sunday. But if I deliver, I want guaranteed scheme volume and an in-season extension framework on the table."`;
      }
      if (stanceId === 'THREATEN') {
        return `"Threatening my spot on the 53-man depth chart is a dangerous game when my agent has three contenders calling. Put a real incentive structure on the desk or see if your bluff holds up."`;
      }
      return `"Let's cut through the noise and talk numbers. Set the weekly target/snap guarantee, the immediate cash bonus escrow, and the extension APY benchmark below—if the offer respects my value, we shake hands today."`;
    }
    if (target.entityType === 'STAFF') {
      if (stanceId === 'EMPOWER') {
        return `"I appreciate the vote of confidence, ${getOwnerDialogueName(state)}. To turn that support into wins, I need codified scheme autonomy, an immediate contract adjustment, and an analytics/assistant budget boost."`;
      }
      if (stanceId === 'ACCOUNTABILITY' || stanceId === 'THREATEN') {
        return `"Every coach in this building knows the standard. If my neck is on the chopping block this Sunday, then give me the autonomy and the staff resources to call the game my way."`;
      }
      return `"Let's structure the terms cleanly. Dial in my play-calling/department autonomy pledge, annual salary bump, and assistant/analytics resource allocation below."`;
    }
    if (target.entityType === 'MEDIA_PERSONALITY') {
      return `"Look, I have a broadcast slot and a national column to file tonight. Dial in the locker-room access tier, media hospitality budget, and exclusive sit-down quota below and I'll shape the coverage accordingly."`;
    }
    if (target.entityType === 'COMMISSIONER') {
      return `"Park Avenue balances 32 franchises and billion-dollar broadcast partners. Set your league initiative support, compliance commitment window, and civic grassroots pledge below so we can log this formally."`;
    }
    if (target.entityType === 'SUPER_AGENT') {
      return `"My clients don't sign on locker-room speeches—they sign on guaranteed cash and structure. Dial in the guaranteed bonus percentage, term length, and VIP client goodwill retainer below."`;
    }
    if (target.entityType === 'RIVAL_OWNER') {
      return `"Nothing in the 32-Owner Boardroom comes free, my friend. If you want my bloc's vote on your resolution—or a clean division corridor—put the reciprocal vote IOU and hospitality/draft sweetener on the table."`;
    }
    return `"City Hall answers to the taxpayers and bond rating agencies first. Adjust the Public Stadium Bond share, the Property Tax Abatement window, and your Youth & Civic Community Foundation pledge so we can sell this package at the podium."`;
  };

  // Compute live slider deal summary, total cash cost, and acceptance / bluff odds (topic-matched)
  const negotiatedTermsSummary =
    sliderMode === 'WEEKLY_SUMMIT_FOOTBALL'
      ? `$${slider1.toFixed(1)}M Signing & Trade Escrow · +$${slider2.toFixed(1)}M Cap Credit Flexibility · ${slider3}% ${target.meetingContext?.targetUnitOrPlayer || 'Unit'} Focus`
      : sliderMode === 'WEEKLY_SUMMIT_BUSINESS'
      ? `$${slider1.toFixed(1)}M Venue CapEx · $${slider2.toFixed(1)}M Syndicate Debt Paydown · ${slider3}% Suite Yield Push`
      : sliderMode === 'MEDIA_PRESS'
      ? `${slider1}% Locker Room & Podium Access · $${slider2.toFixed(2)}M Media Hospitality · ${slider3} Executive Exclusives`
      : sliderMode === 'COMMISSIONER'
      ? `${slider1}% League Initiative Support · ${slider2}-Yr Compliance Horizon · $${slider3.toFixed(1)}M Grassroots Charity Fund`
      : sliderMode === 'SUPER_AGENT'
      ? `${slider1}% Guaranteed Bonus Structure · ${slider2}-Yr Contract Horizon · $${slider3.toFixed(2)}M VIP Agency Retainer`
      : sliderMode === 'CEO_PRACTICE_FACILITY'
      ? `Upgrade Practice HQ to Tier ${Math.round(slider1)} · $${slider2}M Sports Science & Sub-Room CapEx · $${slider3}M Player Dining & Family Lounge Perks`
      : sliderMode === 'CEO_DEBT_CREDIT'
      ? `$${slider1}M Debt Principal Paydown · -${slider2} bps Syndicate Rate Reduction · $${slider3}M Escrow Reserve Buffer`
      : sliderMode === 'GM_FRANCHISE_TAG'
      ? selectedStance?.id === 'EMPOWER'
        ? `Exclusive 1-Yr Franchise Tag on ${String(target.contextPayload?.playerPos || '')} ${String(target.contextPayload?.playerName || 'Star')} ($${Number(target.contextPayload?.tagCostM || slider1).toFixed(1)}M Guaranteed)`
        : selectedStance?.id === 'THREATEN'
        ? `Save Franchise Tag & Let ${String(target.contextPayload?.playerName || 'Player')} Test Open Market (Target Comp Pick)`
        : `$${slider1.toFixed(1)}M/yr Extension APY · $${slider2.toFixed(0)}M Guaranteed Signing Bonus · ${slider3}-Yr Term`
      : sliderMode === 'GM_FA_DRAFT'
      ? `$${slider1}M Wave-1 UFA Budget · $${slider2.toFixed(1)}M Signing Bonus Escrow · ${slider3}% Core Starter Retention`
      : sliderMode === 'MAYOR_STADIUM'
      ? `${slider1}% Team Private CapEx Share · ${slider2}-Yr Lease Commitment · $${slider3.toFixed(1)}M Civic Community Fund`
      : sliderMode === 'CEO_NAMING'
      ? `$${slider1}M/yr Naming Rights Ask · ${slider2}-Yr Term · ${slider3} VIP Suites Included`
      : sliderMode === 'COACH_STAFF'
      ? `${slider1}% Playcall/Dept Autonomy · +$${slider2.toFixed(2)}M/yr Pay Raise · $${slider3.toFixed(2)}M Staff Hiring Budget`
      : sliderMode === 'RIVAL_OWNER'
      ? `${slider1}% Boardroom Vote Coalition Pledge · ${slider2}-Yr Cross-Marketing Accord · $${slider3.toFixed(2)}M League Hospitality Fund`
      : `${slider1} Weekly Targets / ${Math.min(98, 50 + slider1 * 3)}% Snap Guarantee · $${slider2.toFixed(2)}M Morale Bonus Escrow · $${slider3}M/yr Extension Benchmark`;

  const negotiatedCashCostM =
    sliderMode === 'WEEKLY_SUMMIT_FOOTBALL'
      ? selectedStance?.id === 'THREATEN' || selectedStance?.id === 'ACCOUNTABILITY'
        ? 0
        : Number(slider1.toFixed(2))
      : sliderMode === 'WEEKLY_SUMMIT_BUSINESS'
      ? selectedStance?.id === 'THREATEN' || selectedStance?.id === 'ACCOUNTABILITY'
        ? 0
        : Number((slider1 + slider2).toFixed(2))
      : sliderMode === 'MEDIA_PRESS'
      ? Number(slider2.toFixed(2))
      : sliderMode === 'COMMISSIONER'
      ? Number(slider3.toFixed(2))
      : sliderMode === 'SUPER_AGENT'
      ? Number(slider3.toFixed(2))
      : sliderMode === 'CEO_PRACTICE_FACILITY'
      ? Number(
          (
            selectedStance?.id === 'THREATEN'
              ? 0
              : selectedStance?.cashCostM && selectedStance.cashCostM > 0
              ? selectedStance.cashCostM
              : slider2 + slider3
          ).toFixed(2)
        )
      : sliderMode === 'CEO_DEBT_CREDIT'
      ? Number(slider1.toFixed(2))
      : sliderMode === 'GM_FRANCHISE_TAG'
      ? selectedStance?.id === 'MAKE_DEAL'
        ? Number((slider2 * 0.25).toFixed(2))
        : 0
      : sliderMode === 'GM_FA_DRAFT'
      ? Number((slider2 * 0.15).toFixed(2))
      : sliderMode === 'MAYOR_STADIUM'
      ? Number(slider3.toFixed(2))
      : sliderMode === 'CEO_NAMING'
      ? Number((slider3 * 0.25).toFixed(2))
      : sliderMode === 'COACH_STAFF'
      ? Number((slider2 * 0.5 + slider3 * 0.25).toFixed(2))
      : sliderMode === 'RIVAL_OWNER'
      ? Number(slider3.toFixed(2))
      : Number(slider2.toFixed(2));

  const generosityScore =
    sliderMode === 'WEEKLY_SUMMIT_FOOTBALL'
      ? slider1 * 3.5 + slider2 * 4 + (slider3 - 60) * 0.35
      : sliderMode === 'WEEKLY_SUMMIT_BUSINESS'
      ? slider1 * 2.4 + slider2 * 2.6 + (slider3 - 50) * 0.3
      : sliderMode === 'MEDIA_PRESS'
      ? (slider1 - 40) * 0.45 + slider2 * 10 + slider3 * 4
      : sliderMode === 'COMMISSIONER'
      ? (slider1 - 50) * 0.55 + (slider2 - 3) * 1.1 + slider3 * 6
      : sliderMode === 'SUPER_AGENT'
      ? (slider1 - 40) * 0.55 + slider2 * 3 + slider3 * 7
      : sliderMode === 'CEO_PRACTICE_FACILITY'
      ? (slider1 - 1) * 10 + slider2 * 0.6 + slider3 * 1.5
      : sliderMode === 'CEO_DEBT_CREDIT'
      ? slider1 * 0.25 + slider3 * 0.4
      : sliderMode === 'GM_FRANCHISE_TAG'
      ? (slider1 - 12) * 1.4 + (slider2 - 6) * 0.9 + (slider3 - 2) * 4.5
      : sliderMode === 'GM_FA_DRAFT'
      ? (slider1 - 20) * 0.35 + (slider2 - 10) * 0.5 + (slider3 - 60) * 0.45
      : sliderMode === 'MAYOR_STADIUM'
      ? (slider1 - 30) * 0.7 + (slider2 - 15) * 0.9 + slider3 * 4.5
      : sliderMode === 'CEO_NAMING'
      ? (30 - slider1) * 1.4 + (slider2 - 5) * 1.2 + slider3 * 4
      : sliderMode === 'COACH_STAFF'
      ? (slider1 - 50) * 0.6 + slider2 * 12 + slider3 * 6
      : sliderMode === 'RIVAL_OWNER'
      ? (slider1 - 50) * 0.6 + (slider2 - 3) * 1.2 + slider3 * 9
      : (slider1 - 4) * 3 + slider2 * 14 + (slider3 - 6) * 1.2;

  const stage2Balance = evaluateStage2NegotiationBalance(state, target, {
    generosityScore,
    stanceId: selectedStance?.id,
    cashCostM: negotiatedCashCostM,
    relationship: profile.relationship,
    hasBrokenGrudge: Boolean(brokenNpcGrudge),
  });
  const dealAcceptancePct = stage2Balance.dealAcceptancePct;
  const npcEgoAndLeverage = stage2Balance.leverage.npcLeverageScore;
  const ownerAuthorityPower = Math.round(
    (state.ownerLegacyScore || 52) * 0.5 + (state.ownerCredibilityScore ?? 80) * 0.5
  );
  const bluffWinProbabilityPct = stage2Balance.bluffWinProbabilityPct;

  // v7.7.5 Two-Track Stage 2 & 3 Router:
  // Track A: FINANCIAL_SLIDERS (contract_extension, budget_project, civic/summit/poach/FA)
  // Track B: REACTIVE_DIALOGUE (post_loss_coach, medical_clearance, playing_time, player_morale,
  //          staff_conflict, media_crisis, trade_demand)
  const trackResolution = resolveRpgNegotiationTrack(state, target, profile.topicId);
  const isReactiveDialogueTrack = trackResolution.track === 'REACTIVE_DIALOGUE';
  const stage2ReactiveBranches = isReactiveDialogueTrack
    ? buildStage2ReactiveDialogueBranches(
        state,
        target,
        profile.topicId,
        stripPositionPrefix(profile.name),
        selectedStance?.id || 'EMPOWER'
      )
    : [];

  const handleStage3ReactiveBranchSelect = (branch: RpgStage2ReactiveBranch) => {
    const climax = resolveStage3ReactiveClimax(
      state,
      target,
      profile.topicId,
      stripPositionPrefix(profile.name),
      branch,
      ownerAuthorityPower,
      npcEgoAndLeverage
    );
    const synthesizedReactiveChoice: RpgDialogueChoiceOption = {
      id: climax.choiceId,
      tagLabel: `[${branch.label}]`,
      statementText: branch.ownerFollowUpQuote,
      previewEffectsLabel: climax.effectTag,
      cashCostM: climax.cashCostM,
    };
    if (!stage1CommittedRef.current) {
      onSelectChoice(target, synthesizedReactiveChoice);
    }
    setClimaxResult({
      outcomeType: climax.outcomeType,
      title: climax.title,
      npcClimaxLine: climax.npcClimaxLine,
      summaryTerms: climax.summaryTerms,
      effectTag: climax.effectTag,
    });
    setStage(3);
  };

  const handleSelectStage1Stance = (ch: RpgDialogueChoiceOption) => {
    setSelectedStance(ch);
    if (
      !stage1CommittedRef.current &&
      (profile.topicId === 'FREE_AGENT_STAFF_JOB_INTERVIEW' ||
        profile.topicId === 'FREE_AGENT_PLAYER_RECRUITMENT') &&
      (ch.id === 'EMPOWER' || ch.id === 'MAKE_DEAL')
    ) {
      stage1CommittedRef.current = true;
      onSelectChoice(target, ch);
    }
    if (sliderMode === 'CEO_PRACTICE_FACILITY') {
      const curTier = state.practiceFacility?.tier ?? 1;
      if (ch.id === 'ACCOUNTABILITY') {
        setSlider1(Math.min(4, Math.max(3, curTier + 1)));
        setSlider2(35);
      } else if (ch.id === 'EMPOWER') {
        setSlider1(Math.min(4, Math.max(2, curTier + 1)));
        setSlider2(15);
      } else if (ch.id === 'MAKE_DEAL') {
        setSlider1(Math.min(4, Math.max(2, curTier + 1)));
        setSlider2(10);
      }
    }
    setStage(2);
  };

  const handleStage3HandshakeDeal = () => {
    // v7.4.7: Enforce City Hall upfront escrow requirement when an active Civic Scar is present
    if (stage2Balance.civicEscrowRequired && negotiatedCashCostM < stage2Balance.civicEscrowMinimumM) {
      setClimaxResult({
        outcomeType: 'BLUFF_BACKFIRE',
        title: `UPFRONT ESCROW REQUIRED ($${stage2Balance.civicEscrowMinimumM.toFixed(1)}M MINIMUM)`,
        npcClimaxLine: `"${getOwnerDialogueName(state)}, after our last unfulfilled civic commitment, City Council will not sign off on verbal assurances. Raise the upfront community escrow to at least $${stage2Balance.civicEscrowMinimumM.toFixed(1)}M to lock this deal."`,
        summaryTerms: `Raise Escrow to $${stage2Balance.civicEscrowMinimumM.toFixed(1)}M+`,
        effectTag: 'Deal On Hold · Upfront Escrow Needed',
      });
      setStage(3);
      return;
    }
    const preserveSelectedStanceTopic =
      sliderMode === 'WEEKLY_SUMMIT_FOOTBALL' ||
      sliderMode === 'WEEKLY_SUMMIT_BUSINESS' ||
      sliderMode === 'MEDIA_PRESS' ||
      sliderMode === 'COMMISSIONER' ||
      sliderMode === 'SUPER_AGENT' ||
      sliderMode === 'GM_FRANCHISE_TAG' ||
      sliderMode === 'CEO_PRACTICE_FACILITY' ||
      sliderMode === 'CEO_DEBT_CREDIT' ||
      profile.topicId === 'FREE_AGENT_STAFF_JOB_INTERVIEW' ||
      profile.topicId === 'FREE_AGENT_PLAYER_RECRUITMENT' ||
      profile.topicId === 'POSITION_COACH_UNIT_DEVELOPMENT' ||
      profile.topicId === 'COORDINATOR_SCHEME_AND_UNIT' ||
      profile.topicId === 'SPECIALIST_ANALYTICS_MEDICAL_SC' ||
      profile.topicId === 'MEDIA_PERSONALITY_PRESS_ROOM' ||
      profile.topicId === 'COMMISSIONER_LEAGUE_AGENDA' ||
      profile.topicId === 'RIVAL_OWNER_DIPLOMACY_VENDETTA' ||
      profile.topicId === 'RIVAL_STAFF_TRADE_AND_POACH' ||
      profile.topicId === 'RIVAL_PLAYER_SCOUT_AND_ACQUIRE' ||
      profile.topicId === 'SUPER_AGENT_AGENCY_SUMMIT';
    const choiceId =
      preserveSelectedStanceTopic && selectedStance?.id
        ? selectedStance.id
        : selectedStance?.id === 'EMPOWER'
        ? 'EMPOWER'
        : 'MAKE_DEAL';
    const synthesizedChoice: RpgDialogueChoiceOption = {
      id: choiceId,
      tagLabel: `[Stage 3 Handshake Pact · $${negotiatedCashCostM.toFixed(2)}M Escrow]`,
      statementText: `"We have a deal: ${negotiatedTermsSummary}."`,
      previewEffectsLabel: `Handshake Pact Locked (${negotiatedTermsSummary}) · +20 Relationship · +15 Trust · -$${negotiatedCashCostM.toFixed(2)}M Cash`,
      cashCostM: negotiatedCashCostM,
      negotiatedSliders: {
        s1: slider1,
        s2: slider2,
        s3: slider3,
        sliderMode,
        stanceId: selectedStance?.id || choiceId,
      },
    };
    if (!stage1CommittedRef.current) {
      onSelectChoice(target, synthesizedChoice);
    }
    setClimaxResult({
      outcomeType: 'HANDSHAKE_DEAL',
      title: 'HANDSHAKE PACT LOCKED & RECORDED IN PROMISE LEDGER',
      npcClimaxLine: `"Now that's how a championship owner takes care of business, ${getOwnerDialogueName(state)}. Those exact terms (${negotiatedTermsSummary}) are locked in—you have my 100% commitment."`,
      summaryTerms: negotiatedTermsSummary,
      effectTag: `+20 Relationship · +15 Trust · +12 Morale/Support · -$${negotiatedCashCostM.toFixed(2)}M Cash`,
    });
    setStage(3);
  };

  const handleStage3AuthorityBluff = () => {
    // Deterministic-yet-dynamic roll weighted by Owner Legacy + Credibility vs. NPC Ego + Leverage
    const rollSeed =
      ((state.week * 31 + state.seasonYear * 17 + Math.round(slider1 * 7 + slider2 * 13)) % 100) + 1;
    const bluffSucceeded = rollSeed <= bluffWinProbabilityPct;

    if (bluffSucceeded) {
      const winChoice: RpgDialogueChoiceOption = {
        id: 'EMPOWER',
        tagLabel: `[Authority Bluff WON (${bluffWinProbabilityPct}% Odds vs. ${npcEgoAndLeverage} Ego)]`,
        statementText: `"My rings and credibility speak for themselves. Deliver on the field under my terms (${negotiatedTermsSummary} at $0 upfront cash) and you'll be rewarded."`,
        previewEffectsLabel: `Authority Bluff Succeeded! $0 Upfront Cash · +12 Relationship · +10 Trust`,
        cashCostM: 0,
      };
      if (!stage1CommittedRef.current) {
        onSelectChoice(target, winChoice);
      }
      setClimaxResult({
        outcomeType: 'BLUFF_WIN',
        title: `AUTHORITY BLUFF SUCCEEDED! (Rolled ${rollSeed} vs. ${bluffWinProbabilityPct}% Threshold)`,
        npcClimaxLine: `"Alright, Boss—your track record in this league earns you the benefit of the doubt. I'll back down on the upfront escrow and prove it on Sunday first."`,
        summaryTerms: `${negotiatedTermsSummary} ($0.00M Upfront Cash Escrow)`,
        effectTag: `+12 Relationship · +10 Trust · $0.00M Cash Spent`,
      });
    } else {
      const failChoice: RpgDialogueChoiceOption = {
        id: 'THREATEN',
        tagLabel: `[Authority Bluff CALLED & BACKFIRED (${bluffWinProbabilityPct}% Odds)]`,
        statementText: `"Take it or leave it—I run this building and I'm not paying a dime of upfront escrow!"`,
        previewEffectsLabel: `Bluff Called! Hostile Backlash (-18 Relationship, -15 Trust, Ultimatum Logged)`,
        cashCostM: 0,
      };
      if (!stage1CommittedRef.current) {
        onSelectChoice(target, failChoice);
      }
      setClimaxResult({
        outcomeType: 'BLUFF_BACKFIRE',
        title: `BLUFF CALLED! NPC WALKED BACK HARD (Rolled ${rollSeed} vs. ${bluffWinProbabilityPct}% Threshold)`,
        npcClimaxLine: `"Save the strong-arm routine for someone without leverage! You think you can lowball this desk and wave your title around? We'll see how the locker room and the media wire react to this."`,
        summaryTerms: `Negotiations Collapsed — Hostile Ultimatum Logged in Grudge Ledger`,
        effectTag: `-18 Relationship · -15 Trust · -10 Morale/Support`,
      });
    }
    setStage(3);
  };

  React.useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onSubmitCustomStatement(target, customInput.trim());
    setCustomInput('');
  };

  return (
    <ModalPortal
      data-testid="rpg-dialogue-modal"
      data-stage={stage}
      data-entity-type={target.entityType}
      data-entity-id={target.entityId}
      data-topic-id={profile.topicId}
      backdropClassName="bg-black/80 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <div
        data-testid="person-profile-dossier-modal"
        className={`gm-modal-surface bg-slate-900 border-2 border-emerald-500/50 rounded-xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl ${
          matchedPlayer || matchedStaff ? 'max-w-6xl' : 'max-w-4xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Modal Header + 3-Stage Stepper Pill Bar */}
        <div
          data-testid="person-dossier-modal"
          className="shrink-0 bg-slate-950 px-4 sm:px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="rpg-topic-badge"
                  className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold"
                >
                  {profile.topicBadgeLabel}
                </span>
                <span
                  data-testid="dossier-employment-status-pill"
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    careerDossier.employmentStatusPill.tone === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : careerDossier.employmentStatusPill.tone === 'rose'
                      ? 'bg-rose-500/20 text-rose-200 border-rose-500/45'
                      : careerDossier.employmentStatusPill.tone === 'amber'
                      ? 'bg-amber-500/20 text-amber-200 border-amber-500/45'
                      : 'bg-sky-500/20 text-sky-200 border-sky-500/45'
                  }`}
                >
                  {careerDossier.employmentStatusPill.badgeLabel}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Walk-Around Tokens: {tokensLeft} / 3
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Credibility: {state.ownerCredibilityScore ?? 84}/100
                </span>
                {liveAiEnabled && (
                  <button
                    type="button"
                    data-testid="rpg-generate-live-ai-btn"
                    disabled={aiNarrativeLoading}
                    onClick={handleGenerateLiveAiNarrative}
                    className="px-2 py-0.5 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                  >
                    {aiNarrativeLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>{aiNarrativeLoading ? 'Generating...' : '✨ Generate Live AI Response'}</span>
                  </button>
                )}
              </div>
              <h3 data-testid="rpg-modal-title" className="text-base font-bold text-white">
                {profile.modalTitle || profile.name}
              </h3>
            </div>
          </div>

          {/* 3-Stage Conversation Progress Indicator */}
          <div className="flex items-center gap-1.5">
            {[
              { s: 1, label: '1. Opener & Stance' },
              { s: 2, label: isReactiveDialogueTrack ? '2. Response & Pushback' : '2. Pushback & Sliders' },
              { s: 3, label: '3. Climax & Pact' },
            ].map((st) => (
              <button
                key={st.s}
                type="button"
                onClick={() => {
                  if (st.s === 1) setStage(1);
                  if (st.s === 2 && selectedStance) setStage(2);
                }}
                className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold border transition-all ${
                  stage === st.s
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                    : stage > st.s
                    ? 'bg-slate-800 text-emerald-400 border-slate-700'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
            <button
              type="button"
              data-testid="rpg-close-btn"
              onClick={onClose}
              className="ml-2 p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          data-testid="rpg-modal-scrollable-body"
          className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4"
        >
          {/* SYSTEM UPDATE 6.4: 2-PANE 6-TAB EXECUTIVE PLAYER DOSSIER */}
          {matchedPlayer && playerDossier && playerAnalytics64 ? (
            <div
              data-testid="player-dossier-2pane-layout"
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
            >
              <div className="lg:col-span-4">
                <PlayerDossierLeftSidebar64
                  player={matchedPlayer}
                  state={state}
                  analytics={playerAnalytics64}
                  playerDossier={playerDossier}
                  teamColor={
                    matchedUdfaCandidate && !playerDossier.isOnActive53 && !playerDossier.isOnPracticeSquad
                      ? '#10b981'
                      : matchedPlayerRivalOwner
                      ? matchedPlayerRivalOwner.color
                      : userTeam.color
                  }
                  teamAbbr={
                    matchedUdfaCandidate && !playerDossier.isOnActive53 && !playerDossier.isOnPracticeSquad
                      ? 'UDFA'
                      : matchedPlayerRivalOwner
                      ? matchedPlayerRivalOwner.abbr
                      : userTeam.abbr
                  }
                  moodColor={profile.moodColor}
                  relationship={profile.relationship}
                  trust={profile.trust}
                  udfaCandidate={matchedUdfaCandidate}
                  onSwitchRpgTarget={onSwitchRpgTarget}
                />
              </div>
              <div className="lg:col-span-8 min-w-0">
                <PlayerDossier6TabRightPane
                  player={matchedPlayer}
                  state={state}
                  analytics={playerAnalytics64}
                  playerDossier={playerDossier}
                  careerDossier={careerDossier}
                  activeTab={playerDossierTab64}
                  onSelectTab={setPlayerDossierTab64}
                  onQuickPromotePlayerToStarter={onQuickPromotePlayerToStarter}
                  onQuickOpenContractModal={onQuickOpenContractModal}
                  onQuickShopOrTradePlayer={onQuickShopOrTradePlayer}
                  onQuickTogglePracticeSquad={onQuickTogglePracticeSquad}
                  rivalOwner={matchedPlayerRivalOwner}
                  udfaCandidate={matchedUdfaCandidate}
                  onSignHiddenDevUdfa={onSignHiddenDevUdfa}
                  onOpenTradeDeskForTeam={onOpenTradeDeskForTeam}
                  onCloseModal={onClose}
                  rpgDialogueNode={
                    <div className="space-y-4">
                      {stage === 1 && (
                        <>
                          {aiNarrativeError && (
                            <div
                              data-testid="rpg-live-ai-error"
                              className="px-3 py-2 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2"
                            >
                              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                              <span>{aiNarrativeError}</span>
                            </div>
                          )}
                          <div className="bg-slate-900 border border-emerald-500/35 rounded-lg p-3.5 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                                STAGE 1 · {profile.name} — {profile.topicBadgeLabel}
                              </div>
                              {aiNarrativeOverride && (
                                <span className="text-[10px] font-mono font-bold text-purple-300">
                                  ✨ Live Gemini 2.5 Flash
                                </span>
                              )}
                            </div>
                            <p
                              data-testid="rpg-stage1-opening-text"
                              className="text-sm text-slate-100 leading-relaxed italic"
                            >
                              {personalizeOwnerDialogue(aiNarrativeOverride?.openingLine || profile.openingDialogue, state)}
                              {memoryCalloutLine && (
                                <span className="block mt-2 text-amber-300 not-italic font-mono text-xs">
                                  {memoryCalloutLine}
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {profile.choices.map((ch, idx) => (
                              <button
                                key={ch.id}
                                type="button"
                                data-testid={
                                  idx === 0
                                    ? 'rpg-stage1-stance-btn'
                                    : `rpg-stage1-stance-btn-${idx}`
                                }
                                onClick={() => handleSelectStage1Stance(ch)}
                                className={`text-left p-2.5 rounded-lg border transition-all flex flex-col justify-between cursor-pointer ${
                                  ch.id === 'EMPOWER'
                                    ? 'bg-emerald-950/25 hover:bg-emerald-950/50 border-emerald-500/35'
                                    : ch.id === 'ACCOUNTABILITY'
                                    ? 'bg-amber-950/25 hover:bg-amber-950/50 border-amber-500/35'
                                    : ch.id === 'MAKE_DEAL'
                                    ? 'bg-sky-950/25 hover:bg-sky-950/50 border-sky-500/35'
                                    : 'bg-rose-950/25 hover:bg-rose-950/50 border-rose-500/35'
                                }`}
                              >
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-bold text-white">
                                      {cleanStanceLabel(ch.tagLabel)}
                                    </span>
                                    <span className="text-[10px] font-mono text-emerald-300 shrink-0 ml-2">
                                      Stage 2 →
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-300 italic leading-snug mb-1.5">
                                    {ch.statementText}
                                  </p>
                                </div>
                                <div className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/80 text-emerald-300 border border-slate-800">
                                  {ch.previewEffectsLabel}
                                </div>
                              </button>
                            ))}
                          </div>
                        </>
                      )}

                      {stage === 2 && (
                        <div data-testid="rpg-stage2-panel" className="space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div className="bg-emerald-950/25 border border-emerald-500/30 rounded-lg p-2.5">
                              <div
                                data-testid="rpg-stage2-opening-stance-header"
                                className="text-[10px] font-mono uppercase text-emerald-400 mb-1"
                              >
                                TURN 1 — {cleanStanceLabel(selectedStance?.tagLabel).toUpperCase()}
                              </div>
                              <p className="text-xs text-slate-200 italic">
                                {selectedStance?.statementText}
                              </p>
                            </div>
                            <div className="bg-amber-950/25 border border-amber-500/40 rounded-lg p-2.5 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-[10px] font-mono uppercase text-amber-300">
                                  TURN 2 · {profile.name.toUpperCase()} PUSHBACK
                                </span>
                                <span
                                  data-testid="rpg-stage2-leverage-pill"
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                                    stage2Balance.leverage.tier === 'HIGH'
                                      ? 'bg-rose-500/20 text-rose-200 border-rose-500/45'
                                      : stage2Balance.leverage.tier === 'MEDIUM'
                                      ? 'bg-amber-500/20 text-amber-200 border-amber-500/45'
                                      : 'bg-slate-800 text-slate-300 border-slate-700'
                                  }`}
                                >
                                  {stage2Balance.leverage.summaryLabel}
                                </span>
                              </div>
                              <p className="text-xs text-amber-100 italic">
                                {getStage2PushbackText(selectedStance)}
                              </p>
                              {stage2Balance.pushbackNote && (
                                <div className="text-[10px] font-mono text-amber-300/95 bg-slate-950/60 border border-amber-500/30 rounded px-2 py-1">
                                  {stage2Balance.pushbackNote}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="bg-slate-900 border border-sky-500/35 rounded-lg p-3 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                              <span className="text-sky-300 font-bold">
                                STAGE 2 · COUNTER-OFFER TERMS ({negotiatedTermsSummary})
                              </span>
                              <span className="text-emerald-300">
                                Accept {dealAcceptancePct}% · Bluff {bluffWinProbabilityPct}%
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] font-mono">
                              <label className="space-y-1">
                                <span className="text-slate-300 block">
                                  {sliderPreset.s1Label}:{' '}
                                  <strong data-testid="rpg-counter-slider-1-val" className="text-emerald-300">
                                    {slider1}
                                  </strong>
                                </span>
                                <input
                                  type="range"
                                  data-testid="rpg-counter-slider-1"
                                  min={sliderPreset.s1Min}
                                  max={sliderPreset.s1Max}
                                  step={sliderPreset.s1Step}
                                  value={slider1}
                                  onChange={(e) => setSlider1(Number(e.target.value))}
                                  className="w-full accent-emerald-400"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-slate-300 block">
                                  {sliderPreset.s2Label}:{' '}
                                  <strong className="text-amber-300">{slider2}</strong>
                                </span>
                                <input
                                  type="range"
                                  min={sliderPreset.s2Min}
                                  max={sliderPreset.s2Max}
                                  step={sliderPreset.s2Step}
                                  value={slider2}
                                  onChange={(e) => setSlider2(Number(e.target.value))}
                                  className="w-full accent-amber-400"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-slate-300 block">
                                  {sliderPreset.s3Label}:{' '}
                                  <strong className="text-sky-300">{slider3}</strong>
                                </span>
                                <input
                                  type="range"
                                  min={sliderPreset.s3Min}
                                  max={sliderPreset.s3Max}
                                  step={sliderPreset.s3Step}
                                  value={slider3}
                                  onChange={(e) => setSlider3(Number(e.target.value))}
                                  className="w-full accent-sky-400"
                                />
                              </label>
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setStage(1)}
                                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                              >
                                Back
                              </button>
                              <button
                                type="button"
                                data-testid="rpg-stage2-bluff-btn"
                                onClick={handleStage3AuthorityBluff}
                                className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-xs font-bold text-slate-950 cursor-pointer"
                              >
                                Authority Bluff ({bluffWinProbabilityPct}%)
                              </button>
                              <button
                                type="button"
                                data-testid="rpg-stage2-accept-deal-btn"
                                onClick={handleStage3HandshakeDeal}
                                className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                              >
                                Lock Handshake Pact (${negotiatedCashCostM.toFixed(2)}M)
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {stage === 3 && climaxResult && (
                        <div className="rounded-lg p-3.5 border border-emerald-500/50 bg-emerald-950/25 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                            <span className="font-bold text-white">{climaxResult.title}</span>
                            <span className="text-emerald-300">{climaxResult.effectTag}</span>
                          </div>
                          <p className="text-xs text-slate-100 italic">
                            {profile.name}: {personalizeOwnerDialogue(climaxResult.npcClimaxLine, state)}
                          </p>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setStage(1);
                                setClimaxResult(null);
                              }}
                              className="px-3 py-1 rounded bg-slate-800 text-xs text-slate-200 cursor-pointer"
                            >
                              New Topic
                            </button>
                            <button
                              type="button"
                              data-testid="rpg-resolve-and-close-btn"
                              onClick={() =>
                                onResolveAndClose ? onResolveAndClose(target) : onClose()
                              }
                              className="px-3.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                            >
                              Resolve &amp; Close
                            </button>
                          </div>
                        </div>
                      )}

                      <form
                        onSubmit={handleCustomSubmit}
                        className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex gap-2"
                      >
                        <input
                          type="text"
                          value={customInput}
                          onChange={(e) => setCustomInput(e.target.value)}
                          placeholder={`Speak directly to ${profile.name} (free-form Owner statement)...`}
                          className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Speak
                        </button>
                      </form>
                    </div>
                  }
                />
              </div>
            </div>
          ) : (
            <>
              {/* Character Dossier Card with Comic-Noir Procedural SVG Portrait + Relationship/Trust Meters */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-950/90 border border-slate-800 rounded-lg p-3.5 items-center">
            {/* Procedural Comic-Noir SVG Portrait (v7.7.8: Uses NPC's own team abbr & color, never user team's on rival owners/commissioner) */}
            {(() => {
              const rivalOwnerForPortrait =
                target.entityType === 'RIVAL_OWNER'
                  ? state.owners.find((o) => o.id === target.entityId)
                  : target.entityType === 'RIVAL_STAFF' && target.contextPayload?.rivalTeamId
                  ? state.owners.find((o) => o.id === String(target.contextPayload?.rivalTeamId))
                  : undefined;
              const portraitTeamAbbr = rivalOwnerForPortrait
                ? rivalOwnerForPortrait.abbr
                : target.entityType === 'COMMISSIONER'
                ? 'NFU'
                : target.entityType === 'COUNCIL_MAYOR'
                ? 'CIVIC'
                : target.entityType === 'MEDIA_PERSONALITY'
                ? 'MEDIA'
                : target.entityType === 'SUPER_AGENT'
                ? 'AGENT'
                : target.entityType === 'SPONSOR_CEO'
                ? 'CORP'
                : userTeam.abbr;
              const portraitTeamColor = rivalOwnerForPortrait
                ? rivalOwnerForPortrait.color
                : target.entityType === 'COMMISSIONER'
                ? '#f59e0b'
                : userTeam.color;
              const portraitRoleLabel =
                target.entityType === 'RIVAL_OWNER'
                  ? 'OWNER'
                  : target.entityType === 'COMMISSIONER'
                  ? 'COMMISSIONER'
                  : profile.titleRole;
              return (
                <div
                  data-testid="rpg-noir-portrait-container"
                  data-portrait-team-abbr={portraitTeamAbbr}
                  className="flex items-center justify-center"
                >
                  <NoirPortraitCard
                    personId={matchedPlayer?.id || target.entityId}
                    name={profile.name}
                    roleLabel={portraitRoleLabel}
                    entityType={target.entityType}
                    age={matchedPlayer?.age}
                    championships={(state.franchiseHistory || []).filter((h) => h.playoffResult.toLowerCase().includes('champ') || h.superBowlChamp.includes(portraitTeamAbbr)).length}
                    teamColor={portraitTeamColor}
                    accentColor="#38bdf8"
                    jerseyNumber={
                      matchedPlayer
                        ? (matchedPlayer.id.charCodeAt(0) % 89) + 1
                        : undefined
                    }
                    isCaptain={(matchedPlayer?.captainStars || 0) > 0}
                    captainStars={matchedPlayer?.captainStars || 1}
                    archetypeLabel={profile.archetypeBadge}
                    moodOrStatus={
                      profile.moodColor === 'emerald'
                        ? 'ELITE'
                        : profile.moodColor === 'crimson'
                        ? 'FURIOUS'
                        : profile.moodColor === 'amber'
                        ? 'TENSE'
                        : 'HAPPY'
                    }
                    size="xl"
                    className="!w-32 !h-36 sm:!w-36 sm:!h-40"
                    teamAbbr={portraitTeamAbbr}
                  />
                </div>
              );
            })()}

            <div className="md:col-span-2 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white">{profile.titleRole}</span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    profile.moodColor === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : profile.moodColor === 'amber'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : profile.moodColor === 'crimson'
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                      : 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                  }`}
                >
                  Mood: {profile.moodLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-medium text-amber-300">
                  {profile.archetypeBadge}
                </span>
                {playerDossier && (
                  <>
                    <span
                      data-testid="dossier-playstyle-badge"
                      className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-500/45 font-mono font-bold text-cyan-300"
                    >
                      🏈 Style: {playerDossier.playstyleArchetype}
                    </span>
                    <span
                      data-testid="dossier-scheme-fit-badge"
                      title={playerDossier.schemeFitBadgeLabel}
                      className={`px-2 py-0.5 rounded border font-mono font-bold ${
                        playerDossier.schemeFitTier === 'IDEAL'
                          ? 'bg-emerald-950/80 border-emerald-500/45 text-emerald-300'
                          : playerDossier.schemeFitTier === 'SOLID'
                          ? 'bg-sky-950/80 border-sky-500/45 text-sky-300'
                          : 'bg-amber-950/80 border-amber-500/45 text-amber-300'
                      }`}
                    >
                      {playerDossier.schemeFitShortBadge} · {playerDossier.coordinatorSchemeName}
                    </span>
                  </>
                )}
                <span className="text-slate-400">{profile.ageLabel}</span>
                {matchedStaff && (
                  <span className="text-[11px] font-mono text-sky-300">
                    Scheme Rating: {matchedStaff.rating} OVR
                  </span>
                )}
              </div>
              <div className="text-xs font-mono text-emerald-400 pt-0.5">
                {profile.contractOrFinancialLabel}
              </div>
              {matchedPlayer && (() => {
                const agentMod = getSuperAgentNegotiationModifier(matchedPlayer, state);
                if (agentMod.isSelfRepresented) {
                  return (
                    <div
                      data-testid="dossier-super-agent-badge"
                      data-self-represented="true"
                      className="flex flex-wrap items-center gap-2 text-[11px] font-mono bg-emerald-950/55 border border-emerald-500/45 rounded-lg px-2.5 py-1.5 text-emerald-200"
                    >
                      <span className="font-extrabold text-emerald-300 whitespace-nowrap">
                        🤝 Self-Represented (No Agent)
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/50 whitespace-nowrap">
                        +2 Negotiation Edge
                      </span>
                      <span className="text-[10px] text-slate-300">
                        Direct talks · Zero agent-ego friction
                      </span>
                    </div>
                  );
                }
                return (
                  <button
                    type="button"
                    data-testid="dossier-super-agent-badge"
                    data-self-represented="false"
                    onClick={() =>
                      onSwitchRpgTarget?.({
                        entityType: 'SUPER_AGENT',
                        entityId: agentMod.entry.agentId,
                        contextPayload: {
                          agentName: agentMod.entry.agentName,
                          agencyName: agentMod.entry.agencyName,
                        },
                      })
                    }
                    title={`Open ${agentMod.entry.agentName} (${agentMod.entry.agencyName}) Super-Agent Dossier & Summit`}
                    className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono bg-slate-900/95 hover:bg-cyan-950/60 border border-cyan-500/35 hover:border-cyan-400 rounded-lg px-2.5 py-1.5 text-cyan-300 transition cursor-pointer text-left"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        Agent:
                      </span>
                      <span
                        data-testid="clickable-person-name"
                        className="font-bold text-white underline decoration-cyan-500/60 underline-offset-2"
                      >
                        {agentMod.entry.agentName}
                      </span>
                      <span className="text-cyan-300 font-semibold">
                        ({agentMod.entry.agencyName})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-slate-300 whitespace-nowrap">
                        Rel:{' '}
                        {agentMod.entry.relationshipScore >= 0
                          ? `+${agentMod.entry.relationshipScore}`
                          : agentMod.entry.relationshipScore}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap ${
                          agentMod.isDiscount
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                            : agentMod.isGrudgeTax
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {agentMod.discountLabel}
                      </span>
                    </div>
                  </button>
                );
              })()}
              <div className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded px-2.5 py-1 mt-1">
                {profile.contextAlertNote}
              </div>
              {activeNpcPromise && (
                <div className="text-[11px] font-mono text-sky-300 bg-sky-950/50 border border-sky-500/40 rounded px-2.5 py-1">
                  ACTIVE PROMISE ON LEDGER (Wk {activeNpcPromise.createdWeek} → Due Wk {activeNpcPromise.dueWeek}): &ldquo;{activeNpcPromise.promiseText}&rdquo;
                </div>
              )}
              {brokenNpcGrudge && (
                <div className="text-[11px] font-mono text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded px-2.5 py-1">
                  ACTIVE GRUDGE ON LEDGER (Broken Wk {brokenNpcGrudge.resolvedWeek || brokenNpcGrudge.dueWeek}): &ldquo;{brokenNpcGrudge.promiseText}&rdquo;
                </div>
              )}
            </div>

            {/* Live Relationship, Trust & Leverage Meters */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 flex flex-col justify-between space-y-2.5">
              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-slate-400">RELATIONSHIP</span>
                  <span
                    className={`font-bold ${
                      profile.relationship >= 20
                        ? 'text-emerald-400'
                        : profile.relationship <= -20
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {profile.relationship >= 0 ? `+${profile.relationship}` : profile.relationship} / 100
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      profile.relationship >= 20
                        ? 'bg-emerald-500'
                        : profile.relationship <= -20
                        ? 'bg-rose-500'
                        : 'bg-amber-500'
                    }`}
                    style={{
                      width: `${Math.max(4, Math.min(100, ((profile.relationship + 100) / 200) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span className="text-slate-400">TRUST & LOYALTY</span>
                  <span className="font-bold text-sky-400">{profile.trust} / 100</span>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-500 transition-all"
                    style={{ width: `${Math.max(4, Math.min(100, profile.trust))}%` }}
                  />
                </div>
              </div>

              <div className="pt-1 border-t border-slate-800 flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-400">NPC EGO/LEVERAGE:</span>
                <span className="text-amber-300 font-bold">{npcEgoAndLeverage} vs. {ownerAuthorityPower} Auth</span>
              </div>
            </div>

            {/* MEDIA STRATEGY TELEMETRY CARD (REPLACES COACHING/STAFF CAREER DOSSIER FOR MEDIA PERSONALITIES) */}
            {target.entityType === 'MEDIA_PERSONALITY' ? (
              (() => {
                const mediaOutlet =
                  matchedMediaProfile?.outletName ||
                  String(target.contextPayload?.mediaOutlet || 'NFU National Media Desk');
                const mediaRole =
                  matchedMediaProfile?.mediaRole ||
                  String(target.contextPayload?.mediaRole || 'Media Personality');
                const mediaReach =
                  matchedMediaProfile?.audienceReachLabel || '12.5M League-Wide Reach';
                const mediaStance = matchedMediaProfile?.editorialStance || 'Fair Analyst';
                const relScore = Math.max(
                  0,
                  Math.min(100, Math.round(matchedMediaProfile?.baseRelationship ?? 55))
                );
                const mediaNameLower = (matchedMediaProfile?.name || profile.name || '')
                  .trim()
                  .toLowerCase();
                const recentMediaStories = generateLivingWorldMediaWire(state)
                  .filter(
                    (s) =>
                      (s.authorOrHost || '').trim().toLowerCase() === mediaNameLower ||
                      (s.personId && matchedMediaProfile?.id && s.personId === matchedMediaProfile.id)
                  )
                  .slice(0, 3);

                const triggerMediaBackchannel = (stanceId: 'EMPOWER' | 'MAKE_DEAL' | 'THREATEN') => {
                  const chosen =
                    profile.choices.find((c) => c.id === stanceId) ||
                    profile.choices[
                      stanceId === 'EMPOWER' ? 0 : stanceId === 'MAKE_DEAL' ? 1 : profile.choices.length - 1
                    ];
                  if (chosen) {
                    setSelectedStance(chosen);
                    setStage(2);
                  }
                };

                return (
                  <div
                    data-testid="media-strategy-telemetry-card"
                    className="md:col-span-4 pt-3 border-t border-sky-500/30 space-y-3"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-xs">
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase">Outlet / Network</div>
                        <div className="font-bold text-sky-300 mt-0.5 truncate" title={mediaOutlet}>
                          {mediaOutlet}
                        </div>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase">Role</div>
                        <div className="font-bold text-white mt-0.5 truncate" title={mediaRole}>
                          {mediaRole}
                        </div>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase">Audience Reach</div>
                        <div className="font-bold text-emerald-300 mt-0.5 truncate" title={mediaReach}>
                          {mediaReach}
                        </div>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase">Relationship</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-bold text-white">{relScore}/100</span>
                          <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${
                                relScore >= 65
                                  ? 'bg-emerald-500'
                                  : relScore <= 40
                                  ? 'bg-rose-500'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${relScore}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400 uppercase">Editorial Stance</div>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold border ${
                            mediaStance === 'Insider Ally'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                              : mediaStance === 'Hostile Critic'
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          }`}
                        >
                          {mediaStance}
                        </span>
                      </div>
                    </div>

                    {/* Recent Stories / Leaks */}
                    <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-1.5">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                        Recent Stories, Columns &amp; On-Air Takes
                      </div>
                      {recentMediaStories.length > 0 ? (
                        <div className="space-y-1">
                          {recentMediaStories.map((st) => (
                            <div
                              key={st.id}
                              className="text-xs text-slate-200 flex items-start justify-between gap-2 bg-slate-950/70 px-2.5 py-1.5 rounded border border-slate-800/80"
                            >
                              <span className="font-medium leading-snug">{st.headline}</span>
                              <span className="text-[10px] font-mono text-sky-300 shrink-0">
                                {st.badgeTag}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400">
                          {matchedMediaProfile?.signatureCatchphrase
                            ? `Beat focus: ${matchedMediaProfile.signatureCatchphrase}.`
                            : 'Monitoring franchise headlines, locker room morale, and front-office leaks.'}
                        </div>
                      )}
                    </div>

                    {/* Direct Backchannel Actions */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        data-testid="media-action-grant-exclusive"
                        onClick={() => triggerMediaBackchannel('EMPOWER')}
                        className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-[#060911] border border-emerald-500/40 font-mono text-xs font-bold transition cursor-pointer"
                      >
                        🎙️ Grant Exclusive
                      </button>
                      <button
                        type="button"
                        data-testid="media-action-strategic-leak"
                        onClick={() => triggerMediaBackchannel('MAKE_DEAL')}
                        className="px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-400 text-sky-300 hover:text-[#060911] border border-sky-500/40 font-mono text-xs font-bold transition cursor-pointer"
                      >
                        🕵️ Strategic Leak
                      </button>
                      <button
                        type="button"
                        data-testid="media-action-media-blackout"
                        onClick={() => triggerMediaBackchannel('THREATEN')}
                        className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/40 font-mono text-xs font-bold transition cursor-pointer"
                      >
                        🚫 Media Blackout
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
            /* PATCH 6.3.8: OOTP / MADDEN 3-TAB CAREER STATS, YEAR-BY-YEAR W-L LEDGER & TROPHY DOSSIER */
            <div className="md:col-span-4 pt-3 border-t border-slate-800/90 space-y-2.5">
              {/* Career Snapshot Summary Strip (Always visible across all 3 tabs) */}
              <div
                data-testid="dossier-career-snapshot-strip"
                className="rounded-lg border border-emerald-500/30 bg-slate-900/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-emerald-300 font-bold">
                    📅 Seasons: <strong>{careerDossier.careerSnapshotStrip.seasonsCount}</strong>
                  </span>
                  <span className="text-slate-600">|</span>
                  <span className="text-white font-bold">
                    📊 {careerDossier.careerSnapshotStrip.primaryRecordLabel}
                  </span>
                  <span className="text-slate-600">|</span>
                  <span className="text-sky-300">
                    🏟️ {careerDossier.careerSnapshotStrip.playoffBerthsLabel}
                  </span>
                  <span className="text-slate-600">|</span>
                  <span className="text-amber-300 font-bold">
                    {careerDossier.careerSnapshotStrip.ringsLabel}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                  🏅 {careerDossier.careerSnapshotStrip.majorAwardsLabel}
                </span>
              </div>

              {/* 3-Tab Dossier Switcher Bar */}
              <div
                data-testid="dossier-3tab-bar"
                className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 bg-slate-900/95 p-1 rounded-lg border border-slate-800"
              >
                <button
                  type="button"
                  data-testid="dossier-tab-overview"
                  onClick={() => setDossierTab('OVERVIEW')}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition cursor-pointer ${
                    dossierTab === 'OVERVIEW'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  📊 Ratings, Attributes &amp; Current Status
                </button>
                <button
                  type="button"
                  data-testid="dossier-tab-career-stats"
                  onClick={() => setDossierTab('CAREER_STATS')}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition cursor-pointer ${
                    dossierTab === 'CAREER_STATS'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  📜 Career Stats &amp; Year-by-Year Ledger ({careerDossier.careerSnapshotStrip.seasonsCount} Yrs)
                </button>
                <button
                  type="button"
                  data-testid="dossier-tab-accomplishments"
                  onClick={() => setDossierTab('ACCOMPLISHMENTS')}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition cursor-pointer ${
                    dossierTab === 'ACCOMPLISHMENTS'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                  }`}
                >
                  🏆 Accomplishments, Awards &amp; History
                </button>
              </div>

              {/* SUB-TAB 2: CAREER STATS & YEAR-BY-YEAR LEDGER */}
              {dossierTab === 'CAREER_STATS' && (
                <div
                  data-testid="dossier-career-stats-panel"
                  className="rounded-lg border border-emerald-500/35 bg-slate-900/95 p-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-emerald-300 uppercase tracking-wider">
                      📜 {careerDossier.careerStatsTable.tableTitle}
                    </span>
                    {careerDossier.careerStatsTable.formerPlayerCareerBanner && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-mono font-bold">
                        {careerDossier.careerStatsTable.formerPlayerCareerBanner}
                      </span>
                    )}
                  </div>
                  <div className="overflow-x-auto max-h-56 overflow-y-auto rounded border border-slate-800">
                    <table className="w-full text-left text-[11px] font-mono">
                      <thead className="sticky top-0 bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                        <tr>
                          {careerDossier.careerStatsTable.columns.map((col, idx) => (
                            <th key={`${col}_${idx}`} className="px-2.5 py-1.5 whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80 bg-slate-900/70">
                        {careerDossier.careerStatsTable.rows.map((row) => (
                          <tr
                            key={`career_row_${row.year}_${row.teamAbbr}`}
                            className={
                              row.isChampionshipYear
                                ? 'bg-amber-500/10 text-amber-100'
                                : row.isCurrentSeason
                                ? 'bg-emerald-500/10 text-emerald-100'
                                : 'text-slate-200 hover:bg-slate-800/60'
                            }
                          >
                            {row.cells.map((cell, cIdx) => (
                              <td
                                key={`cell_${row.year}_${cIdx}`}
                                className={`px-2.5 py-1.5 whitespace-nowrap ${
                                  cIdx === 0 ? 'font-bold text-emerald-300' : ''
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-950 border-t-2 border-emerald-500/50 text-emerald-300 font-bold">
                        <tr data-testid="dossier-career-totals-row">
                          {careerDossier.careerStatsTable.totalsCells.map((tc, tIdx) => (
                            <td key={`tot_${tIdx}`} className="px-2.5 py-2 whitespace-nowrap">
                              {tc}
                            </td>
                          ))}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <div className="text-[11px] font-mono font-bold text-amber-300">
                    ★ {careerDossier.careerStatsTable.totalsLabel}
                  </div>
                </div>
              )}

              {/* SUB-TAB 3: ACCOMPLISHMENTS, AWARDS & TRANSACTION HISTORY */}
              {dossierTab === 'ACCOMPLISHMENTS' && (
                <div
                  data-testid="dossier-accomplishments-panel"
                  className="rounded-lg border border-amber-500/35 bg-slate-900/95 p-3 space-y-3 text-[11px] font-mono"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Rings & Major Awards */}
                    <div className="rounded border border-slate-800 bg-slate-950/80 p-2.5 space-y-2">
                      <div className="text-xs font-bold text-amber-300 uppercase">
                        🏆 Gridiron Bowl Rings &amp; Major NFU Honors
                      </div>
                      {careerDossier.accomplishmentsBundle.championshipRings.length > 0 ? (
                        <div className="space-y-1">
                          {careerDossier.accomplishmentsBundle.championshipRings.map((ring, idx) => (
                            <div
                              key={`ring_${ring.year}_${idx}`}
                              className="px-2 py-1 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 flex items-center justify-between gap-2"
                            >
                              <span className="font-bold">{ring.titleLabel} ({ring.teamAbbr})</span>
                              <span className="text-[10px] text-amber-300">{ring.scoreNote}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-slate-400 text-[10px]">
                          0 Gridiron Bowl Rings won to date — chasing first championship banner.
                        </div>
                      )}
                      {careerDossier.accomplishmentsBundle.majorAwards.length > 0 && (
                        <div className="space-y-1 pt-1 border-t border-slate-800">
                          {careerDossier.accomplishmentsBundle.majorAwards.map((aw, idx) => (
                            <div
                              key={`aw_${aw.year}_${idx}`}
                              className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200"
                            >
                              <div className="font-bold text-emerald-300">
                                {aw.year} · {aw.awardTitle} ({aw.teamAbbr})
                              </div>
                              <div className="text-[10px] text-slate-400">{aw.detailNote}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pedigree & Chronological Transaction Log */}
                    <div className="rounded border border-slate-800 bg-slate-950/80 p-2.5 space-y-2">
                      <div className="text-xs font-bold text-sky-300 uppercase">
                        🎓 Pedigree, Alma Mater &amp; Career Transaction Log
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] bg-slate-900 p-2 rounded border border-slate-800">
                        <div>
                          <span className="text-slate-400">Entry / Draft:</span>{' '}
                          <strong className="text-white">
                            {careerDossier.accomplishmentsBundle.draftAndAlmaMaterPedigree.draftYear} ({careerDossier.accomplishmentsBundle.draftAndAlmaMaterPedigree.roundLabel} · {careerDossier.accomplishmentsBundle.draftAndAlmaMaterPedigree.overallPickLabel})
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Original Club:</span>{' '}
                          <strong className="text-emerald-300">
                            {careerDossier.accomplishmentsBundle.draftAndAlmaMaterPedigree.draftedByTeamAbbr}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Alma Mater:</span>{' '}
                          <strong className="text-sky-300">
                            {careerDossier.accomplishmentsBundle.draftAndAlmaMaterPedigree.almaMaterCollege}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Est. Career Earnings:</span>{' '}
                          <strong className="text-amber-300">
                            ${careerDossier.accomplishmentsBundle.draftAndAlmaMaterPedigree.careerEarningsM.toFixed(2)}M
                          </strong>
                        </div>
                      </div>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {careerDossier.accomplishmentsBundle.transactionHistory.map((tx, idx) => (
                          <div
                            key={`tx_${tx.year}_${idx}`}
                            className="px-2 py-1 rounded bg-slate-900/90 border border-slate-800 text-[10px] flex items-start justify-between gap-2"
                          >
                            <div>
                              <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold mr-1.5">
                                {tx.typeBadge}
                              </span>
                              <span className="text-slate-200">{tx.summaryText}</span>
                            </div>
                            <span className="text-slate-400 shrink-0">{tx.dateOrPhaseLabel}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            )}

            {/* SUB-TAB 1 (DEFAULT): SYSTEM UPDATE 5.1 ALL-IN-ONE PLAYER / STAFF / C-SUITE DOSSIER TELEMETRY, POSITIONAL ATTRIBUTES & QUICK ACTIONS */}
            {dossierTab === 'OVERVIEW' && matchedPlayer && playerDossier && (
              <div className="md:col-span-4 pt-1 space-y-2.5">
                {/* A. Expanded Bio & Complete Contract / Cap Situation Strip */}
                <div
                  data-testid="rpg-dossier-bio-contract-strip"
                  className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 space-y-1.5 text-[11px] font-mono"
                >
                  <div
                    data-testid="dossier-contract-cap-strip"
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-slate-300">
                        Total Cap Hit:{' '}
                        <strong className="text-white">${playerDossier.capHitM.toFixed(2)}M</strong>
                      </span>
                      <span className="text-slate-600">|</span>
                      <span className="text-slate-300">
                        Guaranteed Rem:{' '}
                        <strong className="text-amber-300">
                          ${playerDossier.guaranteedRemM.toFixed(2)}M
                        </strong>
                      </span>
                      <span className="text-slate-600">|</span>
                      <span className="text-slate-300">
                        Dead Cap:{' '}
                        <strong className="text-rose-400">${playerDossier.deadCapM.toFixed(2)}M</strong>
                      </span>
                      <span className="text-slate-600">|</span>
                      <span className="text-slate-300">
                        Net Cap Savings if Traded/Cut:{' '}
                        <strong
                          className={
                            playerDossier.netCapSavingsM >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }
                        >
                          {playerDossier.netCapSavingsM >= 0 ? '+' : ''}$
                          {playerDossier.netCapSavingsM.toFixed(2)}M
                        </strong>
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-bold text-emerald-300">
                      Current Slot: {playerDossier.depthChartSlotLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pt-1 border-t border-slate-800/70">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-sky-300">
                        🎓 Alma Mater: <strong>{playerDossier.almaMaterLabel}</strong>
                      </span>
                      <span>
                        📍 Hometown: <strong className="text-slate-200">{playerDossier.hometownLabel}</strong>
                      </span>
                      <span>
                        Health/Stamina:{' '}
                        <strong
                          className={
                            matchedPlayer.injuryWeeks > 0
                              ? 'text-rose-400'
                              : playerDossier.staminaPct >= 80
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                          }
                        >
                          {matchedPlayer.injuryWeeks > 0
                            ? `OUT ${matchedPlayer.injuryWeeks}W (${matchedPlayer.injuryType || 'Injury'})`
                            : `${playerDossier.staminaPct}% Ready`}
                        </strong>
                      </span>
                    </div>
                    <span className="text-violet-300">
                      Article 13 Incentives: <strong>{playerDossier.incentiveSummary}</strong>
                    </span>
                  </div>
                </div>

                {/* B. Positional 8-Attribute Ratings Grid & Current Season Stat Line */}
                <div
                  data-testid="rpg-dossier-attributes-grid"
                  className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="font-bold uppercase tracking-wider text-emerald-400">
                      Positional Attribute Ratings ({matchedPlayer.pos} · {matchedPlayer.ovr} OVR ·{' '}
                      {matchedPlayer.pot} POT)
                    </span>
                    <span
                      data-testid="rpg-dossier-season-stat-line"
                      className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300 font-bold"
                    >
                      📊 {state.seasonYear} Season: {playerDossier.seasonStatLineSummary}
                    </span>
                  </div>

                  <div
                    data-testid="dossier-positional-ratings"
                    className="grid grid-cols-4 sm:grid-cols-8 gap-1.5"
                  >
                    {playerDossier.attributes.map((attr) => {
                      const tone =
                        attr.value >= 88
                          ? 'text-emerald-300 border-emerald-500/40 bg-emerald-950/35'
                          : attr.value >= 80
                          ? 'text-sky-300 border-sky-500/40 bg-sky-950/35'
                          : attr.value >= 72
                          ? 'text-amber-300 border-amber-500/40 bg-amber-950/35'
                          : 'text-slate-300 border-slate-700 bg-slate-950/80';
                      const barColor =
                        attr.value >= 88
                          ? 'bg-emerald-400'
                          : attr.value >= 80
                          ? 'bg-sky-400'
                          : attr.value >= 72
                          ? 'bg-amber-400'
                          : 'bg-slate-500';
                      return (
                        <div
                          key={attr.code}
                          title={attr.label}
                          className={`rounded border px-2 py-1 text-center font-mono ${tone}`}
                        >
                          <div className="flex items-center justify-between text-[9px]">
                            <span className="font-bold opacity-80">{attr.code}</span>
                            <span className="font-black text-xs">{attr.value}</span>
                          </div>
                          <div className="mt-1 h-1 w-full rounded-full bg-slate-950 overflow-hidden">
                            <div
                              className={`h-full ${barColor}`}
                              style={{ width: `${Math.min(100, Math.max(15, attr.value))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* C. Quick Front-Office Action Buttons Inside the Pop-Up Header */}
                {(playerDossier.isOnActive53 || playerDossier.isOnPracticeSquad) && (
                  <div
                    data-testid="rpg-dossier-quick-actions"
                    className="flex flex-wrap items-center justify-between gap-2 pt-0.5"
                  >
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                      Quick Front-Office Controls:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {onQuickPromotePlayerToStarter && (
                        <button
                          type="button"
                          data-testid="rpg-dossier-promote-starter-btn"
                          onClick={() => onQuickPromotePlayerToStarter(matchedPlayer.id)}
                          className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/45 text-[11px] font-mono font-bold transition cursor-pointer"
                        >
                          {playerDossier.isFirstStringStarter
                            ? '🔄 Swap 1st ↔ 2nd String'
                            : '⬆️ Promote to 1st-String Starter'}
                        </button>
                      )}
                      {onQuickOpenContractModal && playerDossier.isOnActive53 && (
                        <button
                          type="button"
                          data-testid="rpg-dossier-restructure-extend-btn"
                          onClick={() =>
                            onQuickOpenContractModal(
                              matchedPlayer.id,
                              matchedPlayer.yearsLeft >= 2 ? 'restructure' : 'extend'
                            )
                          }
                          className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-slate-950 border border-sky-500/45 text-[11px] font-mono font-bold transition cursor-pointer"
                        >
                          📝 Restructure / Extend (+Cap Space)
                        </button>
                      )}
                      {onQuickShopOrTradePlayer && playerDossier.isOnActive53 && (
                        <button
                          type="button"
                          data-testid="rpg-dossier-shop-trade-btn"
                          onClick={() => onQuickShopOrTradePlayer(matchedPlayer.id)}
                          className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/45 text-[11px] font-mono font-bold transition cursor-pointer"
                        >
                          ⇄ Shop / Simulate Trade
                        </button>
                      )}
                      {onQuickTogglePracticeSquad && (
                        <button
                          type="button"
                          data-testid="rpg-dossier-toggle-ps-btn"
                          onClick={() => onQuickTogglePracticeSquad(matchedPlayer.id)}
                          className="px-2.5 py-1 rounded bg-violet-500/20 hover:bg-violet-500 text-violet-300 hover:text-white border border-violet-500/45 text-[11px] font-mono font-bold transition cursor-pointer"
                        >
                          {playerDossier.isOnPracticeSquad
                            ? '⬆️ Call Up to Active 53'
                            : '↕️ Move Active 53 ↔ Practice Squad'}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Rival Team Player Quick Trade Machine Jump (Update 5.5) */}
                {matchedPlayerRivalOwner && (
                  <div
                    data-testid="rpg-dossier-rival-player-actions"
                    className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/70"
                  >
                    <span className="text-[10px] font-mono text-amber-300">
                      🏟️ Rival Franchise Property: <strong>{matchedPlayerRivalOwner.city} {matchedPlayerRivalOwner.name} ({matchedPlayerRivalOwner.abbr})</strong> · {matchedPlayerRivalOwner.wins}-{matchedPlayerRivalOwner.losses}
                    </span>
                    {onOpenTradeDeskForTeam && (
                      <button
                        type="button"
                        data-testid="rpg-dossier-open-rival-trade-btn"
                        onClick={() => {
                          onClose();
                          onOpenTradeDeskForTeam(matchedPlayerRivalOwner.id);
                        }}
                        className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/45 text-[11px] font-mono font-bold transition cursor-pointer"
                      >
                        ⇄ Open Trade Machine with {matchedPlayerRivalOwner.abbr}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* STAFF / COACH / C-SUITE DOSSIER TELEMETRY & 6-ATTRIBUTE / 4-PILLAR RATINGS BAR */}
            {dossierTab === 'OVERVIEW' && matchedStaff && (
              <div
                data-testid="rpg-dossier-staff-attributes-grid"
                className="md:col-span-4 pt-1 space-y-2"
              >
                <div
                  data-testid="rpg-dossier-bio-contract-strip"
                  className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sky-300">
                      🎓 Alma Mater:{' '}
                      <strong>{matchedStaff.almaMaterCollege || 'State University'}</strong>
                    </span>
                    <span className="text-slate-400">
                      📍 Hometown:{' '}
                      <strong className="text-slate-200">
                        {[matchedStaff.hometownCity, matchedStaff.hometownState]
                          .filter(Boolean)
                          .join(', ') || 'Chicago, IL'}
                      </strong>
                    </span>
                    {(matchedStaff.isFormerNfuPlayer || matchedStaff.formerNfuPlayerBadge) && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold">
                        {matchedStaff.formerNfuPlayerBadge ||
                          `🏈 Former NFU Player (${matchedStaff.formerNfuTeamAbbr || 'NFU'} · ${
                            matchedStaff.formerNfuCareerSeasons || 8
                          } Seasons)`}
                      </span>
                    )}
                  </div>
                  <span
                    data-testid="dossier-contract-cap-strip"
                    className="text-rose-300"
                  >
                    {careerDossier.employmentStatusPill.isFreeAgentCandidate
                      ? 'Desired Contract Ask:'
                      : 'Contract Buyout:'}{' '}
                    <strong>
                      $
                      {careerDossier.employmentStatusPill.isFreeAgentCandidate
                        ? `${(matchedStaff.salary || 2.5).toFixed(2)}M/yr (3 Yrs)`
                        : `${((matchedStaff.salary || 2.5) * Math.max(1, matchedStaff.years || 2)).toFixed(2)}M`}
                    </strong>
                  </span>
                </div>

                {careerDossier.cSuiteExecutivePillars && (
                  <div
                    data-testid="dossier-csuite-4-pillars"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px]"
                  >
                    {careerDossier.cSuiteExecutivePillars.pillars.map((pil) => (
                      <div
                        key={pil.code}
                        className="rounded border border-amber-500/35 bg-amber-950/20 px-2.5 py-1 flex items-center justify-between"
                      >
                        <span className="text-amber-200 font-bold">{pil.label}</span>
                        <span className="font-black text-emerald-300">{pil.val}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  data-testid="dossier-positional-ratings"
                  className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 font-mono text-[10px]"
                >
                  {[
                    { code: 'OVR', label: 'Scheme Rating', val: matchedStaff.rating || 78 },
                    { code: 'TCH', label: 'Teaching', val: matchedStaff.teachingRating || 78 },
                    { code: 'SCH', label: 'Scheme Adapt', val: matchedStaff.schemeAdaptation || 77 },
                    {
                      code: 'REL',
                      label: 'Player Rel',
                      val: Math.min(99, Math.round((matchedStaff.teachingRating || 78) * 0.6 + (matchedStaff.trustScore || 75) * 0.4)),
                    },
                    {
                      code: 'DSC',
                      label: 'Discipline',
                      val: Math.min(99, Math.round((matchedStaff.rating || 78) * 0.7 + (matchedStaff.schemeAdaptation || 77) * 0.3)),
                    },
                    {
                      code: 'OWN',
                      label: 'Owner Rel',
                      val: Math.max(0, Math.min(100, 50 + Math.round((matchedStaff.ownerRelationship || 25) * 0.5))),
                    },
                  ].map((st) => (
                    <div
                      key={st.code}
                      className="rounded border border-slate-800 bg-slate-900/90 px-2.5 py-1 flex items-center justify-between"
                    >
                      <span className="text-slate-400 font-bold">{st.label}</span>
                      <span
                        className={`font-black ${
                          st.val >= 85
                            ? 'text-emerald-300'
                            : st.val >= 76
                            ? 'text-sky-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {st.val}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Position Coach Live Room Telemetry Strip (Update 5.5) */}
                {matchedPositionCoachTelemetry && (
                  <div
                    data-testid="rpg-dossier-position-room-telemetry"
                    className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 px-3 py-2 space-y-1.5 text-[11px] font-mono"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-emerald-300 uppercase tracking-wider">
                        📋 Live {matchedPositionCoachTelemetry.unitName} Telemetry (Room Avg {matchedPositionCoachTelemetry.unitAvgOvr} OVR)
                      </span>
                      <span className="text-amber-300">{matchedPositionCoachTelemetry.book5UnitStatLine}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {matchedPositionCoachTelemetry.players.slice(0, 5).map((rp, idx) => (
                        <button
                          key={rp.id}
                          type="button"
                          data-testid="clickable-person-name"
                          onClick={() =>
                            onSwitchRpgTarget?.({ entityType: 'PLAYER', entityId: rp.id })
                          }
                          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-200 hover:text-emerald-300 transition cursor-pointer"
                        >
                          #{idx + 1} {rp.pos} {rp.name} ({rp.ovr} OVR)
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* SYSTEM UPDATE 6.4: COACH & EXECUTIVE STRATEGY SLIDERS & PERSONALITY COMPATIBILITY */}
                {staffStrategy64 && (
                  <StaffStrategySlidersPanel
                    strategy={staffStrategy64}
                    staff={matchedStaff}
                  />
                )}

                {/* v7.2.1: Unified Staff Action Bar inside RPG Dossier Modal (Talk / Promote / Replace) */}
                {!careerDossier.employmentStatusPill.isFreeAgentCandidate &&
                  String(matchedStaff.id) !== 'ceo' &&
                  String(matchedStaff.id) !== 'team_president' && (
                    <div
                      data-testid="staff-dossier-action-bar"
                      className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/90 font-mono text-[11px]"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-slate-300">
                        {staffStrategy64 && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold">
                            {staffStrategy64.personality} · {staffStrategy64.reputation}
                          </span>
                        )}
                        <span>
                          ${(matchedStaff.salary || 2.0).toFixed(2)}M/yr · {matchedStaff.years || 2} yr(s)
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {matchedStaff.promotableToRoles?.[0] && onPromoteStaffInternally && (
                          <button
                            type="button"
                            data-testid={`dossier-coach-promote-btn-${matchedStaff.id}`}
                            onClick={() =>
                              onPromoteStaffInternally(
                                matchedStaff.id as StaffRoleId,
                                matchedStaff.promotableToRoles![0] as StaffRoleId
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 font-bold inline-flex items-center gap-1 cursor-pointer transition"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Promote ({matchedStaff.promotableToRoles[0].toUpperCase()})</span>
                          </button>
                        )}
                        {onOpenStaffHireModal && (
                          <button
                            type="button"
                            data-testid={`dossier-coach-replace-btn-${matchedStaff.id}`}
                            onClick={() => onOpenStaffHireModal(matchedStaff)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 font-bold inline-flex items-center gap-1 cursor-pointer transition"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>
                              Replace ($
                              {((matchedStaff.salary || 2.0) * Math.max(1, matchedStaff.years || 1)).toFixed(1)}
                              M Buyout)
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
              </div>
            )}

            {/* UPDATE 5.5: MEDIA PERSONALITY DOSSIER STRIP */}
            {matchedMediaProfile && (
              <div
                data-testid="rpg-dossier-media-strip"
                className="md:col-span-4 pt-3 border-t border-slate-800/90"
              >
                <div className="rounded-lg border border-amber-500/35 bg-amber-950/15 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-amber-300 font-bold">
                      🎙️ {matchedMediaProfile.outletName}
                    </span>
                    <span className="text-slate-300">{matchedMediaProfile.mediaRole}</span>
                    <span className="text-sky-300">
                      Reach: <strong>{matchedMediaProfile.audienceReachLabel}</strong>
                    </span>
                    <span className="text-slate-300">
                      Stance:{' '}
                      <strong
                        className={
                          matchedMediaProfile.editorialStance === 'Insider Ally'
                            ? 'text-emerald-300'
                            : matchedMediaProfile.editorialStance === 'Hostile Critic'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                        }
                      >
                        {matchedMediaProfile.editorialStance}
                      </strong>
                    </span>
                  </div>
                  {(state.mediaBlackoutPersonalityIds || []).includes(matchedMediaProfile.id) && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold">
                      🚫 CREDENTIALS REVOKED
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* UPDATE 5.5: NFU COMMISSIONER DOSSIER STRIP */}
            {target.entityType === 'COMMISSIONER' && (
              <div
                data-testid="rpg-dossier-commissioner-strip"
                className="md:col-span-4 pt-3 border-t border-slate-800/90"
              >
                <div className="rounded-lg border border-sky-500/35 bg-sky-950/20 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sky-300 font-bold">
                      🏛️ NFU Park Avenue League Office
                    </span>
                    <span className="text-slate-300">
                      Salary Cap: <strong className="text-emerald-300">${state.salaryCap}M</strong>
                    </span>
                    <span className="text-slate-300">
                      Tampering/Conduct Audits:{' '}
                      <strong className="text-amber-300">
                        {state.roster.filter((p) => p.suspendedGames > 0).length} Active
                      </strong>
                    </span>
                    <span className="text-slate-300">
                      Gridiron Bowl Host Bid:{' '}
                      <strong className={state.gridironBowlHostBidActive ? 'text-emerald-300' : 'text-slate-400'}>
                        {state.gridironBowlHostBidActive ? 'SHORTLISTED' : 'Not Filed'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* UPDATE 5.5: SUPER-AGENT AGENCY REPRESENTATION DOSSIER STRIP */}
            {matchedSuperAgentInfo && (
              <div
                data-testid="rpg-dossier-super-agent-strip"
                className="md:col-span-4 pt-3 border-t border-slate-800/90 space-y-2"
              >
                <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/20 px-3 py-2 space-y-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-cyan-300 font-bold">
                      💼 {matchedSuperAgentInfo.entry.agencyName} — Represented NFU Client Roster
                    </span>
                    <span className="text-slate-300">
                      User Clients: <strong className="text-emerald-300">{matchedSuperAgentInfo.userClients.length}</strong> · Top League Stars: <strong className="text-amber-300">{matchedSuperAgentInfo.leagueClients.length}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {matchedSuperAgentInfo.userClients.slice(0, 6).map((cl) => (
                      <button
                        key={cl.id}
                        type="button"
                        data-testid="clickable-person-name"
                        onClick={() =>
                          onSwitchRpgTarget?.({ entityType: 'PLAYER', entityId: cl.id })
                        }
                        className="px-2 py-0.5 rounded bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-500/40 text-[10px] text-emerald-200 transition cursor-pointer"
                      >
                        ★ {cl.pos} {cl.name} ({cl.ovr} OVR)
                      </button>
                    ))}
                    {matchedSuperAgentInfo.leagueClients.slice(0, 4).map((lc) => (
                      <button
                        key={lc.player.id}
                        type="button"
                        data-testid="clickable-person-name"
                        onClick={() =>
                          onSwitchRpgTarget?.({
                            entityType: 'RIVAL_PLAYER',
                            entityId: lc.player.id,
                            contextPayload: { rivalTeamId: lc.teamId },
                          })
                        }
                        className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-300 hover:text-amber-300 transition cursor-pointer"
                      >
                        {lc.teamAbbr} · {lc.player.pos} {lc.player.name} ({lc.player.ovr})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* UPDATE 5.5: RIVAL STAFF / GM DIRECT FRONT-OFFICE STRIP */}
            {matchedRivalStaffInfo?.owner && (
              <div
                data-testid="rpg-dossier-rival-staff-strip"
                className="md:col-span-4 pt-3 border-t border-slate-800/90"
              >
                <div className="rounded-lg border border-amber-500/35 bg-amber-950/15 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-amber-200">
                    🏈 Rival Front Office: <strong>{matchedRivalStaffInfo.owner.city} {matchedRivalStaffInfo.owner.name} ({matchedRivalStaffInfo.owner.abbr})</strong> · {matchedRivalStaffInfo.owner.wins}-{matchedRivalStaffInfo.owner.losses} · Trade Leverage Bonus: +{state.tradeLeverageBonusPct || 0}%
                  </span>
                  {onOpenTradeDeskForTeam && (
                    <button
                      type="button"
                      data-testid="rpg-dossier-rival-gm-trade-btn"
                      onClick={() => {
                        onClose();
                        onOpenTradeDeskForTeam(matchedRivalStaffInfo.owner!.id);
                      }}
                      className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/45 text-[11px] font-mono font-bold transition cursor-pointer"
                    >
                      ⇄ Open Direct GM-to-GM Trade Desk ({matchedRivalStaffInfo.owner.abbr})
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* STAGE 1: SITUATIONAL & MEMORY-AWARE OPENER */}
          {stage === 1 && (
            <>
              {aiNarrativeError && (
                <div
                  data-testid="rpg-live-ai-error"
                  className="px-3 py-2 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{aiNarrativeError}</span>
                </div>
              )}

              <div className="bg-slate-950 border-l-4 border-emerald-500 rounded-r-lg p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                    STAGE 1 · {profile.name} — {profile.topicBadgeLabel} Opening Statement:
                  </div>
                  {aiNarrativeOverride && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 font-mono text-[10px] font-bold">
                      ✨ Live Gemini 2.5 Flash
                    </span>
                  )}
                </div>
                <p data-testid="rpg-stage1-opening-text" className="text-sm text-slate-100 leading-relaxed italic">
                  {personalizeOwnerDialogue(aiNarrativeOverride?.openingLine || profile.openingDialogue, state)}
                  {memoryCalloutLine && (
                    <span className="block mt-2 text-amber-300 not-italic font-mono text-xs">
                      {memoryCalloutLine}
                    </span>
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Step 1: Choose Your Opening Executive Stance (Advances to Stage 2 Counter-Offer Table):
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">
                    Liquid Cash: ${state.liquidCash.toFixed(2)}M
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {profile.choices.map((ch, idx) => (
                    <button
                      key={ch.id}
                      type="button"
                      data-testid={idx === 0 ? 'rpg-stage1-stance-btn' : `rpg-stage1-stance-btn-${idx}`}
                      onClick={() => handleSelectStage1Stance(ch)}
                      className={`text-left p-3 rounded-lg border transition-all flex flex-col justify-between ${
                        ch.id === 'EMPOWER'
                          ? 'bg-emerald-950/25 hover:bg-emerald-950/50 border-emerald-500/30 hover:border-emerald-400'
                          : ch.id === 'ACCOUNTABILITY'
                          ? 'bg-amber-950/25 hover:bg-amber-950/50 border-amber-500/30 hover:border-amber-400'
                          : ch.id === 'MAKE_DEAL'
                          ? 'bg-sky-950/25 hover:bg-sky-950/50 border-sky-500/30 hover:border-sky-400'
                          : 'bg-rose-950/25 hover:bg-rose-950/50 border-rose-500/30 hover:border-rose-400'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-white">
                            {cleanStanceLabel(ch.tagLabel)}
                          </span>
                          <span className="text-[10px] font-mono text-emerald-300 shrink-0 ml-2">
                            Open Stage 2 →
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 italic leading-snug mb-2">
                          {ch.statementText}
                        </p>
                      </div>
                      <div className="text-[10px] font-mono px-2 py-1 rounded bg-slate-950/80 text-emerald-300 border border-slate-800">
                        Base Trajectory: {ch.previewEffectsLabel}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* STAGE 2: TWO-TRACK NEGOTIATION — FINANCIAL SLIDER DESK vs. REACTIVE DIALOGUE BRANCHING */}
          {stage === 2 && (
            <div
              data-testid="rpg-stage2-panel"
              data-rpg-track={trackResolution.track}
              data-rpg-category={trackResolution.category}
              className="space-y-4"
            >
              {/* Owner's Turn 1 Stance & NPC's Turn 2 Pushback */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-emerald-950/25 border border-emerald-500/30 rounded-lg p-3">
                  <div
                    data-testid="rpg-stage2-opening-stance-header"
                    className="text-[10px] font-mono uppercase text-emerald-400 mb-1"
                  >
                    TURN 1 — YOUR OPENING STANCE: {cleanStanceLabel(selectedStance?.tagLabel).toUpperCase()}
                  </div>
                  <p className="text-xs text-slate-200 italic">
                    {selectedStance?.statementText}
                  </p>
                </div>
                <div className="bg-amber-950/25 border border-amber-500/40 rounded-lg p-3 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-mono uppercase text-amber-300">
                      TURN 2 · {stripPositionPrefix(profile.name).toUpperCase()} PUSHBACK
                    </span>
                    <span
                      data-testid="rpg-stage2-leverage-pill"
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${
                        stage2Balance.leverage.tier === 'HIGH'
                          ? 'bg-rose-500/20 text-rose-200 border-rose-500/45'
                          : stage2Balance.leverage.tier === 'MEDIUM'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-500/45'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {stage2Balance.leverage.summaryLabel}
                    </span>
                  </div>
                  <p className="text-xs text-amber-100 italic">
                    {getStage2PushbackText(selectedStance)}
                  </p>
                  {!isReactiveDialogueTrack && stage2Balance.pushbackNote && (
                    <div className="text-[10px] font-mono text-amber-300/95 bg-slate-950/60 border border-amber-500/30 rounded px-2 py-1">
                      {stage2Balance.pushbackNote}
                    </div>
                  )}
                </div>
              </div>

              {isReactiveDialogueTrack ? (
                /* TRACK B (v7.7.5): NON-FINANCIAL / FOOTBALL & LOCKER-ROOM REACTIVE DIALOGUE BRANCHES */
                <div
                  data-testid="rpg-stage2-reactive-desk"
                  className="bg-slate-950 border border-emerald-500/40 rounded-xl p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                    <div>
                      <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
                        STAGE 2 · FOLLOW-UP EXECUTIVE RESPONSE
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Respond directly to {stripPositionPrefix(profile.name)}&apos;s pushback to lock in your locker-room or football-ops directive.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStage(1)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-[11px] font-mono font-bold cursor-pointer transition"
                    >
                      ← Change Stance
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {stage2ReactiveBranches.map((branch, bIdx) => {
                      const toneClasses =
                        branch.tone === 'emerald'
                          ? 'bg-emerald-950/35 hover:bg-emerald-900/50 border-emerald-500/50 hover:border-emerald-400'
                          : branch.tone === 'sky'
                          ? 'bg-sky-950/35 hover:bg-sky-900/50 border-sky-500/50 hover:border-sky-400'
                          : 'bg-amber-950/35 hover:bg-amber-900/50 border-amber-500/50 hover:border-amber-400';
                      const badgeColor =
                        branch.tone === 'emerald'
                          ? 'text-emerald-300'
                          : branch.tone === 'sky'
                          ? 'text-sky-300'
                          : 'text-amber-300';
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          data-testid={`rpg-stage2-reactive-choice-${bIdx}`}
                          data-branch-id={branch.id}
                          onClick={() => handleStage3ReactiveBranchSelect(branch)}
                          className={`p-3.5 rounded-xl border text-left flex flex-col justify-between gap-2 shadow-sm cursor-pointer transition-all ${toneClasses}`}
                        >
                          <div className="space-y-1.5">
                            <div className={`text-xs font-black tracking-tight ${badgeColor}`}>
                              {bIdx + 1}. {branch.label}
                            </div>
                            <p className="text-[11px] text-slate-200 italic leading-snug">
                              {branch.ownerFollowUpQuote}
                            </p>
                          </div>
                          <div className="pt-2 border-t border-slate-800/80 text-[10px] font-mono text-slate-300">
                            {branch.effectPreview}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* TRACK A: FINANCIAL / CONTRACT / BUDGET LIVE INTERACTIVE COUNTER-OFFER SLIDER DESK */
                <div
                  data-testid="rpg-stage2-financial-slider-desk"
                  className="bg-slate-950 border border-sky-500/40 rounded-xl p-4 space-y-3.5"
                >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold">
                      STAGE 2 · LIVE INTERACTIVE COUNTER-OFFER SLIDER DESK
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Dial in the exact terms of your pact before locking the deal or attempting an authority bluff.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Acceptance Odds: <strong>{dealAcceptancePct}%</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Bluff Win Odds: <strong>{bluffWinProbabilityPct}%</strong>
                    </span>
                  </div>
                </div>

                {/* 3 Topic-Specific Sliders */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Slider 1 */}
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5">
                    <div className="flex justify-between gap-1 text-xs font-mono">
                      <span className="text-slate-300 truncate">{sliderPreset.s1Label}</span>
                      <span data-testid="rpg-counter-slider-1-val" className="text-emerald-400 font-bold shrink-0">
                        {sliderMode === 'WEEKLY_SUMMIT_FOOTBALL' || sliderMode === 'WEEKLY_SUMMIT_BUSINESS'
                          ? `$${slider1.toFixed(1)}M`
                          : sliderMode === 'CEO_PRACTICE_FACILITY'
                          ? `Tier ${Math.round(slider1)}`
                          : sliderMode === 'CEO_DEBT_CREDIT'
                          ? `$${slider1}M`
                          : sliderMode === 'GM_FRANCHISE_TAG'
                          ? `$${slider1.toFixed(1)}M/yr`
                          : sliderMode === 'GM_FA_DRAFT'
                          ? `$${slider1}M`
                          : sliderMode === 'CEO_NAMING'
                          ? `$${slider1}M/yr`
                          : sliderMode === 'PLAYER'
                          ? `${slider1} Tgt (${Math.min(98, 50 + slider1 * 3)}%)`
                          : `${slider1}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="rpg-counter-slider-1"
                      min={sliderPreset.s1Min}
                      max={sliderPreset.s1Max}
                      step={sliderPreset.s1Step}
                      value={slider1}
                      onChange={(e) => setSlider1(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {/* Slider 2 */}
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5">
                    <div className="flex justify-between gap-1 text-xs font-mono">
                      <span className="text-slate-300 truncate">{sliderPreset.s2Label}</span>
                      <span className="text-sky-400 font-bold shrink-0">
                        {sliderMode === 'WEEKLY_SUMMIT_FOOTBALL' || sliderMode === 'WEEKLY_SUMMIT_BUSINESS'
                          ? `$${slider2.toFixed(1)}M`
                          : sliderMode === 'CEO_PRACTICE_FACILITY'
                          ? `$${slider2}M`
                          : sliderMode === 'CEO_DEBT_CREDIT'
                          ? `-${slider2} bps`
                          : sliderMode === 'MEDIA_PRESS'
                          ? `$${slider2.toFixed(2)}M`
                          : sliderMode === 'GM_FRANCHISE_TAG'
                          ? `$${slider2.toFixed(0)}M`
                          : sliderMode === 'GM_FA_DRAFT'
                          ? `$${slider2.toFixed(1)}M`
                          : sliderMode === 'COACH_STAFF' || sliderMode === 'PLAYER'
                          ? `$${slider2.toFixed(2)}M`
                          : `${slider2} Yrs`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={sliderPreset.s2Min}
                      max={sliderPreset.s2Max}
                      step={sliderPreset.s2Step}
                      value={slider2}
                      onChange={(e) => setSlider2(Number(e.target.value))}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>

                  {/* Slider 3 */}
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5">
                    <div className="flex justify-between gap-1 text-xs font-mono">
                      <span className="text-slate-300 truncate">{sliderPreset.s3Label}</span>
                      <span className="text-amber-300 font-bold shrink-0">
                        {sliderMode === 'WEEKLY_SUMMIT_FOOTBALL' || sliderMode === 'WEEKLY_SUMMIT_BUSINESS'
                          ? `${slider3}%`
                          : sliderMode === 'MEDIA_PRESS'
                          ? `${slider3} Excl.`
                          : sliderMode === 'GM_FRANCHISE_TAG'
                          ? `${slider3} Yr${slider3 === 1 ? '' : 's'}`
                          : sliderMode === 'GM_FA_DRAFT'
                          ? `${slider3}%`
                          : sliderMode === 'CEO_NAMING'
                          ? `${slider3} Suites`
                          : sliderMode === 'PLAYER'
                          ? `$${slider3}M/yr`
                          : `$${slider3.toFixed(2)}M`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={sliderPreset.s3Min}
                      max={sliderPreset.s3Max}
                      step={sliderPreset.s3Step}
                      value={slider3}
                      onChange={(e) => setSlider3(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Live Synthesized Deal Preview Strip */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-200">
                    <span className="font-mono text-[10px] uppercase text-slate-400 block">
                      PROPOSED STAGE 3 PACT ON THE DESK:
                    </span>
                    <span className="font-semibold text-white">{negotiatedTermsSummary}</span>
                  </div>
                  <div className="text-xs font-mono text-emerald-400 font-bold">
                    Immediate Owner Cash Cost: ${negotiatedCashCostM.toFixed(2)}M
                  </div>
                </div>

                {/* Stage 3 Climax Action Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    data-testid="rpg-stage2-accept-deal-btn"
                    onClick={handleStage3HandshakeDeal}
                    className="p-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex flex-col items-start justify-between shadow-lg transition-all"
                  >
                    <span className="text-sm font-black">1. Shake Hands &amp; Lock Pact</span>
                    <span className="text-[10px] font-mono text-emerald-100 mt-1">
                      Writes terms to Promise Ledger · +20 Rel · -${negotiatedCashCostM.toFixed(2)}M
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStage3AuthorityBluff}
                    className="p-3 rounded-lg bg-amber-600/90 hover:bg-amber-500 text-white font-bold text-xs flex flex-col items-start justify-between shadow-lg transition-all"
                  >
                    <span className="text-sm font-black">
                      2. Attempt Authority Bluff ({bluffWinProbabilityPct}%)
                    </span>
                    <span className="text-[10px] font-mono text-amber-100 mt-1">
                      Roll Legacy ({ownerAuthorityPower}) vs Ego ({npcEgoAndLeverage}) · $0 Cash
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStage(1)}
                    className="p-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex flex-col items-start justify-between border border-slate-700 transition-all"
                  >
                    <span className="text-sm font-bold">3. Step Back / Change Stance</span>
                    <span className="text-[10px] font-mono text-slate-400 mt-1">
                      Return to Stage 1 without spending cash
                    </span>
                  </button>
                </div>

                {/* SYSTEM UPDATE 4.5: 4 CONCRETE MUNICIPAL STADIUM LEASE & 30-50 YR CROSSROADS PACT ACTIONS */}
                {sliderMode === 'MAYOR_STADIUM' && (
                  <div
                    data-testid="mayor-rpg-lease-crossroads-actions"
                    className="bg-slate-950/90 border border-amber-500/40 rounded-xl p-3 space-y-2 mt-2"
                  >
                    <div className="text-[11px] font-mono font-bold text-amber-300 uppercase">
                      📜 Or Execute Direct Municipal Lease &amp; 30-50 Yr Structural Crossroads Action:
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="mayor-rpg-lease-action-bridge-5yr"
                        onClick={() => {
                          onExecuteLeaseCrossroadsAction?.('SIGN_5YR_BRIDGE_LEASE');
                          setClimaxResult({
                            outcomeType: 'HANDSHAKE_DEAL',
                            title: '5-YEAR SHORT-TERM BRIDGE LEASE SIGNED (+5 YRS LEASE)',
                            npcClimaxLine: `"We'll sign the 5-year bridge extension today at $0 public bond cost—giving both City Hall and your franchise breathing room while keeping options open."`,
                            summaryTerms:
                              '📝 5-Year Short-Term Bridge Lease (+5 Yrs Lease, $0 Bond, Keeps Relocation Leverage)',
                            effectTag: '+5 Yrs Lease · Relocation Opt-Out Preserved · Alert Cleared',
                          });
                          setStage(3);
                        }}
                        className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-400 text-left text-xs font-bold text-sky-300 cursor-pointer transition"
                      >
                        📝 Sign 5-Year Short-Term Bridge Lease (+5 Yrs Lease, $0 Bond, Keeps Relocation Leverage)
                      </button>

                      <button
                        type="button"
                        data-testid="mayor-rpg-lease-action-renewal-15yr"
                        onClick={() => {
                          onExecuteLeaseCrossroadsAction?.('SIGN_15YR_RENO_GRANT_LEASE');
                          setClimaxResult({
                            outcomeType: 'HANDSHAKE_DEAL',
                            title: '15-YEAR MUNICIPAL LEASE RENEWAL & $45M RENOVATION GRANT LOCKED',
                            npcClimaxLine: `"City Hall is proud to lock in a 15-year municipal lease renewal, a $45M renovation grant (+15% Condition up to Structural Max), and +$8.0M/yr property tax relief!"`,
                            summaryTerms:
                              '🏛️ 15-Year Municipal Lease Renewal & Renovation Grant (+15 Yrs Lease, +$45M City Grant, +15% Cond up to Structural Max)',
                            effectTag: '+15 Yrs Lease · +$45M Grant · +$8.0M/yr Tax Relief · Alert Cleared',
                          });
                          setStage(3);
                        }}
                        className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-400 text-left text-xs font-bold text-emerald-300 cursor-pointer transition"
                      >
                        🏛️ Sign 15-Year Municipal Lease Renewal &amp; Renovation Grant (+15 Yrs Lease, +$45M City Grant, +15% Cond up to Structural Max)
                      </button>

                      <button
                        type="button"
                        data-testid="mayor-rpg-lease-action-new-megaplex-30yr"
                        onClick={() => {
                          onExecuteLeaseCrossroadsAction?.('BREAK_GROUND_30YR_NEW_MEGAPLEX');
                          setClimaxResult({
                            outcomeType: 'HANDSHAKE_DEAL',
                            title: 'NEW 30-YEAR 50/50 PUBLIC-PRIVATE MEGAPLEX GROUNDBREAKING LOCKED',
                            npcClimaxLine: `"Historic day for the metro! We're demolishing the aging bowl and breaking ground on a state-of-the-art 30-year 50/50 Public-Private Megaplex (Age 0, 100% Condition, +$1.25B Valuation)!"`,
                            summaryTerms:
                              '🏟️ New 30-Year 50/50 Public-Private Megaplex (+30 Yrs Lease, Resets Stadium Age to 0 & Structural Max to 100%)',
                            effectTag: '30-Yr Lease · Age Reset to 0 · 100% Condition · +$1.25B Valuation',
                          });
                          setStage(3);
                        }}
                        className="p-2.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/50 text-left text-xs font-bold text-emerald-200 cursor-pointer transition"
                      >
                        🏟️ Break Ground on New 30-Year 50/50 Public-Private Megaplex (+30 Yrs Lease, Resets Stadium Age to 0 &amp; Structural Max to 100%)
                      </button>

                      <button
                        type="button"
                        data-testid="mayor-rpg-lease-action-crossroads-ultimatum"
                        onClick={() => {
                          onExecuteLeaseCrossroadsAction?.('TRIGGER_RELOCATION_CROSSROADS_ULTIMATUM');
                          setClimaxResult({
                            outcomeType: 'BLUFF_WIN',
                            title: 'STADIUM CROSSROADS ULTIMATUM ISSUED (60% SUBSIDY OR RELOCATION)',
                            npcClimaxLine: `"You're playing hardball with the 7-Seat City Council—and three hungry relocation cities just sent 65%–75% free public megaplex offers to your desk!"`,
                            summaryTerms:
                              '🚚 Stadium Crossroads Ultimatum: Demand 60% City Subsidy or Explore Relocation (🌍 Expansion)',
                            effectTag: '+1 Swing Council Vote · -12% Fan Pulse · 3 Relocation Sweetheart Offers Unlocked',
                          });
                          setStage(3);
                        }}
                        className="p-2.5 rounded-lg bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/50 text-left text-xs font-bold text-amber-200 cursor-pointer transition"
                      >
                        🚚 Trigger Stadium Crossroads Ultimatum: Demand 60% City Subsidy or Explore Relocation (🌍 Expansion)
                      </button>
                    </div>
                  </div>
                )}
                </div>
              )}
            </div>
          )}

          {/* STAGE 3: THE CLIMAX — HANDSHAKE DEAL, CONTESTED BLUFF ROLL, OR WALK-OUT */}
          {stage === 3 && climaxResult && (
            <div
              data-testid="rpg-stage3-climax-panel"
              data-rpg-track={trackResolution.track}
              className={`rounded-xl p-4 border-2 space-y-3 ${
                climaxResult.outcomeType === 'HANDSHAKE_DEAL'
                  ? 'bg-emerald-950/30 border-emerald-500/60'
                  : climaxResult.outcomeType === 'BLUFF_WIN'
                  ? 'bg-sky-950/30 border-sky-500/60'
                  : 'bg-rose-950/30 border-rose-500/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-black uppercase tracking-wider text-white">
                  STAGE 3 CLIMAX · {climaxResult.title}
                </span>
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-slate-950/80 text-emerald-300 border border-slate-800">
                  {climaxResult.effectTag}
                </span>
              </div>

              <p className="text-sm text-white italic leading-relaxed bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                {stripPositionPrefix(profile.name)}: {personalizeOwnerDialogue(climaxResult.npcClimaxLine, state)}
              </p>

              <div className="text-xs font-mono text-slate-300">
                <strong>Recorded Ledger Entry:</strong> {climaxResult.summaryTerms}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStage(1);
                    setClimaxResult(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700"
                >
                  Negotiate Another Topic
                </button>
                <button
                  type="button"
                  data-testid="rpg-resolve-and-close-btn"
                  onClick={() => (onResolveAndClose ? onResolveAndClose(target) : onClose())}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                >
                  Resolve &amp; Close Meeting
                </button>
              </div>
            </div>
          )}

          {/* Conversation History Log (if any exchanges occurred) */}
          {historyLogs.length > 0 && (
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 space-y-2 max-h-44 overflow-y-auto">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Recent Executive Meeting Transcript
              </div>
              {historyLogs.slice(-4).map((entry) => (
                <div
                  key={entry.id}
                  className={`p-2 rounded text-xs ${
                    entry.speaker === 'OWNER'
                      ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-200'
                      : 'bg-slate-900 border border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-0.5">
                    <span>
                      {entry.speaker === 'OWNER'
                        ? getOwnerDialogueName(state).toUpperCase()
                        : profile.name}
                    </span>
                    {entry.effectBadge && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                        {entry.effectBadge}
                      </span>
                    )}
                  </div>
                  <div>{entry.text}</div>
                </div>
              ))}
            </div>
          )}

          {/* Free-Form Custom Owner Statement Input */}
          <form
            onSubmit={handleCustomSubmit}
            className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400">
                Or Say Something Custom as the Owner (Free-Form RPG Tone Evaluator):
              </label>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder={`Speak directly to ${profile.name} (e.g., "I'll pay a bonus if we win", "Tighten up the film room", or "Step up or you're traded")...`}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Speak
              </button>
            </div>
          </form>
            </>
          )}
        </div>

        {/* Sticky Modal Action Footer */}
        <div
          data-testid="rpg-modal-sticky-footer"
          className="shrink-0 bg-slate-950 px-4 sm:px-5 py-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="text-[11px] font-mono text-slate-400 truncate">
            {profile.name} · Stage {stage}/3
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {matchedUdfaCandidate &&
              !matchedUdfaCandidate.signedByUser &&
              !matchedUdfaCandidate.signedByTeamAbbr &&
              onSignHiddenDevUdfa && (
                <>
                  <button
                    type="button"
                    data-testid="rpg-footer-udfa-sign-roster-btn"
                    onClick={() => onSignHiddenDevUdfa(matchedUdfaCandidate, 'ROSTER')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-xs font-extrabold transition-colors cursor-pointer shadow"
                  >
                    Sign to Active Roster
                  </button>
                  <button
                    type="button"
                    data-testid="rpg-footer-udfa-sign-ps-btn"
                    onClick={() => onSignHiddenDevUdfa(matchedUdfaCandidate, 'PRACTICE_SQUAD')}
                    className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500 text-sky-200 hover:text-slate-950 border border-sky-500/45 font-mono text-xs font-bold transition-colors cursor-pointer"
                  >
                    Sign to Practice Squad
                  </button>
                </>
              )}
            <button
              type="button"
              data-testid="rpg-footer-resolve-close-btn"
              onClick={() => (onResolveAndClose ? onResolveAndClose(target) : onClose())}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition-colors cursor-pointer shadow"
            >
              ✓ Resolve &amp; Close
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

// ============================================================================
// 3. AUTHENTIC 31-MAN CHICAGO BEARS 6-TIER COACHING STAFF & CAROUSEL PANEL
// ============================================================================

interface Bears31StaffAndCarouselPanelProps {
  state: LeagueState;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onPromoteStaffInternally: (staffId: StaffRoleId, targetRoleId?: StaffRoleId) => void;
  onResolveCoachingPoachEvent: (
    decision: 'PROMOTE_AND_MATCH' | 'BLOCK_LATERAL' | 'GRANT_PERMISSION_JC2A'
  ) => void;
  onTriggerNewCoachingPoachEvent: () => void;
  onFireAndInterimPromoteHc: () => void;
  onOpenHireModal?: (staffMember: StaffMember) => void;
  onOwnerStaffInteraction?: (
    action: 'autonomy_bonus' | 'red_phone_meddle' | 'press_critique',
    targetId?: StaffRoleId
  ) => void;
  onResolveCoachCrisis?: (
    staffId: StaffRoleId,
    resolution: 'repair_bonus' | 'fire_buyout' | 'rival_trade'
  ) => void;
  onHireFreeAgentStaff?: (
    candidate: FreeAgentStaffCandidate,
    targetSlotId: StaffRoleId | 'ceo' | 'team_president'
  ) => void;
  onOpenStaffMarketplaceForRole?: (roleFilter: string) => void;
  onResolveUnderlyingStaffPoachAlert?: (
    alertId: string,
    decision: 'PROMOTE_INTERNALLY' | 'COUNTER_TITLE_BONUS' | 'BLESS_AND_AUTO_PROMOTE'
  ) => void;
  onTriggerUnderlyingStaffPoachAlert?: () => void;
  onHijackLeaguePoachingWireMove?: (move: LeagueWidePoachingWireMove) => void;
}

const BEARS_TIER_META: {
  tier: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  countLabel: string;
  badgeColor: string;
  description: string;
}[] = [
  {
    tier: 1,
    title: 'Tier 1: Head Coach & Assistant Head Coach (2)',
    countLabel: '2 Executive Coaches',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    description:
      'Head Coach governs overall scheme & 4th-down authority; Assistant Head Coach boosts Locker Room Captaincy Shield by +10% and serves as automatic high-morale Interim HC if HC is fired.',
  },
  {
    tier: 2,
    title: 'Tier 2: The 3 Coordinators — OC, DC & STC (3)',
    countLabel: '3 Play-Calling Coordinators',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    description:
      'Offensive, Defensive, and Special Teams Coordinators architect weekly game plans and halftime counter-adjustments.',
  },
  {
    tier: 3,
    title: 'Tier 3: Passing/Run Game Coordinators & Senior Assistants (3)',
    countLabel: '3 Coordinators-in-Waiting',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    description:
      'Offensive Passing Game Coordinator, Offensive Run Game Coordinator, and Defensive Passing Game Coordinator / Senior Defensive Assistant act as "Coordinators-in-Waiting" ready for immediate internal promotion if your OC/DC is poached.',
  },
  {
    tier: 4,
    title: 'Tier 4: Primary Position Coaches (8)',
    countLabel: '8 Unit Technique Leaders',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description:
      'QB, RB, WR, TE, OL, DL, LB, and Secondary (DB) Coaches govern 1st-string starter technique progression and position penalty reduction.',
  },
  {
    tier: 5,
    title: 'Tier 5: Assistant Position & Sub-Package Coaches (5)',
    countLabel: '5 Depth & Rookie XP Multipliers',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    description:
      'Asst. OL, Asst. QB / Pass Game, Asst. DL / Pass-Rush, Asst. LB, and Asst. DB / Nickel Coaches directly multiply weekly practice XP for 2nd/3rd-stringers, rookies, and Practice Squad players.',
  },
  {
    tier: 6,
    title: 'Tier 6: Quality Control (QC), 5-Man S&C Staff & Analytics Ops (10)',
    countLabel: '10 QC, S&C & Research Staff',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    description:
      '4 Young (26-32 yr old) QC Coaches (+5% Game Plan counter efficiency), 5-Man Strength & Conditioning Staff (Q4 stamina & soft-tissue injury prevention), and Football Analytics / Cap Specialist (+4% close-game 4th-down/clock win prob).',
  },
];

export const Bears31StaffAndCarouselPanel: React.FC<Bears31StaffAndCarouselPanelProps> = ({
  state,
  onOpenRpgModal,
  onPromoteStaffInternally,
  onResolveCoachingPoachEvent,
  onTriggerNewCoachingPoachEvent,
  onFireAndInterimPromoteHc,
  onOpenHireModal,
  onOwnerStaffInteraction,
  onResolveCoachCrisis,
  onHireFreeAgentStaff,
  onOpenStaffMarketplaceForRole,
  onResolveUnderlyingStaffPoachAlert,
  onTriggerUnderlyingStaffPoachAlert,
  onHijackLeaguePoachingWireMove,
}) => {
  const [collapsedTiers, setCollapsedTiers] = useState<Record<number, boolean>>({});
  const [coachesSubView, setCoachesSubView] = useState<'depth_chart' | 'poaching_wire'>(
    'depth_chart'
  );
  const [tierFilter, setTierFilter] = useState<'ALL' | 'COORDINATORS' | 'POSITION' | 'QC_SC'>(
    'ALL'
  );
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const staffCohesionReport = buildStaffCohesionMatrixReport(state);
  const cohesionRowByStaffId = new Map(
    staffCohesionReport.rows.map((r) => [r.entityId, r])
  );
  const normalizedStaff = normalizeStaffRolesAndTiers(state.staff);
  const metrics = evaluateBears31StaffMetrics(normalizedStaff);
  const poachWindowOpen = isStaffPoachingCarouselWindowOpen(state);
  const manualPoachActive = Boolean(state.activeCoachingPoachEvent?.manuallyTriggered);
  const poachRaw =
    state.activeCoachingPoachEvent && (poachWindowOpen || manualPoachActive)
      ? state.activeCoachingPoachEvent
      : null;
  const poachLiveIncumbent = poachRaw
    ? normalizedStaff.find((s) => s.id === poachRaw.targetStaffId)
    : undefined;
  const poach = poachRaw
    ? {
        ...poachRaw,
        targetStaffName: poachLiveIncumbent?.name || poachRaw.targetStaffName,
        targetStaffCurrentRole: poachLiveIncumbent?.role || poachRaw.targetStaffCurrentRole,
        targetStaffRating: poachLiveIncumbent?.rating ?? poachRaw.targetStaffRating,
        targetStaffSalaryM: poachLiveIncumbent?.salary ?? poachRaw.targetStaffSalaryM,
      }
    : null;
  const underlyingPoachAlerts =
    poachWindowOpen || manualPoachActive
      ? (state.underlyingStaffCarouselAlerts || []).map((al) => {
          const liveMem = normalizedStaff.find((s) => s.id === al.targetStaffId);
          return liveMem
            ? {
                ...al,
                targetStaffName: liveMem.name,
                targetStaffRating: liveMem.rating,
                targetStaffSalaryM: liveMem.salary,
              }
            : al;
        })
      : [];
  const openUnderlyingAlertsCount = underlyingPoachAlerts.filter((a) => !a.resolved).length;
  const leagueWidePoachingWire = buildLeagueWide32TeamPoachingWire(state);
  const availableFaStaffPool = (state.staffMarketplace?.freeAgentPool || []).filter(
    (c) => !c.hiredByTeamId
  );
  const totalStaffPayrollM = Number(
    normalizedStaff
      .filter((s) => !isStaffSeatNameVacant(s.name, s.years, s.isVacant))
      .reduce((sum, s) => sum + (s.salary || 0), 0)
      .toFixed(2)
  );
  const crisisCoaches = normalizedStaff.filter(
    (s) =>
      !isStaffSeatNameVacant(s.name, s.years, s.isVacant) &&
      s.ownerRelationship < -50 &&
      s.dept !== 'Medical' &&
      s.id !== 'cmo' &&
      s.id !== 'rehab'
  );
  const rivalSuitor =
    state.owners
      .filter((o) => !o.isUser)
      .sort((a, b) => a.wins - b.wins || b.netWorthB - a.netWorthB)[0] ||
    state.owners.find((o) => !o.isUser);

  const toggleTier = (tier: number) => {
    setCollapsedTiers((prev) => ({ ...prev, [tier]: !prev[tier] }));
  };

  return (
    <div data-testid="unified-31-coach-tree-root" className="space-y-4">
      {/* STAFF RIFT / RESIGNATION THREAT CRISIS BANNER (Triggered when relationship < -50) */}
      {onResolveCoachCrisis &&
        crisisCoaches.map((coach) => {
          const buyoutCost = Number((coach.salary * coach.years).toFixed(2));
          const repairCost = Number(Math.max(1.5, coach.salary * 0.45).toFixed(2));
          const userTeamObj = state.owners.find((o) => o.id === state.userTeamId);
          const eligibleForTrade = coach.rating >= 82 || (userTeamObj?.wins || 0) >= 4;
          const pickRound: 1 | 2 | 3 = coach.rating >= 88 ? 1 : coach.rating >= 84 ? 2 : 3;

          return (
            <div
              key={`crisis_${coach.id}`}
              className="bg-rose-950/30 border border-rose-500/60 rounded-xl p-4 space-y-3"
            >
              <div>
                <div className="text-xs font-mono text-rose-400 font-bold flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  TOXIC RELATIONSHIP CRISIS ALERT (RELATIONSHIP {coach.ownerRelationship})
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Staff Mutiny Threat: {coach.role} {coach.name} ({coach.rating} OVR)
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Remaining guaranteed contract: <strong className="font-mono text-white">${buyoutCost.toFixed(2)}M ({coach.years} yrs @ ${coach.salary.toFixed(2)}M/yr)</strong>.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => onResolveCoachCrisis(coach.id, 'repair_bonus')}
                  className="p-3 rounded-lg bg-[#0b101b] hover:bg-emerald-600/20 border border-[#1f2b3e] hover:border-emerald-500 text-left transition cursor-pointer"
                >
                  <div className="text-xs font-bold text-emerald-400">1. Repair &amp; Bonus Extension</div>
                  <div className="text-[11px] font-mono text-slate-300 mt-1">
                    Cost: -${repairCost.toFixed(2)}M Cash · Rel → +25
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onResolveCoachCrisis(coach.id, 'fire_buyout')}
                  className="p-3 rounded-lg bg-[#0b101b] hover:bg-rose-600/20 border border-[#1f2b3e] hover:border-rose-500 text-left transition cursor-pointer"
                >
                  <div className="text-xs font-bold text-rose-400">2. Terminate &amp; Pay Buyout</div>
                  <div className="text-[11px] font-mono text-rose-300 mt-1">
                    Penalty: -${buyoutCost.toFixed(2)}M Liquid Cash
                  </div>
                </button>
                {rivalSuitor && (
                  <button
                    type="button"
                    disabled={!eligibleForTrade}
                    onClick={() => onResolveCoachCrisis(coach.id, 'rival_trade')}
                    className={`p-3 rounded-lg border text-left transition ${
                      eligibleForTrade
                        ? 'bg-[#0b101b] hover:bg-amber-500/20 border-amber-500/50 cursor-pointer'
                        : 'bg-[#0b101b]/50 border-[#1f2b3e] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-xs font-bold text-amber-400">
                      3. Trade Coach to {rivalSuitor.abbr} (Rd {pickRound} Pick)
                    </div>
                    <div className="text-[11px] font-mono text-emerald-400 mt-1">
                      Saves ${buyoutCost.toFixed(2)}M Cash · Gain Rd {pickRound} Pick
                    </div>
                  </button>
                )}
              </div>
            </div>
          );
        })}

      {/* Top Unified 31-Man 6-Tier Coaching Architecture, Payroll, Owner Authority & War Chest Header */}
      <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 shadow-lg space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                Unified 31-Man 6-Tier NFU Coaching Architecture
              </span>
              <span
                data-testid="unified-staff-payroll-badge"
                className="text-xs font-mono px-2 py-0.5 rounded bg-slate-950 border border-emerald-500/40 text-emerald-300 font-bold"
              >
                Total Annual Staff Payroll: ${totalStaffPayrollM.toFixed(2)}M/yr
              </span>
              <span className="text-xs font-mono text-slate-400">
                ({metrics.coaching31Count} Coaches + Executives &amp; Medical in dedicated tabs)
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-1">
              Modern 6-Tier Coaching Tree, Internal Promotion Ladder &amp; Resolution JC-2A Carousel
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Clean 2-pill sub-toggle: Coaching Depth Chart (Default) | Poaching Wire */}
            <div
              className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 font-mono text-xs"
              role="tablist"
              aria-label="Coaches Sub-View Toggle"
            >
              <button
                type="button"
                role="tab"
                aria-selected={coachesSubView === 'depth_chart'}
                data-testid="coaches-subtab-depth_chart"
                onClick={() => setCoachesSubView('depth_chart')}
                className={`px-3 py-1 rounded-md font-bold transition cursor-pointer whitespace-nowrap ${
                  coachesSubView === 'depth_chart'
                    ? 'bg-emerald-500 text-[#060911] shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Coaching Depth Chart
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={coachesSubView === 'poaching_wire'}
                data-testid="coaches-subtab-poaching_wire"
                onClick={() => setCoachesSubView('poaching_wire')}
                className={`px-3 py-1 rounded-md font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  coachesSubView === 'poaching_wire'
                    ? 'bg-amber-500 text-[#060911] shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span>Poaching Wire</span>
                {(openUnderlyingAlertsCount > 0 || (poach && !poach.resolved)) && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      coachesSubView === 'poaching_wire'
                        ? 'bg-[#060911] text-amber-300'
                        : 'bg-amber-400 text-[#060911]'
                    }`}
                  >
                    {openUnderlyingAlertsCount + (poach && !poach.resolved ? 1 : 0)}
                  </span>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={onFireAndInterimPromoteHc}
              className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-semibold cursor-pointer"
              title="Fires Current HC and automatically elevates Tier 1 Assistant HC into High-Morale Interim HC"
            >
              Fire HC → Elevate AHC
            </button>
          </div>
        </div>

        {/* 6 Live Tier Synergy Telemetry Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2.5">
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] font-mono text-slate-400">TIER 1 AHC SHIELD</div>
            <div className="text-sm font-bold text-emerald-400">
              +{metrics.ahcShieldBoostPct}% Captain Shield
            </div>
            <div className="text-[10px] text-slate-500">Auto Interim HC Ready</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] font-mono text-slate-400">TIER 3 IN-WAITING</div>
            <div className="text-sm font-bold text-purple-400">
              {metrics.tier3CoordinatorsInWaiting.length} Coords Ready
            </div>
            <div className="text-[10px] text-slate-500">Zero-Dropoff Succession</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] font-mono text-slate-400">TIER 4 STARTERS</div>
            <div className="text-sm font-bold text-amber-400">
              -{metrics.tier4StarterPenaltyReductionPct}% Penalties
            </div>
            <div className="text-[10px] text-slate-500">8 Primary Pos Coaches</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] font-mono text-slate-400">TIER 5 DEPTH XP</div>
            <div className="text-sm font-bold text-cyan-400">
              {metrics.tier5BackupRookieXpMultiplier}x Weekly XP
            </div>
            <div className="text-[10px] text-slate-500">2nd/3rd-String &amp; Rookies</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] font-mono text-slate-400">TIER 6 QC &amp; 4TH-DN</div>
            <div className="text-sm font-bold text-sky-400">
              +{metrics.tier6QcCounterEfficiencyBonusPct}% Counter / +{metrics.tier6Analytics4thDownWinProbPct}% Win
            </div>
            <div className="text-[10px] text-slate-500">4 QC + Research Director</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] font-mono text-slate-400">5-MAN S&amp;C STAFF</div>
            <div className="text-sm font-bold text-rose-400">
              -{metrics.tier6ScSoftTissuePreventionPct}% Soft-Tissue
            </div>
            <div className="text-[10px] text-slate-500">Q4 Stamina &amp; Rehab</div>
          </div>
        </div>

        {/* PATCH 4.7.1: 3 OWNER COACHING AUTHORITY BUTTONS ABSORBED INTO UNIFIED HEADER */}
        {onOwnerStaffInteraction && (
          <div
            data-testid="owner-coaching-authority-bar"
            className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-3 border-t border-slate-800"
          >
            <button
              type="button"
              data-testid="owner-authority-hands-off-btn"
              onClick={() => onOwnerStaffInteraction('autonomy_bonus')}
              className="p-3 rounded-lg bg-slate-950/90 hover:bg-emerald-600/15 border border-slate-800 hover:border-emerald-500 text-left transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-bold text-white gap-2">
                <span className="flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>🤝 Pledge Hands-Off Autonomy &amp; Staff Bonus Pool</span>
                </span>
                <span className="font-mono text-emerald-400 shrink-0">-$1.5M</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                +14 Relationship with all Coaches &amp; GM · +4% Locker Room Chemistry
              </div>
            </button>

            <button
              type="button"
              data-testid="owner-authority-red-phone-btn"
              onClick={() => onOwnerStaffInteraction('red_phone_meddle', 'oc')}
              className="p-3 rounded-lg bg-slate-950/90 hover:bg-amber-600/15 border border-slate-800 hover:border-amber-500 text-left transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-bold text-amber-400 gap-2">
                <span className="flex items-center gap-1.5">
                  <PhoneCall className="w-4 h-4 shrink-0" />
                  <span>☎️ Halftime &quot;Red Phone&quot; Play-Calling Mandate</span>
                </span>
                <span className="font-mono shrink-0">-16 Rel</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Overrides OC/DC scheme autonomy (-16 Relationship to HC, OC &amp; DC)
              </div>
            </button>

            <button
              type="button"
              data-testid="owner-authority-press-critique-btn"
              onClick={() => onOwnerStaffInteraction('press_critique', 'dc')}
              className="p-3 rounded-lg bg-slate-950/90 hover:bg-rose-600/15 border border-slate-800 hover:border-rose-500 text-left transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-bold text-rose-400 gap-2">
                <span className="flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span>🎙️ Publicly Critique Coordinators in Post-Game Press</span>
                </span>
                <span className="font-mono shrink-0">-20 Rel</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Deflects fan blame (+2% Fan Morale) but drops HC/OC/DC Relationship by -20
              </div>
            </button>
          </div>
        )}

      </div>

      {/* POACHING WIRE SUB-VIEW (Dedicated 2-Column Rising Stars Alerts + 32-Team League Poaching Wire) */}
      {coachesSubView === 'poaching_wire' && (
      <div
        data-testid="coaches-poaching-wire-2col"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
      <div className="lg:col-span-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-amber-500/35 rounded-xl px-4 py-2.5">
          <div className="text-xs font-mono font-bold text-amber-300 uppercase">
            🔥 Your Coaching Tree &amp; Rising Stars Poaching Alerts
          </div>
          <button
            type="button"
            data-testid="simulate-rival-poach-btn"
            onClick={onTriggerNewCoachingPoachEvent}
            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-500/45 text-[11px] font-mono font-bold flex items-center gap-1 cursor-pointer transition"
          >
            <RefreshCw className="w-3 h-3" />
            Simulate Rival Poach Attempt
          </button>
        </div>
      {/* Offseason Coaching Carousel & Resolution JC-2A Poaching Decision Card */}
      {poach && (
        <div
          data-testid="coaching-carousel-poach-card"
          data-suitor-abbr={poach.poachingTeamAbbr || poach.suitorTeamAbbr}
          data-suitor-name={poach.poachingTeamName || poach.suitorTeamName}
          className={`rounded-xl p-4 border-2 ${
            poach.resolved
              ? 'bg-slate-900/70 border-slate-800'
              : 'bg-amber-950/20 border-amber-500/60 shadow-lg'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                Coaching Carousel Poaching Alert • Rival Interview Request
              </span>
              {poach.isResolutionJc2aEligible && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                  NFU Resolution JC-2A Eligible: Awards 2 Special 3rd-Round Comp Picks!
                </span>
              )}
            </div>
            <span
              data-testid="coaching-carousel-suitor-label"
              className="text-xs font-mono text-slate-400"
            >
              Suitor: {poach.poachingTeamName || poach.suitorTeamName} ({poach.poachingTeamAbbr || poach.suitorTeamAbbr})
            </span>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed mb-3">
            The <strong>{poach.poachingTeamName || poach.suitorTeamName}</strong> have requested permission to hire your{' '}
            <strong>
              {poach.targetStaffCurrentRole} {poach.targetStaffName} ({poach.targetStaffRating} OVR)
            </strong>{' '}
            as their new <strong>{poach.offeredRoleTitle}</strong> at{' '}
            <strong>${(poach.poachingOfferSalaryM ?? poach.offeredSalaryM).toFixed(2)}M/yr</strong> (current salary: $
            {poach.targetStaffSalaryM.toFixed(2)}M/yr). Your Tier 3 Coordinator-in-Waiting{' '}
            <strong>
              {poach.internalReplacementName} ({poach.internalReplacementCurrentRole})
            </strong>{' '}
            is ready for immediate internal promotion if you grant permission.
          </p>

          {poach.resolved ? (
            <div className="text-xs font-mono text-emerald-400 bg-slate-950/80 border border-slate-800 rounded px-3 py-2">
              RESOLVED: {poach.resolutionOutcome}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <button
                onClick={() => onResolveCoachingPoachEvent('PROMOTE_AND_MATCH')}
                className="p-3 rounded-lg bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/40 text-left transition-all"
              >
                <div className="text-xs font-bold text-emerald-300 mb-1">
                  1. Promote Internally & Match Pay (${poach.offeredSalaryM.toFixed(2)}M/yr)
                </div>
                <p className="text-[11px] text-slate-300">
                  Match {poach.suitorTeamAbbr}’s salary offer out of Owner Cash, confer Senior/Associate HC title, and boost Relationship by +18.
                </p>
              </button>

              <button
                onClick={() => onResolveCoachingPoachEvent('BLOCK_LATERAL')}
                className="p-3 rounded-lg bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/40 text-left transition-all"
              >
                <div className="text-xs font-bold text-amber-300 mb-1">
                  2. Block Move Under Contract (-18 Relationship)
                </div>
                <p className="text-[11px] text-slate-300">
                  Deny interview permission. {poach.targetStaffName} stays on his current contract, but loses -18 Owner Relationship & -12 Trust.
                </p>
              </button>

              <button
                onClick={() => onResolveCoachingPoachEvent('GRANT_PERMISSION_JC2A')}
                className="p-3 rounded-lg bg-sky-950/40 hover:bg-sky-900/50 border border-sky-500/40 text-left transition-all"
              >
                <div className="text-xs font-bold text-sky-300 mb-1">
                  3. Grant Permission & Promote {poach.internalReplacementName}
                </div>
                <p className="text-[11px] text-slate-300">
                  Promote Coordinator-in-Waiting {poach.internalReplacementName} from within
                  {poach.isResolutionJc2aEligible
                    ? ' AND receive 2 Special 3rd-Round Comp Picks under Resolution JC-2A!'
                    : ' and earn +6 League Coaching Tree Goodwill!'}
                </p>
              </button>
            </div>
          )}
        </div>
      )}

      {/* PATCH 6.3.9: 6-TIER UNDERLYING STAFF UPWARD MOBILITY & 32-TEAM POACHING CAROUSEL */}
      {underlyingPoachAlerts.length > 0 && (
        <div
          data-testid="underlying-staff-poaching-ladder-section"
          className="bg-slate-900 border border-purple-500/45 rounded-xl p-4 space-y-3 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono text-[10px] font-bold uppercase">
                  6-TIER UNDERLYING STAFF UPWARD MOBILITY &amp; 32-TEAM POACHING LADDER
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold">
                  {openUnderlyingAlertsCount} Active Rival Poach Raid{openUnderlyingAlertsCount === 1 ? '' : 's'}
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-1">
                Tiers 3–6 &amp; Front-Office Rising Stars Poaching Alerts (Pass-Game Coord, QB Coach, Asst Position, QC &amp; Asst GM)
              </h4>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenStaffMarketplaceForRole && (
                <button
                  type="button"
                  data-testid="coaches-poach-rival-underlying-staff-btn"
                  onClick={() => onOpenStaffMarketplaceForRole('off_pgc')}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/45 text-rose-200 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  🔥 Poach Rival Rising Stars (Tier 3–6) →
                </button>
              )}
              {onTriggerUnderlyingStaffPoachAlert && (
                <button
                  type="button"
                  data-testid="trigger-underlying-poach-btn"
                  onClick={onTriggerUnderlyingStaffPoachAlert}
                  className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/35 border border-purple-500/40 text-purple-200 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Tier 3–6 Poach Wire
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {underlyingPoachAlerts.map((alert) => {
              const tierTag =
                alert.targetStaffTier === 0
                  ? 'FRONT OFFICE · ASST GM / SCOUTING'
                  : `TIER ${alert.targetStaffTier} COACHING LADDER`;
              return (
                <div
                  key={alert.id}
                  data-testid={`underlying-poach-card-${alert.id}`}
                  data-underlying-poach-card="true"
                  className={`rounded-xl p-3.5 border space-y-2.5 ${
                    alert.resolved
                      ? 'bg-slate-950/60 border-slate-800'
                      : 'bg-slate-950/95 border-amber-500/45'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono text-[9px] font-bold uppercase">
                          {tierTag}
                        </span>
                        {alert.isJc2aGmEligible && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[9px] font-bold uppercase">
                            JC-2A Eligible: Two 3rd-Rd Comp Picks
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-white mt-1">
                        {alert.suitorTeamName} ({alert.suitorTeamAbbr}) poaching{' '}
                        <span className="text-emerald-300">{alert.targetStaffName}</span> ({alert.targetStaffRole} · {alert.targetStaffRating} OVR)
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        Offered promotion to <strong className="text-amber-300">{alert.offeredRoleTitle}</strong> at{' '}
                        <strong className="font-mono text-white">${alert.offeredSalaryM.toFixed(1)}M/yr</strong> (currently ${alert.targetStaffSalaryM.toFixed(1)}M/yr).
                        {alert.nextTierBackfillName && (
                          <>
                            {' '}Next-tier successor ready: <strong className="text-sky-300">{alert.nextTierBackfillName}</strong> ({alert.nextTierBackfillRole}).
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {alert.resolved ? (
                    <div className="text-[11px] font-mono text-emerald-400 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5">
                      ✅ RULING COMMITTED: {alert.resolutionSummary}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        data-testid={`underlying-poach-promote-${alert.id}`}
                        onClick={() =>
                          onResolveUnderlyingStaffPoachAlert?.(alert.id, 'PROMOTE_INTERNALLY')
                        }
                        className="w-full text-left px-2.5 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-mono text-[11px] font-bold transition cursor-pointer"
                      >
                        🔼 Promote Internally Up Our 6-Tier Ladder &amp; Match Pay (${alert.offeredSalaryM.toFixed(1)}M/yr → {alert.internalPromotionTargetRoleTitle} · +2 OVR &amp; 95 Loyalty)
                      </button>
                      <button
                        type="button"
                        data-testid={`underlying-poach-counter-${alert.id}`}
                        onClick={() =>
                          onResolveUnderlyingStaffPoachAlert?.(alert.id, 'COUNTER_TITLE_BONUS')
                        }
                        className="w-full text-left px-2.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 font-mono text-[11px] font-bold transition cursor-pointer"
                      >
                        💰 Counter with Title Bump (&apos;Associate Coordinator&apos;) &amp; +${alert.retentionBonusM.toFixed(1)}M Retention Bonus (+15 Rel)
                      </button>
                      <button
                        type="button"
                        data-testid={`underlying-poach-bless-${alert.id}`}
                        onClick={() =>
                          onResolveUnderlyingStaffPoachAlert?.(alert.id, 'BLESS_AND_AUTO_PROMOTE')
                        }
                        className="w-full text-left px-2.5 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-mono text-[11px] font-bold transition cursor-pointer"
                      >
                        🤝 Bless Promotion to {alert.suitorTeamName} &amp; Auto-Promote Next Tier Up
                        {alert.isJc2aGmEligible ? ' (+2 3rd-Rd JC-2A Picks & +8 Goodwill)' : ' (+8 Staff Tree Goodwill)'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>

      {/* Right Column: 32-TEAM LEAGUE-WIDE COACHING & FRONT-OFFICE POACHING WIRE */}
      <div className="lg:col-span-6 space-y-4">
      {leagueWidePoachingWire.length > 0 ? (
        <div
          data-testid="league-wide-32team-poaching-wire-staff"
          className="bg-slate-900 border border-cyan-500/40 rounded-xl p-4 space-y-3 shadow-lg"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono text-[10px] font-bold uppercase">
                  🌐 32-TEAM LEAGUE-WIDE COACHING &amp; FRONT-OFFICE POACHING WIRE
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[10px] font-bold">
                  {leagueWidePoachingWire.length} Active Rival-to-Rival Moves
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-1">
                Rival Clubs Poaching Coordinators, Position Coaches &amp; Assistant GMs Around the NFU
              </h4>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {leagueWidePoachingWire.map((mv) => (
              <div
                key={mv.id}
                data-testid={`staff-league-poach-wire-card-${mv.id}`}
                className="rounded-lg bg-slate-950/90 border border-slate-800 hover:border-cyan-500/45 p-3 flex flex-col justify-between gap-2 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 font-bold">
                      {mv.fromTeamAbbr} → {mv.toTeamAbbr}
                    </span>
                    <span className="text-amber-300 font-bold tabular-nums">
                      {mv.candidateRating} OVR · ${mv.offeredSalaryM.toFixed(2)}M/yr
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white">
                    {mv.candidateName}{' '}
                    <span className="text-slate-400 font-normal">
                      ({mv.fromRoleTitle} → {mv.toRoleTitle})
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{mv.moveSummary}</p>
                </div>
                <div className="pt-1.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  {mv.hijackedByUser ? (
                    <span className="text-[11px] font-mono font-bold text-emerald-400">
                      ✓ Hijacked &amp; Hired onto Your Staff!
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`staff-hijack-league-poach-btn-${mv.id}`}
                      onClick={() => onHijackLeaguePoachingWireMove?.(mv)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-400 text-amber-200 hover:text-[#060911] border border-amber-500/45 font-mono text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
                    >
                      🦅 Hijack / Counter-Offer Candidate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-400">
          No active league-wide rival poaching moves recorded yet this cycle.
        </div>
      )}
      </div>
      </div>
      )}

      {/* COACHING DEPTH CHART SUB-VIEW (Default): Compact Tier Filter Pills + 6-Tier Ladder */}
      {coachesSubView === 'depth_chart' && (
      <div className="space-y-3" data-testid="coaching-6tier-hierarchy">
        {/* Compact Tier Filter Pills */}
        <div
          data-testid="coaches-tier-filter-bar"
          className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5"
        >
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            {(
              [
                { id: 'ALL' as const, label: `All Tiers (${normalizedStaff.length})` },
                { id: 'COORDINATORS' as const, label: 'Coordinators (T1–T3)' },
                { id: 'POSITION' as const, label: 'Position Coaches (T4–T5)' },
                { id: 'QC_SC' as const, label: 'QC & S&C (T6)' },
              ]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`coaches-tier-filter-${f.id.toLowerCase()}`}
                onClick={() => setTierFilter(f.id)}
                className={`px-3 py-1 rounded-lg font-bold border transition cursor-pointer ${
                  tierFilter === f.id
                    ? 'bg-emerald-500 text-[#060911] border-emerald-400'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Click any coach card to open full RPG Dossier (Talk · Promote · Replace · Allies &amp; Clashes)
          </span>
        </div>

        {BEARS_TIER_META.filter((meta) => {
          if (tierFilter === 'ALL') return true;
          if (tierFilter === 'COORDINATORS') return meta.tier <= 3;
          if (tierFilter === 'POSITION') return meta.tier === 4 || meta.tier === 5;
          return meta.tier === 6;
        }).map((meta) => {
          const tierStaff = normalizedStaff.filter((s) => (s.bearsTier ?? 0) === meta.tier);
          const isCollapsed = Boolean(collapsedTiers[meta.tier]);

          return (
            <div
              key={meta.tier}
              data-testid={`coaching-tier-${meta.tier}`}
              className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden"
            >
              <button
                onClick={() => toggleTier(meta.tier)}
                className="w-full px-4 py-3 bg-slate-950/90 hover:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-left border-b border-slate-800/80"
              >
                <div className="flex items-center gap-2.5">
                  {isCollapsed ? (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-emerald-400" />
                  )}
                  <span className="text-sm font-bold text-white">{meta.title}</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border ${meta.badgeColor}`}
                  >
                    {tierStaff.length} Staff
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 max-w-xl truncate">
                  {meta.description}
                </span>
              </button>

              {!isCollapsed && (
                <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {tierStaff.map((member) => {
                    const isSeatVacant = isStaffSeatNameVacant(
                      member.name,
                      member.years,
                      member.isVacant
                    );

                    if (isSeatVacant) {
                      const topRoleFa = availableFaStaffPool
                        .filter((c) => {
                          if (c.roleId === member.id) return true;
                          if (member.id === 'hc' || member.id === 'asst_hc') {
                            return c.category === 'HEAD_COACH';
                          }
                          if (member.id === 'oc' || member.id === 'dc' || member.id === 'stc') {
                            return c.category === 'COORDINATORS';
                          }
                          if ((member.bearsTier ?? 4) <= 4) {
                            return c.category === 'POSITION_COACHES' || c.category === 'COORDINATORS';
                          }
                          return c.category === 'ASSISTANTS_QC' || c.category === 'POSITION_COACHES';
                        })
                        .sort(
                          (a, b) =>
                            (a.roleId === member.id ? -1 : 0) - (b.roleId === member.id ? -1 : 0) ||
                            b.rating - a.rating
                        )
                        .slice(0, 2);

                      const internalSuccessor =
                        normalizedStaff
                          .filter(
                            (s) =>
                              s.id !== member.id &&
                              !isStaffSeatNameVacant(s.name, s.years, s.isVacant) &&
                              ((s.promotableToRoles || []).includes(member.id) ||
                                (member.id === 'hc' &&
                                  (s.id === 'asst_hc' || s.id === 'oc' || s.id === 'dc' || s.id === 'off_pgc')) ||
                                (member.id === 'oc' &&
                                  (s.id === 'off_pgc' || s.id === 'qb_coach' || s.id === 'wr_coach')) ||
                                (member.id === 'dc' &&
                                  (s.id === 'db_coach' || s.id === 'sr_def_asst' || s.id === 'lb_coach')) ||
                                ((s.bearsTier ?? 0) > (member.bearsTier ?? 1) &&
                                  (s.side === member.side || member.side === 'ALL')))
                          )
                          .sort((a, b) => b.rating - a.rating)[0] || null;

                      const vacancyImpactMsg =
                        member.id === 'hc'
                          ? '⚠️ Master Gameplan & +2 OVR Scheme Fit bonuses offline until a Head Coach is hired.'
                          : member.id === 'oc' || member.id === 'dc' || member.id === 'stc'
                          ? `⚠️ ${member.role} play-calling scheme boosts & halftime counter-adjustments are paused until this seat is filled.`
                          : `⚠️ ${member.role} unit technique XP, rookie progression & sub-package coaching multipliers are paused while vacant.`;

                      return (
                        <div
                          key={member.id}
                          data-testid={`vacant-seat-card-${member.id}`}
                          data-coach-tree-card="true"
                          data-vacant-seat="true"
                          className="bg-[#0b101b] border-2 border-rose-500/65 rounded-xl p-3.5 flex flex-col justify-between space-y-2.5"
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="inline-block px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-mono text-[9px] font-extrabold uppercase">
                                  🚨 SEAT VACANT — {member.role.toUpperCase()} SEARCH ACTIVE
                                </span>
                                <div className="text-sm font-bold text-white mt-1">
                                  {member.role} Chair Open ($0 Buyout)
                                </div>
                              </div>
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[9px] font-bold shrink-0">
                                EMPTY CHAIR
                              </span>
                            </div>

                            <div className="bg-rose-950/35 border border-rose-500/40 rounded-lg p-2.5 text-[11px] text-rose-200 leading-snug">
                              {vacancyImpactMsg}
                            </div>
                          </div>

                          <div className="space-y-1.5 pt-1">
                            {onHireFreeAgentStaff &&
                              topRoleFa.map((cand) => (
                                <button
                                  key={cand.id}
                                  type="button"
                                  data-testid={`vacant-${member.id}-instant-hire-${cand.id}`}
                                  onClick={() => onHireFreeAgentStaff(cand, member.id)}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 font-mono text-[10px] font-bold transition cursor-pointer flex items-center justify-between gap-1.5"
                                >
                                  <span className="truncate">
                                    ✍️ Instant-Hire Top Free Agent: {cand.name} ({cand.rating} OVR · ${cand.desiredSalaryM.toFixed(1)}M/yr)
                                  </span>
                                  <span className="shrink-0 text-emerald-300">HIRE →</span>
                                </button>
                              ))}

                            {internalSuccessor && (
                              <button
                                type="button"
                                data-testid={`vacant-${member.id}-promote-internal-btn`}
                                onClick={() =>
                                  onPromoteStaffInternally(internalSuccessor.id, member.id)
                                }
                                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-mono text-[10px] font-bold transition cursor-pointer truncate"
                              >
                                🔼 Promote Internal Successor: {internalSuccessor.name} (Current {internalSuccessor.role} · {internalSuccessor.rating} OVR)
                              </button>
                            )}

                            <button
                              type="button"
                              data-testid={`vacant-${member.id}-open-market-btn`}
                              onClick={() => {
                                if (onOpenStaffMarketplaceForRole) {
                                  onOpenStaffMarketplaceForRole(member.id);
                                } else if (onOpenHireModal) {
                                  onOpenHireModal(member);
                                }
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-mono text-[10px] font-bold transition cursor-pointer text-center"
                            >
                              🔍 Open Full {member.role} Free Agency Market &amp; Interview Candidates →
                            </button>
                          </div>
                        </div>
                      );
                    }

                    const cohesionRow = cohesionRowByStaffId.get(member.id);
                    const stratFallback = !cohesionRow
                      ? buildStaffStrategyProfile64(member, state)
                      : null;
                    const coachPersonality =
                      cohesionRow?.personality || stratFallback?.personality || 'Analytical';
                    const coachReputation =
                      cohesionRow?.reputation || stratFallback?.reputation || 'Good';
                    const coachAlliesPreview =
                      cohesionRow?.worksWellWithNames?.slice(0, 2).join(', ') ||
                      stratFallback?.worksWellWith?.slice(0, 2).join(', ') ||
                      'Balanced';

                    return (
                      <div
                        key={member.id}
                        data-testid={`unified-coach-card-${member.id}`}
                        data-coach-tree-card="true"
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          onOpenRpgModal({ entityType: 'STAFF', entityId: member.id })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenRpgModal({ entityType: 'STAFF', entityId: member.id });
                          }
                        }}
                        className="bg-slate-950/90 border border-slate-800 hover:border-emerald-500/60 hover:bg-slate-900/90 rounded-lg p-3 flex flex-col justify-between space-y-2 cursor-pointer transition group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className="shrink-0">
                                <NoirPortraitCard
                                  personId={`${state.userTeamId}_${member.id}_${member.name}`}
                                  name={member.name}
                                  roleLabel={member.role}
                                  entityType="STAFF"
                                  age={member.age || 40}
                                  teamColor={userTeam?.color || '#10b981'}
                                  teamAbbr={userTeam?.abbr || 'NFU'}
                                  size="xs"
                                  hideBottomStamp
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold truncate">
                                  {member.role}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                  <span className="text-sm font-bold text-white group-hover:text-emerald-300 transition truncate">
                                    {member.name}
                                  </span>
                                  {member.age && (
                                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                      ({member.age})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="shrink-0">
                            {state.leagueSettings?.showCoachOvrOnHiringMarket ? (
                              <span
                                data-testid="coach-ovr-exact-badge"
                                data-fog-tier="false"
                                className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold whitespace-nowrap"
                              >
                                {member.rating} OVR
                              </span>
                            ) : (
                              <span
                                data-testid="coach-ovr-tier-chip"
                                data-fog-tier="true"
                                className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold uppercase whitespace-nowrap ${
                                  member.rating >= 85
                                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                    : member.rating >= 78
                                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                                    : member.rating >= 70
                                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                                    : 'bg-slate-800 border-slate-600 text-slate-300'
                                }`}
                                title="Coach OVR Fog-of-War Active (Toggle 'Show Coach OVR on Hiring Market' in Settings to reveal exact OVR)"
                              >
                                {member.rating >= 85
                                  ? 'Elite (85+)'
                                  : member.rating >= 78
                                  ? 'Above Avg (78-84)'
                                  : member.rating >= 70
                                  ? 'Average (70-77)'
                                  : 'Developing (<70)'}
                              </span>
                            )}
                            </div>
                          </div>

                          {/* Folded Staff Cohesion: Personality Trait & Cohesion Rating */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            <span
                              data-staff-cohesion-badge="true"
                              className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 font-mono text-[10px] font-bold"
                              title={`Allies: ${coachAlliesPreview}`}
                            >
                              {coachPersonality} · {coachReputation}
                            </span>
                            {member.specialtyTag && (
                              <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded px-1.5 py-0.5 truncate max-w-full">
                                {member.specialtyTag}
                              </span>
                            )}
                            {member.isMinorityCandidate && (
                              <span
                                className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30"
                                title="Eligible for 2 Special 3rd-Round Compensatory Picks under NFU Resolution JC-2A if hired away as a rival HC or GM"
                              >
                                JC-2A
                              </span>
                            )}
                          </div>

                          {member.isFormerNfuPlayer && (
                            <div
                              data-testid={`coach-former-nfu-badge-${member.id}`}
                              className="text-[10px] font-mono font-bold text-amber-200 bg-gradient-to-r from-amber-500/20 to-emerald-500/20 border border-amber-400/50 rounded px-2 py-0.5 mt-1.5 truncate"
                            >
                              {member.formerNfuPlayerBadge ||
                                `🏈 Former NFU Player (${member.formerNfuTeamAbbr || 'NFU'} · ${member.formerNfuCareerSeasons || 10} Yrs)`}
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                          <div className="grid grid-cols-3 gap-1 text-[10px] font-mono">
                            <div className="bg-slate-900 px-2 py-1 rounded">
                              <span className="text-slate-500 block">TEACH</span>
                              <span className="text-white font-bold">{member.teachingRating}</span>
                            </div>
                            <div className="bg-slate-900 px-2 py-1 rounded">
                              <span className="text-slate-500 block">SCHEME</span>
                              <span className="text-white font-bold">{member.schemeAdaptation}</span>
                            </div>
                            <div className="bg-slate-900 px-2 py-1 rounded">
                              <span className="text-slate-500 block">OWNER REL</span>
                              <span
                                className={`font-bold ${
                                  member.ownerRelationship >= 20
                                    ? 'text-emerald-400'
                                    : member.ownerRelationship <= -20
                                    ? 'text-rose-400'
                                    : 'text-amber-300'
                                }`}
                              >
                                {member.ownerRelationship >= 0
                                  ? `+${member.ownerRelationship}`
                                  : member.ownerRelationship}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 pt-0.5">
                            <span>
                              ${member.salary.toFixed(2)}M/yr · {member.years} yr(s)
                            </span>
                            <span className="text-emerald-400 group-hover:text-emerald-300 font-bold text-[10px] whitespace-nowrap">
                              Dossier · Talk / Replace →
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. CORPORATE NAMING RIGHTS & JERSEY PATCH PORTFOLIO PANEL
// ============================================================================

interface CorporateNamingRightsPortfolioPanelProps {
  state: LeagueState;
  onSignNamingRightsDeal: (offerId: string) => void;
  onOpenRpgModal: (target: RpgNpcTarget) => void;
  onCallJerseyPatchBoardroomVote?: () => void;
  onToggleBlackoutUniform?: () => void;
  onTriggerSponsorEscalatorAudit?: (slot: SponsorContractSlotId) => void;
  onExerciseSponsorEarlyBuyout?: (slot: SponsorContractSlotId) => void;
  onResolveSponsorBreach?: (slot: SponsorContractSlotId, action: 'PROTECT_RPG' | 'ACCEPT_TERMINATION') => void;
}

export const CorporateNamingRightsPortfolioPanel: React.FC<
  CorporateNamingRightsPortfolioPanelProps
> = ({
  state,
  onSignNamingRightsDeal,
  onOpenRpgModal,
  onCallJerseyPatchBoardroomVote,
  onTriggerSponsorEscalatorAudit,
  onExerciseSponsorEarlyBuyout,
  onResolveSponsorBreach,
}) => {
  const [activeOfferSlot, setActiveOfferSlot] = useState<SponsorContractSlotId | null>(null);
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const nr = state.namingRights;
  const totals = calculateNamingRightsWeeklyAndAnnual(state);
  const activeContracts = syncActiveSponsorContracts(state);
  const isLight = state.leagueSettings?.themeMode === 'BROADCAST_DAYLIGHT';
  const fmtSignedM = (val: number) =>
    val >= 0 ? `+$${val}M` : `-$${Math.abs(val)}M`;

  // System Update 2.3 Cross-Tab Sync: TeamPresident.corporatePartnerships (+15% to +25% Naming Rights & Patch Multiplier)
  const presPartnerships = state.cSuite?.president?.corporatePartnerships || 82;
  const presBoostPct = Math.min(25, Math.max(15, Math.round(15 + ((presPartnerships - 70) / 29) * 10)));
  const presMult = 1 + presBoostPct / 100;

  const stadiumOffers = (nr?.availableOffers || [])
    .filter((o) => o.assetType === 'STADIUM_MARQUEE')
    .map((o) => ({ ...o, annualCashM: Number((o.annualCashM * presMult).toFixed(1)) }));
  const trainingOffers = (nr?.availableOffers || [])
    .filter((o) => o.assetType === 'TRAINING_PRACTICE_PATCH')
    .map((o) => ({ ...o, annualCashM: Number((o.annualCashM * presMult).toFixed(1)) }));
  const gameDayPatchOffers = (nr?.availableOffers || [])
    .filter((o) => o.assetType === 'GAMEDAY_JERSEY_PATCH')
    .map((o) => ({ ...o, annualCashM: Number((o.annualCashM * presMult).toFixed(1)) }));

  const patchProposal = state.proposals.find((p) => p.type === 'gameday_jersey_patch');
  const isGameDayPatchLegal =
    nr?.gameDayJerseyPatchLegalized || patchProposal?.status === 'PASSED';

  const contractSlotDescriptors: {
    slot: SponsorContractSlotId;
    title: string;
    emptyHint: string;
    contract: ActiveSponsorContract | null;
    offerCount: number;
  }[] = [
    {
      slot: 'marquee',
      title: 'Asset A · Stadium Naming Rights',
      emptyHint: 'Unbranded Civic Venue — browse 8–15 year corporate naming offers.',
      contract: activeContracts.marquee,
      offerCount: stadiumOffers.length,
    },
    {
      slot: 'trainingCenter',
      title: 'Asset B · Practice Patch',
      emptyHint: 'Open practice jersey & facility sponsor inventory.',
      contract: activeContracts.trainingCenter,
      offerCount: trainingOffers.length,
    },
    {
      slot: 'jerseyPatch',
      title: 'Asset C · Game-Day Patch',
      emptyHint: isGameDayPatchLegal
        ? 'Legalized! Browse 5–8 year 3x3" Game-Day Chest Patch bids.'
        : 'Pass the 24-Vote Boardroom Resolution to unlock Game-Day Patch bids.',
      contract: activeContracts.jerseyPatch,
      offerCount: gameDayPatchOffers.length,
    },
  ];

  const activeModalOffers =
    activeOfferSlot === 'marquee'
      ? stadiumOffers
      : activeOfferSlot === 'trainingCenter'
      ? trainingOffers
      : activeOfferSlot === 'jerseyPatch'
      ? gameDayPatchOffers
      : [];

  return (
    <div className="bg-slate-900 border border-emerald-500/40 rounded-xl p-4 space-y-4 shadow-lg">
      {/* Header & Live Revenue Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
              100% Unshared Bucket 3 Owner Cash
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold">
              President Boost: +{presBoostPct}% ({state.cSuite?.president?.name || 'Team President'})
            </span>
            <span
              data-testid="sponsor-forbes-brand-equity-badge"
              className={`text-[11px] font-mono font-bold ${
                totals.totalForbesEquityBonusM < 0 ? 'text-rose-400' : 'text-amber-300'
              }`}
            >
              {fmtSignedM(totals.totalForbesEquityBonusM)} Forbes Brand Equity
            </span>
          </div>
          <h3 className="text-base font-bold text-white mt-1">
            Commercial Sponsorship &amp; 3x3&quot; Jersey Patch Portfolio
          </h3>
        </div>

        <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2">
          <div>
            <div className="text-[10px] font-mono text-slate-400">ANNUAL NAMING &amp; PATCH CASH</div>
            <div className="text-sm font-mono font-bold text-emerald-400 tabular-nums">
              +${totals.totalNamingAnnualM.toFixed(1)}M/yr (+${totals.weeklyNamingCashM.toFixed(2)}M/wk)
            </div>
          </div>
          <div className="pl-3 border-l border-slate-800 text-right font-mono">
            <div className="text-[10px] text-slate-400">ACTIVE</div>
            <div className="text-sm font-black text-white">
              {[activeContracts.marquee, activeContracts.trainingCenter, activeContracts.jerseyPatch].filter(Boolean).length} / 3
            </div>
          </div>
        </div>
      </div>

      {/* UNIFIED 3-COLUMN ACTIVE PORTFOLIO ROW (Merged Contract Ledger + Stadium Roof & Jersey Visual Previews) */}
      <div
        data-testid="active-sponsor-contracts-ledger"
        className="grid grid-cols-1 lg:grid-cols-3 gap-3.5"
      >
        {contractSlotDescriptors.map(({ slot, title, emptyHint, contract, offerCount }) => {
          const roi = contract ? evaluateSponsorContractRoi(state, contract) : null;
          const pctRemaining = contract
            ? Math.max(
                5,
                Math.min(100, Math.round((contract.yearsRemaining / Math.max(1, contract.totalTermYears)) * 100))
              )
            : 0;
          const gradeColor = !roi
            ? 'text-slate-300 bg-slate-800 border-slate-700'
            : roi.roiScore >= 84
            ? 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40'
            : roi.roiScore >= 68
            ? 'text-sky-300 bg-sky-500/20 border-sky-500/40'
            : roi.roiScore >= 50
            ? 'text-amber-300 bg-amber-500/20 border-amber-500/40'
            : 'text-rose-300 bg-rose-500/20 border-rose-500/40';

          return (
            <div
              key={slot}
              data-testid={`sponsor-contract-card-${slot}`}
              data-years-remaining={contract?.yearsRemaining ?? 0}
              data-roi-score={roi?.roiScore ?? 0}
              className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 ${
                roi?.breachRiskActive
                  ? 'bg-rose-950/20 border-rose-500/60'
                  : roi?.expiringSoon
                  ? 'bg-amber-950/15 border-amber-500/50'
                  : contract
                  ? 'bg-slate-950/90 border-slate-800'
                  : 'bg-slate-950/75 border-dashed border-slate-700'
              }`}
            >
              <div className="space-y-2.5">
                {/* Slot Header & ROI / Status Pill */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase text-emerald-400 font-bold truncate">
                      {title}
                    </div>
                    {contract ? (
                      <>
                        <div className="text-sm font-black text-white flex items-center gap-1.5 mt-0.5 truncate">
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-mono font-black text-white shrink-0"
                            style={{ backgroundColor: contract.patchColorHex }}
                          >
                            {contract.patchMonogram}
                          </span>
                          <span className="truncate">{contract.sponsorName}</span>
                        </div>
                        <div className="text-[11px] font-mono text-emerald-400 font-bold mt-0.5">
                          ${contract.currentAnnualCashM.toFixed(1)}M/yr
                          {contract.currentAnnualCashM > contract.baseAnnualCashM && (
                            <span className="text-amber-300 ml-1">
                              (Base ${contract.baseAnnualCashM.toFixed(1)}M+)
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="text-sm font-bold text-slate-300 mt-0.5">
                        Open Inventory ($0.0M/yr)
                      </div>
                    )}
                  </div>

                  {roi ? (
                    <div
                      data-testid={`sponsor-roi-badge-${slot}`}
                      className={`px-2 py-1 rounded-lg border text-center font-mono shrink-0 ${gradeColor}`}
                    >
                      <div className="text-[8px] uppercase">ROI</div>
                      <div className="text-[11px] font-black">
                        {roi.grade} ({roi.roiScore}%)
                      </div>
                    </div>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono text-[9px] font-bold shrink-0">
                      OPEN SLOT
                    </span>
                  )}
                </div>

                {/* Integrated Visual Marquee / Jersey Preview Strip (Single Unified Location) */}
                {slot === 'marquee' && (
                  <div
                    data-testid="sponsor-preview-stadium-marquee-box"
                    className={`rounded-lg p-2.5 border text-center ${
                      isLight ? 'bg-slate-100 text-slate-900' : 'bg-slate-900/90 text-white'
                    }`}
                    style={{ borderColor: nr?.activeStadiumDeal?.patchColorHex || userTeam.color }}
                  >
                    <div className="text-[9px] font-mono uppercase tracking-widest text-slate-400 truncate">
                      {state.stadium.roofType || 'Open-Air'} · Default Risk{' '}
                      <strong
                        className={
                          (nr?.activeStadiumDeal?.annualBankruptcyRiskPct || 0) >= 10
                            ? 'text-rose-400'
                            : 'text-emerald-400'
                        }
                      >
                        {nr?.activeStadiumDeal?.annualBankruptcyRiskPct || 0}%/yr
                      </strong>
                    </div>
                    <div className="text-xs font-black tracking-tight mt-0.5 truncate">
                      {state.stadium.name.toUpperCase()}
                    </div>
                  </div>
                )}

                {slot === 'trainingCenter' && (
                  <div className="rounded-lg p-2.5 border border-slate-800 bg-slate-900/80 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {nr?.activeTrainingPatchDeal?.brandPrefix || `${userTeam.city} Practice HQ`}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Camp, Weekday Pressers &amp; Bunker
                      </div>
                    </div>
                    <div
                      data-testid="sponsor-preview-practice-jersey-box"
                      className="relative w-12 h-14 rounded-t-lg rounded-b border-2 bg-slate-800 text-white flex flex-col items-center justify-center shrink-0"
                      style={{ borderColor: userTeam.color }}
                    >
                      {nr?.activeTrainingPatchDeal && (
                        <div
                          className="absolute top-1 right-1 px-1 rounded text-[7px] font-mono font-black text-white"
                          style={{ backgroundColor: nr.activeTrainingPatchDeal.patchColorHex }}
                        >
                          {nr.activeTrainingPatchDeal.patchMonogram}
                        </div>
                      )}
                      <span className="text-[7px] font-mono text-slate-300 mt-1">PRAC</span>
                      <span className="text-sm font-black leading-none">1</span>
                    </div>
                  </div>
                )}

                {slot === 'jerseyPatch' && (
                  <div className="rounded-lg p-2.5 border border-slate-800 bg-slate-900/80 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                            isGameDayPatchLegal
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {isGameDayPatchLegal ? '24-VOTE LEGAL' : 'LOCKED (24-VOTE)'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 leading-snug">
                        {nr?.activeGameDayPatchDeal
                          ? `${nr.activeGameDayPatchDeal.companyName} (${fmtSignedM(nr.activeGameDayPatchDeal.forbesBrandEquityBonusM)} Equity)`
                          : '-6% Purist Fan Morale trade-off upon signing'}
                      </div>
                    </div>
                    <div
                      data-testid="sponsor-preview-gameday-jersey-box"
                      className="relative w-12 h-14 rounded-t-lg rounded-b border-2 text-white flex flex-col items-center justify-center shrink-0"
                      style={{ backgroundColor: userTeam.color, borderColor: 'rgba(255,255,255,0.35)' }}
                    >
                      {nr?.activeGameDayPatchDeal ? (
                        <div
                          className="absolute top-1 right-1 px-1 rounded text-[7px] font-mono font-black text-white border border-white/60"
                          style={{ backgroundColor: nr.activeGameDayPatchDeal.patchColorHex }}
                        >
                          {nr.activeGameDayPatchDeal.patchMonogram}
                        </div>
                      ) : (
                        <div className="absolute top-1 right-1 px-0.5 rounded text-[6px] font-mono text-white/75 border border-dashed border-white/50">
                          3x3&quot;
                        </div>
                      )}
                      <span className="text-[7px] font-mono font-bold mt-1">{userTeam.abbr}</span>
                      <span className="text-sm font-black leading-none">1</span>
                    </div>
                  </div>
                )}

                {slot === 'marquee' && !nr?.activeStadiumDeal && (
                  <div
                    data-testid="traditional-unsponsored-cathedral-badge"
                    className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200 font-mono text-[10px] font-bold leading-snug"
                  >
                    🏛️ Traditional Unsponsored Cathedral (+5% Heritage Fan Pulse)
                  </div>
                )}

                {contract && roi ? (
                  <>
                    {/* Yearly Countdown Bar */}
                    <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span
                          data-testid={`sponsor-countdown-${slot}`}
                          className="font-bold text-white"
                        >
                          {contract.yearsRemaining} of {contract.totalTermYears} Yrs Left
                        </span>
                        <span className="text-slate-400">
                          Rem ${roi.remainingTotalValueM.toFixed(1)}M
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            roi.expiringSoon ? 'bg-amber-400' : 'bg-emerald-400'
                          }`}
                          style={{ width: `${pctRemaining}%` }}
                        />
                      </div>
                    </div>

                    {/* 3 Performance Escalator Clauses */}
                    <div className="space-y-1 text-[10px] font-mono">
                      <div
                        className={`flex items-center justify-between px-2 py-1 rounded border ${
                          contract.playoffEscalatorApplied
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span>Playoff / 10+ W (+8%/yr)</span>
                        <span className="font-bold">
                          {contract.playoffEscalatorApplied ? '✓ ACTIVE' : roi.playoffEligibleNow ? '⚡ READY' : 'LOCKED'}
                        </span>
                      </div>
                      <div
                        className={`flex items-center justify-between px-2 py-1 rounded border ${
                          contract.championshipEscalatorApplied
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span>Gridiron Bowl (+15% + $5M)</span>
                        <span className="font-bold">
                          {contract.championshipEscalatorApplied ? '✓ ACTIVE' : roi.championshipEligibleNow ? '⚡ READY' : 'LOCKED'}
                        </span>
                      </div>
                      <div
                        className={`flex items-center justify-between px-2 py-1 rounded border ${
                          contract.fanPulseEscalatorApplied
                            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span>90%+ Fan Pulse (+$2.0M/yr)</span>
                        <span className="font-bold">
                          {contract.fanPulseEscalatorApplied ? '✓ ACTIVE' : roi.fanPulseEligibleNow ? '⚡ READY' : 'LOCKED'}
                        </span>
                      </div>
                    </div>

                    {/* Sponsor Breach Warning Banner */}
                    {roi.breachRiskActive && (
                      <div
                        data-testid={`sponsor-breach-warning-${slot}`}
                        className="bg-rose-950/60 border border-rose-500/60 rounded-lg p-2 space-y-1.5"
                      >
                        <div className="text-[10px] font-mono font-black text-rose-200">
                          🚨 Clawback Risk: {roi.breachReasons.join(' · ')}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            data-testid={`sponsor-protect-rpg-${slot}`}
                            onClick={() => onResolveSponsorBreach?.(slot, 'PROTECT_RPG')}
                            className="flex-1 px-2 py-1 rounded bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-mono text-[10px] font-bold cursor-pointer"
                          >
                            💬 Protect Deal
                          </button>
                          <button
                            type="button"
                            data-testid={`sponsor-accept-termination-${slot}`}
                            onClick={() => onResolveSponsorBreach?.(slot, 'ACCEPT_TERMINATION')}
                            className="px-2 py-1 rounded bg-rose-600/30 hover:bg-rose-600/45 border border-rose-400/50 text-rose-200 font-mono text-[10px] font-bold cursor-pointer"
                          >
                            Exit
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-400 leading-snug">{emptyHint}</p>
                )}
              </div>

              {/* Footer Actions: Browse Offers / Negotiate Modal Trigger + Escalator/Buyout */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  data-testid={`sponsor-browse-offers-btn-${slot}`}
                  onClick={() => setActiveOfferSlot(slot)}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer transition shadow flex items-center justify-between"
                >
                  <span>Browse Offers / Negotiate</span>
                  <span>({offerCount}) →</span>
                </button>

                {slot === 'jerseyPatch' && !isGameDayPatchLegal && onCallJerseyPatchBoardroomVote && (
                  <button
                    type="button"
                    onClick={onCallJerseyPatchBoardroomVote}
                    className="w-full py-1.5 px-2.5 rounded-lg bg-purple-600/25 hover:bg-purple-600/40 border border-purple-500/50 text-purple-200 font-mono text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <Sparkles className="w-3 h-3" />
                    Call 24-Vote Resolution to Legalize
                  </button>
                )}

                {contract && roi && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid={`sponsor-trigger-escalator-${slot}`}
                      onClick={() => onTriggerSponsorEscalatorAudit?.(slot)}
                      className="py-1.5 px-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/45 text-emerald-200 font-mono text-[10px] font-bold cursor-pointer transition text-center"
                    >
                      ⚡ Audit Escalator
                    </button>
                    <button
                      type="button"
                      data-testid={`sponsor-early-buyout-${slot}`}
                      onClick={() => onExerciseSponsorEarlyBuyout?.(slot)}
                      className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-amber-950/50 border border-slate-700 hover:border-amber-500/50 text-amber-200 font-mono text-[10px] font-bold cursor-pointer transition text-center"
                      title={
                        roi.penaltyFreeOptOut
                          ? 'Exercise $0 Penalty-Free Opt-Out'
                          : `Exercise Early Buyout (-$${roi.buyoutFeeM.toFixed(1)}M 15% Fee)`
                      }
                    >
                      🔓 Buyout ({roi.penaltyFreeOptOut ? '$0' : `-$${roi.buyoutFeeM.toFixed(1)}M`})
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* PER-SLOT BROWSE OFFERS / NEGOTIATE MODAL */}
      {activeOfferSlot && (
        <ModalPortal
          data-testid="sponsor-offers-modal"
          onBackdropClick={() => setActiveOfferSlot(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden bg-[#0b101b] border border-emerald-500/50 rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-800 bg-[#0b101b]">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  Unshared Bucket 3 Commercial Offers · President Boost +{presBoostPct}%
                </div>
                <h4 className="text-base font-bold text-white mt-0.5">
                  {activeOfferSlot === 'marquee'
                    ? 'Asset A: Stadium Marquee Naming Rights Offers'
                    : activeOfferSlot === 'trainingCenter'
                    ? 'Asset B: Training Center & Practice Patch Offers'
                    : 'Asset C: Sunday Game-Day 3x3" Jersey Chest Patch Offers'}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                {activeOfferSlot === 'jerseyPatch' && !isGameDayPatchLegal && onCallJerseyPatchBoardroomVote && (
                  <button
                    type="button"
                    onClick={onCallJerseyPatchBoardroomVote}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Call 24-Vote Resolution
                  </button>
                )}
                <button
                  type="button"
                  data-testid="close-sponsor-offers-modal-btn"
                  onClick={() => setActiveOfferSlot(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close Sponsor Offers"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeModalOffers.map((offer) => {
                const isActive =
                  (activeOfferSlot === 'marquee' && nr?.activeStadiumDeal?.id === offer.id) ||
                  (activeOfferSlot === 'trainingCenter' && nr?.activeTrainingPatchDeal?.id === offer.id) ||
                  (activeOfferSlot === 'jerseyPatch' && nr?.activeGameDayPatchDeal?.id === offer.id);
                const isCrypto = offer.sector === 'CRYPTO_FINTECH';
                const lockedByRule = activeOfferSlot === 'jerseyPatch' && !isGameDayPatchLegal;
                return (
                  <div
                    key={offer.id}
                    className={`rounded-xl p-3.5 border flex flex-col justify-between space-y-2.5 ${
                      isActive
                        ? 'bg-emerald-950/35 border-emerald-500'
                        : isCrypto
                        ? 'bg-amber-950/20 border-amber-500/40'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {offer.sector}
                        </span>
                        {isCrypto && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                            15% Default Risk
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-bold text-white mt-1.5">{offer.brandPrefix}</div>
                      <div className="text-xs text-slate-400">{offer.companyName}</div>
                      <div className="text-sm font-mono font-bold text-emerald-400 mt-1">
                        +${offer.annualCashM.toFixed(1)}M / yr · {offer.totalYears} Yrs
                      </div>
                      <div
                        className={`text-[11px] font-mono font-semibold ${
                          offer.forbesBrandEquityBonusM < 0 ? 'text-rose-400' : 'text-sky-400'
                        }`}
                      >
                        {fmtSignedM(offer.forbesBrandEquityBonusM)} Forbes Brand Equity
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">{offer.tagline}</p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOfferSlot(null);
                          onOpenRpgModal({
                            entityType: 'SPONSOR_CEO',
                            entityId: offer.id,
                            forcedTopicId: 'CEO_STADIUM_NAMING_RIGHTS',
                            contextPayload: {
                              sponsorName: offer.companyName,
                              annualCashM: offer.annualCashM,
                            },
                          });
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                        Talk to CEO {offer.ceoName.split(' ')[0]}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSignNamingRightsDeal(offer.id);
                          setActiveOfferSlot(null);
                        }}
                        disabled={isActive || lockedByRule}
                        className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 ${
                          isActive
                            ? 'bg-emerald-600/30 text-emerald-300 cursor-default'
                            : lockedByRule
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        }`}
                      >
                        {lockedByRule && <Lock className="w-3 h-3" />}
                        {isActive
                          ? 'ACTIVE DEAL'
                          : lockedByRule
                          ? 'Requires 24 Votes'
                          : `Sign $${offer.annualCashM.toFixed(1)}M/yr Deal`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
