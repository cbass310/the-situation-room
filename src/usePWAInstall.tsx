import React, { useCallback, useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { ModalPortal } from './ModalPortal';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    return outcome;
  }, [deferredPrompt]);

  return {
    canNativeInstall: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isOnline,
    promptInstall,
  };
}

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
  testId?: string;
  onNotify?: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  testId = 'pwa-install-app-btn',
  onNotify,
}) => {
  const { canNativeInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Automatically hide once running inside the installed standalone PWA window
  if (isInstalled) return null;

  const handleClick = async () => {
    if (canNativeInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        onNotify?.('📲 Gridiron Mogul installed to your device home screen!', 'emerald');
      }
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        data-testid={testId}
        onClick={handleClick}
        className={
          variant === 'card'
            ? 'px-3.5 py-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-300 hover:text-white font-mono text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5'
            : 'px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/45 text-emerald-300 hover:text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap'
        }
        title="Install Gridiron Mogul as a standalone Desktop or Mobile App"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>📲 Install App</span>
      </button>

      {showGuideModal && (
        <ModalPortal
          data-testid="pwa-install-guide-modal"
          backdropClassName="bg-black/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#0b101b] border border-emerald-500/45 shadow-2xl">
            <div className="shrink-0 px-5 pt-5 pb-3.5 border-b border-slate-800/80 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">
                    📲 Install Gridiron Mogul App
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    Offline-ready standalone mode · Full-screen boardroom
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close Install Guide"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              {isIOS ? (
                <ol className="space-y-2 text-xs text-slate-200 list-decimal list-inside font-mono">
                  <li>
                    Tap the <strong className="text-emerald-300">Share</strong> button at the bottom
                    of Safari.
                  </li>
                  <li>
                    Scroll down and tap{' '}
                    <strong className="text-emerald-300">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-emerald-300">Add</strong> to launch Gridiron Mogul
                    full-screen with offline saves.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2 text-xs text-slate-200 list-decimal list-inside font-mono">
                  <li>
                    Open the browser address bar or menu (<strong className="text-emerald-300">⋮</strong>{' '}
                    in Chrome / Edge).
                  </li>
                  <li>
                    Select <strong className="text-emerald-300">Install Gridiron Mogul</strong> (or{' '}
                    <strong className="text-emerald-300">Apps → Install this site as an app</strong>).
                  </li>
                  <li>
                    Launch from your desktop, taskbar, or home screen — works offline via Service
                    Worker caching.
                  </li>
                </ol>
              )}
            </div>

            <div className="shrink-0 px-5 pt-3 pb-5 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-xs font-extrabold cursor-pointer transition"
              >
                Got It
              </button>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = usePWAInstall();
  if (isOnline) return null;
  return (
    <div
      data-testid="pwa-offline-indicator"
      className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded-xl bg-amber-950/95 border border-amber-400/60 text-amber-200 font-mono text-xs font-bold flex items-center gap-2 shadow-xl"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>Offline Mode Active · Local Autosave Protected</span>
    </div>
  );
};
