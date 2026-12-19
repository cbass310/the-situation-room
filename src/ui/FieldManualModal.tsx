import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Gavel,
  Radar,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';
import { formatCalendarStamp } from '../core';
import {
  BRANCH_PROFILES,
  CLEARANCE_TIER_SPECS,
  POTUS_ARCHETYPE_RULES,
  getDepartmentBranding,
  type DefenseGameState,
  type MilitaryBranchId,
  type PotusArchetypeId,
} from '../domain/defense';

interface FieldManualModalProps {
  state: DefenseGameState;
  onClose: () => void;
}

type ManualTab = 'ROLE' | 'WAR_POWERS' | 'BRANCHES' | 'ENDGAMES';

const TOUR_STEPS = [
  {
    step: 1,
    title: 'Intel & Fog of War',
    badge: 'STEP 1 OF 3 · USSPACECOM',
    summary:
      'Every hostile syndicate begins hidden under fog-of-war. Deploy U.S. Space Force to a theater or execute Tier 1 Orbital SIGINT Sweeps to push Intel % through 25% (Financier) → 50% (Lieutenant) → 75% (Safe House) → 100% (Leader).',
    tip: 'Click any Syndicate card on the Left Panel to view its 4-tier network tree with [REDACTED] nodes.',
    Icon: Radar,
  },
  {
    step: 2,
    title: 'NSC Clearance & War Powers',
    badge: 'STEP 2 OF 3 · CONSTITUTIONAL GATE',
    summary:
      'Tier 1 recon/cyber ops are SecDef autonomous. Tier 2 precision strikes & raids require POTUS sign-off. Tier 3 Carrier Blockades & Army Stabilizations require a Congressional AUMF—launching without one starts the 60-Day War Powers Clock.',
    tip: 'Click the War Powers badge or any Washington Stakeholder card to lobby Congress for an AUMF (-8 PC) or outreach (-10 PC).',
    Icon: ShieldAlert,
  },
  {
    step: 3,
    title: 'Managing the 5 Branches',
    badge: 'STEP 3 OF 3 · JOINT FORCE',
    summary:
      'Forward deployments project deterrence on the Global Vector Map but accumulate Fatigue and drain weekly upkeep. Recall tired branches to CONUS Garrison to recover (+4 Readiness / -7 Fatigue weekly), and spend quarterly appropriations on R&D Tech Levels (1–5).',
    tip: 'Use "Walk the E-Ring (3/3)" each week to handle off-the-record Pentagon hallway encounters for bonus PC, Readiness, or Intel.',
    Icon: Shield,
  },
] as const;

