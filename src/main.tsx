import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installDiagnosticConsoleCapture } from './diagnosticCapture';

installDiagnosticConsoleCapture();

createRoot(document.getElementById('root')!).render(<App />);

// QA Smoke Test Selector Sync Patch v7.0.9: Register offline-capable PWA Service Worker (always bypass stale SW cache)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    if ('caches' in window) {
      window.caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith('gridiron-mogul-') && k !== 'gridiron-mogul-shell-v7-0-9')
              .map((k) => window.caches.delete(k))
          )
        )
        .catch(() => undefined);
    }
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => undefined);
      })
      .catch(() => {
        // Service worker registration skipped in restricted preview frames
      });
  });
}

