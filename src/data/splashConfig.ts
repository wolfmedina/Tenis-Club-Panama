import type { SplashFrequency, SplashScreenConfig } from '../types/tennis';

export const DEFAULT_SPLASH_GIF_PATH =
  '/assets/aistudio/Logo_reveal_animation_creation_c4a18188_9a351930.gif';
export const DEFAULT_SPLASH_WEBM_PATH = '/assets/splash/tennis_club_splash.webm';
export const DEFAULT_SPLASH_MP4_PATH = '/assets/splash/tennis_club_splash.mp4';
export const DEFAULT_SPLASH_POSTER_PATH = '/assets/splash/tennis_club_splash_poster.jpg';

export const DEFAULT_SPLASH_DURATION_MS = 8000;
export const SPLASH_FADE_OUT_MS = 400;
export const SPLASH_BACKGROUND_COLOR = '#040B16';

export const SPLASH_SESSION_STORAGE_KEY = 'tc_splash_shown_session';
export const SPLASH_LAST_DATE_STORAGE_KEY = 'tc_splash_last_date';

export const SPLASH_FREQUENCY_LABELS: Record<SplashFrequency, string> = {
  siempre_inicio: 'Cada vez que se abre la app',
  una_vez_sesion: 'Una vez por sesión',
  una_vez_dia: 'Una vez por día',
};

export function createDefaultSplashConfig(): SplashScreenConfig {
  return {
    activo: true,
    frecuencia: 'siempre_inicio',
    recursoPersonalizadoUrl: '',
    recursoTipo: 'video_optimizado',
    duracionMs: DEFAULT_SPLASH_DURATION_MS,
  };
}

export function isCustomVideoAsset(url: string): boolean {
  const normalized = url.trim().toLowerCase();
  if (!normalized) return false;
  return (
    normalized.startsWith('data:video/') ||
    /\.mp4(\?.*)?$/.test(normalized) ||
    /\.webm(\?.*)?$/.test(normalized)
  );
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shouldShowSplashOnLaunch(
  config: SplashScreenConfig,
  isAutostart: boolean,
  storageOverride?: {
    sessionShown?: string | null;
    lastDate?: string | null;
    todayKey?: string;
  }
): boolean {
  if (isAutostart || !config.activo) {
    return false;
  }

  if (config.frecuencia === 'siempre_inicio') {
    return true;
  }

  const todayKey = storageOverride?.todayKey ?? getTodayDateKey();
  let sessionShown: string | null = storageOverride?.sessionShown ?? null;
  let lastDate: string | null = storageOverride?.lastDate ?? null;

  if (!storageOverride && typeof window !== 'undefined') {
    try {
      sessionShown = window.sessionStorage.getItem(SPLASH_SESSION_STORAGE_KEY);
    } catch {
      sessionShown = null;
    }
    try {
      lastDate = window.localStorage.getItem(SPLASH_LAST_DATE_STORAGE_KEY);
    } catch {
      lastDate = null;
    }
  }

  if (config.frecuencia === 'una_vez_sesion') {
    return sessionShown !== '1';
  }

  if (config.frecuencia === 'una_vez_dia') {
    return lastDate !== todayKey;
  }

  return true;
}

export function markSplashShown(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SPLASH_SESSION_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restriction
  }
  try {
    window.localStorage.setItem(SPLASH_LAST_DATE_STORAGE_KEY, getTodayDateKey());
  } catch {
    // Ignore storage restriction
  }
}