export function FieldManualModal({ state, onClose }: FieldManualModalProps) {
  const [tab, setTab] = useState<ManualTab>('ROLE');
  const [tourStepIndex, setTourStepIndex] = useState<number | null>(null);
  const dept = getDepartmentBranding(state.administration);
  const stamp = formatCalendarStamp(state.calendar);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeTour = tourStepIndex !== null ? TOUR_STEPS[tourStepIndex] : null;
  const TourIcon = activeTour?.Icon;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="tactical-panel max-w-4xl w-full max-h-[90dvh] flex flex-col overflow-hidden rounded-lg border border-[#FFB000]/55 bg-[#0E121A] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dynamic Header */}
        <div className="shrink-0 px-4 py-3 border-b border-[#232B3A] bg-[#131823] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#FFB000] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-white leading-tight">
                SecDef Field Manual &amp; National Security Rulebook — {dept.fullName}
              </h2>
              <div className="font-mono text-[10px] text-slate-400">
                {stamp} · TERM {state.calendar.term} · {state.calendar.calendarYear} Q{state.calendar.quarter} · {dept.code} EDITION
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTourStepIndex(tourStepIndex === null ? 0 : null)}
              className="btn-neon-primary min-h-[34px] px-3 rounded font-mono text-[11px] flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>[ 3-Step Quick-Start Tour ]</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Field Manual"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded border border-[#232B3A] bg-[#0A0C10] text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Interactive 3-Step Quick-Start Tour Banner */}
        {activeTour && TourIcon && (
          <div className="shrink-0 border-b border-[#33FF66]/45 bg-[#33FF66]/10 px-4 py-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#33FF66]">
                <TourIcon className="w-4 h-4 shrink-0" />
                <span>{activeTour.badge}: {activeTour.title}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={tourStepIndex === 0}
                  onClick={() => setTourStepIndex((prev) => Math.max(0, (prev ?? 0) - 1))}
                  className="min-h-[30px] px-2 rounded border border-[#232B3A] bg-[#0A0C10] text-slate-200 disabled:opacity-40 font-mono text-[10px] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" /> PREV
                </button>
                {tourStepIndex !== null && tourStepIndex < TOUR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setTourStepIndex((prev) => (prev ?? 0) + 1)}
                    className="btn-neon-primary min-h-[30px] px-2.5 rounded font-mono text-[10px] flex items-center gap-1 cursor-pointer"
                  >
                    NEXT <ArrowRight className="w-3 h-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setTourStepIndex(null)}
                    className="min-h-[30px] px-2.5 rounded bg-[#FFB000] text-[#0A0C10] font-mono text-[10px] font-bold cursor-pointer"
                  >
                    FINISH TOUR
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-100 leading-relaxed">{activeTour.summary}</p>
            <p className="font-mono text-[11px] text-[#FFB000]">TIP: {activeTour.tip}</p>
          </div>
        )}

        {/* 4 Interactive Tabs */}
        <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 border-b border-[#232B3A] bg-[#11151D]">
          {(
            [
              { id: 'ROLE', label: `1. SecDef & ${dept.code}` },
              { id: 'WAR_POWERS', label: '2. Clearance & WPR' },
              { id: 'BRANCHES', label: '3. 5 Branches & Intel' },
              { id: 'ENDGAMES', label: '4. Endgames' },
            ] as Array<{ id: ManualTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[42px] px-2 py-2 font-mono text-[11px] font-bold border-b-2 transition cursor-pointer ${
                tab === t.id
                  ? 'border-[#FFB000] text-[#FFB000] bg-[#FFB000]/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {tab === 'ROLE' && (
            <>
              <div className="rounded border border-[#232B3A] bg-[#11151D] p-4 space-y-2">
                <h3 className="font-display text-xl font-bold uppercase text-white">
                  Civilian Control of the Military
                </h3>
                <p>
                  As Secretary of Defense, you serve at the pleasure of the President while remaining
                  accountable to the Constitution, Congress, and the American public. You translate
                  political strategy into joint military execution—balancing hard deterrence, budget
                  discipline, and civil-military norms.
                </p>
                <p className="text-xs font-mono text-[#FFB000]">
                  ACTIVE BRANDING: {dept.fullName} ({dept.code}) —{' '}
                  {dept.isWarDept
                    ? 'Rebranded by Executive Order for assertive deterrence signaling.'
                    : 'Standard post-1947 institutional defense posture.'}
                </p>
              </div>

              <div className="space-y-2">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#33FF66] font-bold">
                  HOW POTUS ARCHETYPES BEND THE RULES
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(POTUS_ARCHETYPE_RULES) as PotusArchetypeId[]).map((arch) => {
                    const rule = POTUS_ARCHETYPE_RULES[arch];
                    const isCurrent = state.administration.potusArchetype === arch;
                    return (
                      <div
                        key={arch}
                        className={`rounded border p-3 ${
                          isCurrent
                            ? 'border-[#33FF66] bg-[#33FF66]/10'
                            : 'border-[#232B3A] bg-[#0A0C10]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono text-xs font-bold">
                          <span className="text-white">{rule.label}</span>
                          {isCurrent && <span className="text-[10px] text-[#33FF66]">SITTING</span>}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{rule.summary}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'WAR_POWERS' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {([1, 2, 3] as const).map((tier) => {
                  const spec = CLEARANCE_TIER_SPECS[tier];
                  return (
                    <div
                      key={tier}
                      className="rounded border border-[#232B3A] bg-[#11151D] p-3.5 space-y-1.5"
                    >
                      <div className="font-mono text-[11px] font-bold text-[#FFB000]">
                        {spec.code} · {spec.label}
                      </div>
                      <div className="font-mono text-xs font-bold text-[#33FF66]">
                        {spec.authority}
                      </div>
                      <p className="text-xs text-slate-300">{spec.summary}</p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded border border-[#FF3B30]/45 bg-[#FF3B30]/10 p-4 space-y-2">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#FF3B30]">
                  <ShieldAlert className="w-4 h-4" />
                  <span>THE 60-DAY WAR POWERS CLOCK</span>
                </div>
                <p className="text-xs text-slate-200">
                  Committing Tier 3 forces (Navy Carrier Blockades or Army Stabilization brigades)
                  without a Congressional AUMF starts a ticking <strong>60-Day Clock</strong> (+7 days
                  per turn). Crossing Day 60 without securing an AUMF or recalling Tier 3 forces
                  drains House &amp; Senate approval and escalates House Impeachment pressure—1.5× faster
                  under <strong>Constitutional Watchdog</strong> leadership.
                </p>
              </div>

              <div className="rounded border border-[#232B3A] bg-[#0A0C10] p-4 space-y-1.5">
                <div className="font-mono text-xs font-bold text-[#FFB000]">
                  POLITICAL CAPITAL (PC) ECONOMY
                </div>
                <p className="text-xs text-slate-300">
                  Political Capital fuels high-stakes moves: pitching Tier 2/3 operations, whipping
                  an AUMF floor vote (<strong>-8 PC</strong>), and conducting direct stakeholder
                  outreach (<strong>-10 PC</strong> for +10% approval). It regenerates +2 weekly,
                  +6 at every 13-week quarterly budget review, and surges after decisive operational
                  victories or smart E-Ring hallway encounters.
                </p>
              </div>
            </>
          )}

          {tab === 'BRANCHES' && (
            <>
              <div className="rounded border border-[#33FF66]/40 bg-[#33FF66]/10 p-4 space-y-1.5">
                <div className="font-mono text-xs font-bold text-[#33FF66]">
                  FOG-OF-WAR UNLOCK LADDER
                </div>
                <div className="font-mono text-xs text-white flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A]">
                    25% FINANCIER
                  </span>
                  <span>→</span>
                  <span className="px-2 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A]">
                    50% LIEUTENANT
                  </span>
                  <span>→</span>
                  <span className="px-2 py-0.5 rounded bg-[#0A0C10] border border-[#232B3A]">
                    75% SAFE HOUSE
                  </span>
                  <span>→</span>
                  <span className="px-2 py-0.5 rounded bg-[#0A0C10] border border-[#33FF66]">
                    100% LEADER
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  Stationing <strong>U.S. Space Force</strong> over a syndicate’s region passively
                  increases Intel % every week. Neutralize the Leader tier to dismantle the syndicate
                  permanently and halt its plot countdown timer.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(BRANCH_PROFILES) as MilitaryBranchId[]).map((bId) => {
                  const prof = BRANCH_PROFILES[bId];
                  return (
                    <div
                      key={bId}
                      className="rounded border border-[#232B3A] bg-[#11151D] p-3 space-y-1"
                    >
                      <div className="font-display text-base font-bold uppercase text-white">
                        {state.branches[bId].name}
                      </div>
                      <div className="font-mono text-[10px] text-[#33FF66]">
                        {prof.commanderName} · {prof.commanderTitle}
                      </div>
                      <p className="text-xs text-slate-300">{prof.doctrineSummary}</p>
                      <div className="font-mono text-[10px] text-[#FFB000] pt-0.5">
                        {prof.techPerks}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'ENDGAMES' && (
            <div className="space-y-3">
              <div className="rounded border border-[#232B3A] bg-[#11151D] p-4 space-y-1.5">
                <div className="font-mono text-xs font-bold text-[#33FF66]">
                  YEAR 2 MIDTERMS (WEEK 104) &amp; YEAR 4 PRESIDENTIAL ELECTIONS (WEEK 208)
                </div>
                <p className="text-xs text-slate-300">
                  Casualties, failed operations, and War Powers violations can flip House/Senate
                  control in Year 2. At Year 4, the incumbent either enters Lame-Duck Term 2 or a new
                  President takes office. Achieve <strong>Legacy Score ≥ 70%</strong> or{' '}
                  <strong>Senate Approval ≥ 70%</strong> to earn rare bipartisan holdover retention
                  under the new President and archetype.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded border border-[#33FF66]/45 bg-[#33FF66]/10 p-3.5 space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#33FF66]">
                    HISTORIC HERO TRACK
                  </div>
                  <p className="text-xs text-slate-200">
                    Contain a Stage 5 Global Flashpoint without crossing the nuclear threshold or
                    violating the Constitution to earn a Joint Resolution of Commendation.
                  </p>
                </div>

                <div className="rounded border border-[#FFB000]/50 bg-[#FFB000]/10 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#FFB000]">
                    <Gavel className="w-3.5 h-3.5" />
                    <span>25TH AMENDMENT (SEC 4)</span>
                  </div>
                  <p className="text-xs text-slate-200">
                    When Cabinet Instability spirals during a flashpoint, the VP approaches you for
                    the deciding Cabinet signature—triggering a dramatic 21-day Congressional vote.
                  </p>
                </div>

                <div className="rounded border border-[#FF3B30]/50 bg-[#FF3B30]/10 p-3.5 space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#FF3B30]">
                    IMPEACHMENT &amp; TRIAL
                  </div>
                  <p className="text-xs text-slate-200">
                    Repeated War Powers violations or unauthorized flashpoint escalation trigger
                    House Articles of Impeachment and a Senate Trial requiring 67 votes to remove.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
