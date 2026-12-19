import React, { useEffect, useState, useCallback } from 'react';
import { FileSignature, Landmark, ShieldCheck, ClipboardList } from 'lucide-react';
import { ModalPortal } from './ModalPortal';
import type { LeagueState } from './types';
import {
  formatMayorDisplayName,
  getOwnerDialogueName,
  resolveLiveChiefOfStaffName,
  resolveMetroCityName,
} from './engine';
import { NoirPortraitCard, TeamCrestSVG } from './NoirSvgStudio';

/**
 * Determines whether the 1.8s Terminal Software studio boot splash should play.
 * Automatically bypassed in headless Chrome / automated QA runs (unless explicitly
 * forced via `?forceSplash=1` or `sessionStorage.gm_force_terminal_splash === '1'`).
 */
function shouldShowTerminalBootSplash(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('forceSplash') === '1') return true;
    if (window.sessionStorage?.getItem('gm_force_terminal_splash') === '1') return true;
    const isQaGlobal = Boolean(
      (window as unknown as Record<string, boolean>).__nfuQaSmokeActive
    );
    const isAutomatedBrowser =
      Boolean(navigator.webdriver) || /HeadlessChrome/i.test(navigator.userAgent || '');
    if (isQaGlobal || isAutomatedBrowser) return false;
    return true;
  } catch {
    return false;
  }
}

