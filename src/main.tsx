import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Remove any legacy persisted ad-dismissal keys without touching user/booking/campaign data
if (typeof window !== 'undefined') {
  try {
    const legacyDismissKeys = ['tc_dismissed_ad_slots_v1'];
    for (const key of legacyDismissKeys) {
      window.sessionStorage.removeItem(key);
      window.localStorage.removeItem(key);
    }
    for (const store of [window.sessionStorage, window.localStorage]) {
      for (let i = store.length - 1; i >= 0; i--) {
        const k = store.key(i);
        if (k && k.startsWith('tc_dismissed_ad')) {
          store.removeItem(k);
        }
      }
    }
  } catch {
    // Ignore storage access errors in restricted webviews
  }
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      void registration.update();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          void registration.update();
        }
      });
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
