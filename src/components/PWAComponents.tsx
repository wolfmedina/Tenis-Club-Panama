import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Download, Smartphone, WifiOff, X } from 'lucide-react';
import {
  DEFAULT_SPLASH_DURATION_MS,
  DEFAULT_SPLASH_GIF_PATH,
  DEFAULT_SPLASH_MP4_PATH,
  DEFAULT_SPLASH_POSTER_PATH,
  DEFAULT_SPLASH_WEBM_PATH,
  isCustomVideoAsset,
  SPLASH_FADE_OUT_MS,
} from '../data/splashConfig';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { SplashScreenConfig } from '../types/tennis';

export interface SplashScreenProps {
  onDone: () => void;
  config?: SplashScreenConfig;
  isPreview?: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onDone,
  config,
  isPreview = false,
}) => {
  const customUrl = config?.recursoPersonalizadoUrl?.trim() || '';
  const hasCustomUrl = Boolean(customUrl);
  const customIsVideo = hasCustomUrl ? isCustomVideoAsset(customUrl) : false;
  const targetDurationMs = config?.duracionMs || DEFAULT_SPLASH_DURATION_MS;

  const [useGifFallback, setUseGifFallback] = useState(hasCustomUrl && !customIsVideo);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const exitingRef = useRef(false);
  const hasStartedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    clearAllTimers();
    setIsFadingOut(true);
    const fadeTimer = window.setTimeout(() => {
      onDone();
    }, SPLASH_FADE_OUT_MS);
    timersRef.current.push(fadeTimer);
  }, [clearAllTimers, onDone]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearAllTimers();
    };
  }, [clearAllTimers, triggerExit]);

  // Guard against stalled video load or autoplay rejection
  useEffect(() => {
    if (useGifFallback) return;

    const el = videoRef.current;
    if (el) {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (!exitingRef.current) {
            if (hasCustomUrl) {
              triggerExit();
            } else {
              setUseGifFallback(true);
            }
          }
        });
      }
    }

    const loadStallTimer = window.setTimeout(() => {
      if (!hasStartedRef.current && !exitingRef.current) {
        if (hasCustomUrl) {
          triggerExit();
        } else {
          setUseGifFallback(true);
        }
      }
    }, 3000);

    const maxGuardTimer = window.setTimeout(() => {
      triggerExit();
    }, targetDurationMs + 3500);

    timersRef.current.push(loadStallTimer, maxGuardTimer);
  }, [hasCustomUrl, targetDurationMs, triggerExit, useGifFallback]);

  // If rendering GIF (either fallback or custom GIF URL), play once for original duration then exit
  useEffect(() => {
    if (!useGifFallback) return;
    const gifTimer = window.setTimeout(() => {
      triggerExit();
    }, targetDurationMs);
    timersRef.current.push(gifTimer);
  }, [targetDurationMs, triggerExit, useGifFallback]);

  const gifSrc = hasCustomUrl && !customIsVideo ? customUrl : DEFAULT_SPLASH_GIF_PATH;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Presentación Tennis Club Panamá"
      data-splash-screen="true"
      data-splash-preview={isPreview ? 'true' : 'false'}
      data-splash-fading={isFadingOut ? 'true' : 'false'}
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#040B16] select-none transition-opacity duration-[400ms] ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative w-full h-full flex items-center justify-center bg-[#040B16]">
        {!useGifFallback ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            preload="auto"
            poster={hasCustomUrl ? undefined : DEFAULT_SPLASH_POSTER_PATH}
            onPlaying={() => {
              hasStartedRef.current = true;
            }}
            onEnded={triggerExit}
            onError={() => {
              if (hasCustomUrl) {
                triggerExit();
              } else {
                setUseGifFallback(true);
              }
            }}
            data-splash-media="video"
            aria-label="Animación de bienvenida Tennis Club Panamá"
            className="w-full h-full max-w-full max-h-dvh object-contain pointer-events-none"
          >
            {hasCustomUrl ? (
              <source src={customUrl} />
            ) : (
              <>
                <source src={DEFAULT_SPLASH_WEBM_PATH} type="video/webm" />
                <source src={DEFAULT_SPLASH_MP4_PATH} type="video/mp4" />
              </>
            )}
          </video>
        ) : (
          <img
            src={gifSrc}
            alt="Animación de bienvenida Tennis Club Panamá"
            decoding="async"
            loading="eager"
            onError={triggerExit}
            data-splash-media="gif"
            className="w-full h-full max-w-full max-h-dvh object-contain pointer-events-none"
          />
        )}
      </div>

      <button
        type="button"
        onClick={triggerExit}
        data-splash-skip="true"
        aria-label={isPreview ? 'Cerrar vista previa' : 'Omitir presentación'}
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 sm:bottom-6 sm:right-6 z-20 inline-flex items-center gap-1 rounded-full bg-[#0B172B]/70 hover:bg-[#132442]/90 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/80 hover:text-white backdrop-blur-xs transition cursor-pointer"
      >
        <span>{isPreview ? 'Cerrar vista previa' : 'Omitir'}</span>
        <ChevronRight className="w-3.5 h-3.5 opacity-80" />
      </button>
    </div>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 rounded-xl bg-[#ACD638] px-3 py-2 text-xs font-bold text-[#1A2640] hover:brightness-95 transition whitespace-nowrap shrink-0'
            : 'relative overflow-hidden w-full flex items-center justify-between gap-3 rounded-2xl bg-[#273758] px-4 py-3 text-left text-white shadow-sm hover:bg-[#1E2B45] transition'
        }
      >
        {!compact && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0"
          >
            <img
              src="/assets/photos/fondos/fondo_03.webp"
              alt=""
              aria-hidden="true"
              decoding="async"
              className="w-full h-full object-cover object-right opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#273758] via-[#273758]/85 to-[#273758]/45" />
          </div>
        )}
        <span className="relative z-10 flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#ACD638]/20 text-[#ACD638] flex items-center justify-center shrink-0">
            {isIOS ? <Smartphone className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          </span>
          <span>
            <span className="block text-sm font-bold leading-tight">
              {compact ? 'Instalar app' : 'Instalar Tenis Club Panamá'}
            </span>
            {!compact && (
              <span className="block text-[11px] text-white/80">
                Acceso directo en pantalla de inicio (PWA)
              </span>
            )}
          </span>
        </span>
        {!compact && (
          <span className="relative z-10 rounded-lg bg-[#ACD638] px-2.5 py-1 text-xs font-bold text-[#1A2640]">
            Instalar
          </span>
        )}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-2xl text-[#1E2B45]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Instalar como App (PWA)</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía de instalación"
                className="p-2 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              {isIOS ? (
                <>
                  <p>1. Toca el botón <strong>Compartir</strong> en la barra de Safari.</p>
                  <p>2. Desplázate y selecciona <strong>Agregar a inicio</strong>.</p>
                  <p>3. Confirma <strong>Tenis Club</strong> para abrir en pantalla completa.</p>
                </>
              ) : (
                <>
                  <p>1. Abre el menú del navegador (Chrome / Edge / Safari).</p>
                  <p>2. Selecciona <strong>Instalar aplicación</strong> o <strong>Agregar a pantalla de inicio</strong>.</p>
                  <p className="text-xs text-slate-500 pt-1">
                    Requiere dominio HTTPS en producción y soporte standalone activo.
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-xl bg-[#273758] py-2.5 text-sm font-bold text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="bg-amber-500 text-white px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Modo sin conexión — Usando datos locales almacenados</span>
    </div>
  );
};