export const TerminalSoftwareBootSplash: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => shouldShowTerminalBootSplash());
  const [fadingOut, setFadingOut] = useState<boolean>(false);

  const dismiss = useCallback(() => {
    setFadingOut(true);
    window.setTimeout(() => {
      setVisible(false);
    }, 180);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const autoTimer = window.setTimeout(() => {
      dismiss();
    }, 1800);

    const onKeyDown = () => dismiss();
    window.addEventListener('keydown', onKeyDown, { once: true });
    return () => {
      window.clearTimeout(autoTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <ModalPortal
      zIndexClass="z-[120]"
      backdropClassName="bg-[#05070d]"
      className={`!p-0 flex-col text-slate-100 select-none cursor-pointer transition-opacity duration-200 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      data-testid="terminal-software-splash"
      role="dialog"
      aria-label="Terminal Software Boot Intro"
      onClick={dismiss}
    >
      {/* Subtle broadcast-noir radial telemetry glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.14), rgba(245, 158, 11, 0.06) 36%, rgba(5, 7, 13, 0.98) 74%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6 gm-modal-enter">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/35 text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-[0.28em] mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>BOOT // STUDIO SIGNAL</span>
        </div>

        <h1 className="font-mono font-black tracking-[0.26em] text-2xl sm:text-4xl md:text-5xl text-white drop-shadow-[0_0_24px_rgba(16,185,129,0.45)]">
          TERMINAL SOFTWARE
        </h1>

        <div className="mt-4 w-56 h-[2px] rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-emerald-400"
            style={{ width: '100%' }}
          />
        </div>

        <p className="mt-3 font-mono text-[11px] tracking-[0.18em] uppercase text-slate-400">
          GRIDIRON MOGUL · OWNER SIM ENGINE
        </p>

        <p className="mt-8 font-mono text-[11px] text-slate-500 tracking-wide">
          Click or press any key to skip
        </p>
      </div>
    </ModalPortal>
  );
};

interface MayorsWelcomeMemorandumModalProps {
  state: LeagueState;
  onSignFranchiseDeed: () => void;
}

export const MayorsWelcomeMemorandumModal: React.FC<MayorsWelcomeMemorandumModalProps> = ({
  state,
  onSignFranchiseDeed,
}) => {
  const userTeam = state.owners.find((o) => o.id === state.userTeamId) || state.owners[0];
  const teamCity = userTeam?.city || 'Metro';
  const metroCity = resolveMetroCityName(teamCity);
  const teamName = userTeam?.name || 'Franchise';
  const stadiumName = state.stadium?.name || `${metroCity} Stadium`;
  const totalSeats =
    (state.stadium?.lowerCap || 0) +
      (state.stadium?.clubCap || 0) +
      (state.stadium?.suiteCap || 0) || 68000;
  const capacityStr = totalSeats.toLocaleString();
  const rawMayorName = (state.cityHall?.mayorName || 'Evelyn Hawthorne')
    .replace(/^Mayor\s+/i, '')
    .trim();
  const mayorDisplayName = formatMayorDisplayName(state.cityHall?.mayorName);
  const ownerName = getOwnerDialogueName(state);
  const cosName = resolveLiveChiefOfStaffName(state);

  const briefingChecklist = [
    {
      num: '1',
      title: 'Roster & Salary Cap',
      desc: 'Audit depth chart, cap space, and expiring contracts.',
    },
    {
      num: '2',
      title: 'Owner Mandates',
      desc: "Set your HC, GM, and CEO directives in the Owner's Suite.",
    },
    {
      num: '3',
      title: 'Staff & Game Plan',
      desc: 'Review coaching alignment and weekly offensive/defensive installs.',
    },
    {
      num: '4',
      title: 'Inbox & League Wire',
      desc: 'Check incoming Rival Owner, Alliance Owner, and media dispatches.',
    },
  ];

  return (
    <ModalPortal
      data-testid="mayors-welcome-memorandum-backdrop"
      className="gm-backdrop-fade"
    >
      <div
        data-testid="mayors-welcome-memorandum-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mayors-welcome-title"
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden rounded-2xl bg-[#0d1424] border-2 border-amber-400/80 shadow-[0_0_48px_rgba(245,158,11,0.22)] text-slate-100 gm-modal-enter"
      >
        {/* Sticky Top Civic Seal Header */}
        <div
          data-testid="mayors-welcome-header"
          className="shrink-0 px-5 py-3 bg-[#111827] border-b border-amber-400/35 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 p-1.5 rounded-xl bg-slate-950/75 border border-amber-400/40">
              <TeamCrestSVG team={userTeam} size={44} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-300">
                <Landmark className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  OFFICE OF THE MAYOR &bull; OFFICIAL FRANCHISE TRANSFER
                </span>
              </div>
              <h2
                id="mayors-welcome-title"
                className="text-lg sm:text-xl font-black text-white tracking-tight mt-0.5 truncate"
              >
                Welcome to {metroCity}, {ownerName}
              </h2>
              <div className="text-xs font-mono text-slate-300 truncate">
                {teamCity} {teamName} &middot; {stadiumName} ({capacityStr} seats)
              </div>
            </div>
          </div>

          <div
            data-testid="mayors-welcome-portrait-badge"
            className="flex items-center gap-2.5 bg-slate-950/70 border border-amber-400/40 rounded-xl px-2.5 py-1.5 shrink-0"
          >
            <NoirPortraitCard
              personId={`${state.userTeamId}_mayor_${rawMayorName}`}
              name={rawMayorName}
              roleLabel="City Mayor"
              entityType="COUNCIL_MAYOR"
              age={54}
              teamColor={userTeam?.color || '#f59e0b'}
              teamAbbr={userTeam?.abbr}
              size="sm"
              hideBottomStamp
              className="!w-12 !h-12"
            />
            <div className="text-left">
              <div className="text-xs font-bold text-amber-200 leading-tight">
                {mayorDisplayName}
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                City of {metroCity}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Memorandum Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-3 space-y-2.5">
          <div className="rounded-xl bg-[#090f1d] border border-slate-800/90 px-4 py-2.5 text-[13px] text-slate-200 leading-relaxed space-y-1.5">
            <p>
              <span className="font-bold text-white">Dear {ownerName},</span>
            </p>
            <p>
              On behalf of the <span className="font-semibold text-white">City of {metroCity}</span> and
              every loyal fan packing all {capacityStr} seats at{' '}
              <span className="font-semibold text-amber-300">{stadiumName}</span>, thank you for
              assuming ownership of the{' '}
              <span className="font-semibold text-white">
                {teamCity} {teamName}
              </span>
              .
            </p>
            <p className="text-slate-300">
              Expectations across {metroCity} are sky-high: our fanbase demands championship ambition on
              Sundays and disciplined stewardship in the boardroom. City Hall looks forward to
              working with your front office on the future of {stadiumName} and our civic
              partnership.
            </p>
          </div>

          {/* Highlighted Callout Box: Chief of Staff — Day 1 Briefing */}
          <div
            data-testid="mayors-welcome-cos-briefing"
            className="rounded-xl bg-amber-500/10 border border-amber-400/35 border-l-4 border-l-amber-400 px-3.5 py-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                <span>CHIEF OF STAFF &mdash; DAY 1 BRIEFING</span>
              </div>
              <span className="font-mono text-[10px] text-slate-300 shrink-0">
                Prepared by {cosName}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {briefingChecklist.map((item) => (
                <div
                  key={item.num}
                  className="rounded-lg bg-slate-950/65 border border-slate-800/80 px-2.5 py-2 text-xs leading-snug"
                >
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 font-mono text-[10px] font-black shrink-0">
                      {item.num}
                    </span>
                    <span>{item.title}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Primary Gold CTA Footer */}
        <div className="shrink-0 px-5 py-3 bg-[#0b1120] border-t border-amber-400/30 flex flex-col items-center gap-1.5">
          <button
            type="button"
            data-testid="sign-franchise-deed-btn"
            onClick={onSignFranchiseDeed}
            className="w-full py-2.5 px-5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-mono font-black text-xs sm:text-sm tracking-wider uppercase shadow-[0_0_24px_rgba(245,158,11,0.38)] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <FileSignature className="w-4 h-4 shrink-0" />
            <span>SIGN FRANCHISE DEED &amp; ENTER FRONT OFFICE</span>
          </button>
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              Signing archives a permanent copy of this memorandum into your Day-1 Inbox.
            </span>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
