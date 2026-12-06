import React, { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { canShowVideoLocation } from '../data/videoLocations';
import type { VideoLocationId } from '../types/tennis';

export type VideoButtonVariant = 'dark-header' | 'light-card' | 'subtle-link' | 'soft-dark';

interface VideoAccessButtonProps {
  locationId: VideoLocationId;
  variant?: VideoButtonVariant;
  labelOverride?: string;
  bypassOrgModuleCheck?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<VideoButtonVariant, string> = {
  'dark-header':
    'group relative inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 hover:border-[#B6E22E]/70 px-2.5 py-1 text-[11px] font-bold text-white/95 backdrop-blur-xs transition-[background-color,border-color,transform] duration-200 ease-out active:scale-[0.96] cursor-pointer',
  'light-card':
    'group relative inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F9] hover:bg-[#ECF1F6] border border-slate-200 hover:border-[#5E8210]/45 px-2.5 py-1 text-[11px] font-bold text-[#273758] transition-[background-color,border-color,transform] duration-200 ease-out active:scale-[0.96] cursor-pointer',
  'subtle-link':
    'group relative inline-flex items-center gap-1.5 rounded-full bg-transparent hover:bg-slate-100/80 border border-transparent hover:border-[#5E8210]/30 px-2 py-1 text-[11px] font-bold text-[#273758] transition-[background-color,border-color,transform] duration-200 ease-out active:scale-[0.96] cursor-pointer',
  'soft-dark':
    'group relative inline-flex items-center gap-1.5 rounded-full bg-[#B6E22E]/15 hover:bg-[#B6E22E]/24 border border-[#B6E22E]/40 hover:border-[#B6E22E]/80 px-2.5 py-1 text-[11px] font-bold text-[#D9F97A] transition-[background-color,border-color,transform] duration-200 ease-out active:scale-[0.96] cursor-pointer',
};

const ICON_BADGE_CLASSES: Record<VideoButtonVariant, string> = {
  'dark-header':
    'bg-[#B6E22E]/22 border border-[#B6E22E]/65 text-[#B6E22E] group-hover:brightness-115 group-hover:bg-[#B6E22E]/32',
  'light-card':
    'bg-[#ACD638]/28 border border-[#5E8210]/45 text-[#4E7006] group-hover:brightness-110 group-hover:bg-[#ACD638]/40',
  'subtle-link':
    'bg-[#ACD638]/25 border border-[#5E8210]/40 text-[#4E7006] group-hover:brightness-110 group-hover:bg-[#ACD638]/38',
  'soft-dark':
    'bg-[#B6E22E]/25 border border-[#B6E22E]/70 text-[#B6E22E] group-hover:brightness-115 group-hover:bg-[#B6E22E]/35',
};

const WAVE_BORDER_CLASSES: Record<VideoButtonVariant, string> = {
  'dark-header': 'border-[1.5px] border-[#B6E22E]/90 shadow-[0_0_8px_rgba(182,226,46,0.45)]',
  'light-card': 'border-[1.5px] border-[#6E9214]/80 shadow-[0_0_6px_rgba(101,163,13,0.28)]',
  'subtle-link': 'border-[1.5px] border-[#6E9214]/80 shadow-[0_0_6px_rgba(101,163,13,0.28)]',
  'soft-dark': 'border-[1.5px] border-[#B6E22E]/90 shadow-[0_0_8px_rgba(182,226,46,0.45)]',
};

const SHIMMER_VARIANT_CLASSES: Record<VideoButtonVariant, string> = {
  'dark-header': 'video-btn-shimmer-dark',
  'soft-dark': 'video-btn-shimmer-dark',
  'light-card': 'video-btn-shimmer-light',
  'subtle-link': 'video-btn-shimmer-light',
};

/**
 * Deterministic staggered start delays across the 6s cycle (0-1s pulse, 3-4s shimmer)
 * so multiple video buttons visible on the same screen never pulse or shimmer simultaneously.
 */
const LOCATION_PULSE_DELAYS: Record<VideoLocationId, string> = {
  inicio: '0.4s',
  bienvenida: '0.45s',
  suscripcion_premium: '0.55s',
  canchas: '0.5s',
  clases: '0.6s',
  mi_club: '0.4s',
  estadisticas_deportivas: '1.9s',
  marcador: '1.8s',
  tennis_coach: '1.75s',
  actualidad_pro: '2.4s',
  academia_digital: '0.6s',
  ranking: '0.5s',
  torneos: '2.05s',
  pro_shop: '0.5s',
  marketplace: '2.0s',
  afiliacion_instructores: '0.5s',
  afiliacion_instalaciones: '0.55s',
  centro_ayuda: '2.0s',
};

export const VideoAccessButton: React.FC<VideoAccessButtonProps> = ({
  locationId,
  variant = 'light-card',
  labelOverride,
  bypassOrgModuleCheck = false,
  className = '',
}) => {
  const {
    state,
    currentUser,
    activeVideoLocationId,
    isModuleEnabled,
    openVideoLocation,
  } = useApp();

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [isInViewport, setIsInViewport] = useState(true);
  const [isDocumentVisible, setIsDocumentVisible] = useState(
    () => (typeof document === 'undefined' ? true : document.visibilityState !== 'hidden')
  );

  const visibility = canShowVideoLocation(
    state.videoConfig,
    locationId,
    currentUser.rol,
    bypassOrgModuleCheck ? undefined : (modId) => isModuleEnabled(modId)
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => {
      setIsDocumentVisible(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    const el = buttonRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visibility.visible]);

  if (!visibility.visible || !visibility.location) {
    return null;
  }

  const label = labelOverride || visibility.location.textoAcceso;
  const isModalOpen = Boolean(activeVideoLocationId);
  const shouldAnimate = !isModalOpen && isInViewport && isDocumentVisible;
  const pulseDelay = LOCATION_PULSE_DELAYS[locationId] || '0.5s';

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openVideoLocation(locationId);
      }}
      style={{ '--video-anim-delay': pulseDelay } as React.CSSProperties}
      data-video-location={locationId}
      data-pulse-active={shouldAnimate ? 'true' : 'false'}
      data-pulse-delay={pulseDelay}
      aria-label={`Ver video: ${visibility.location.titulo}`}
      className={`${VARIANT_CLASSES[variant]} ${!shouldAnimate ? 'soft-play-pulse-paused' : ''} ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        data-video-shimmer="true"
        className={`video-btn-shimmer-layer pointer-events-none absolute inset-0 rounded-full overflow-hidden z-[2] ${
          SHIMMER_VARIANT_CLASSES[variant]
        } ${shouldAnimate ? 'video-btn-shimmer-active' : ''}`}
      />
      <span
        aria-hidden="true"
        className="relative z-[1] inline-flex items-center justify-center w-4 h-4 rounded-full shrink-0"
      >
        <span
          className={`pointer-events-none absolute inset-0 rounded-full ${WAVE_BORDER_CLASSES[variant]} ${
            shouldAnimate ? 'soft-play-pulse-wave' : 'opacity-0'
          }`}
        />
        <span
          className={`relative inline-flex items-center justify-center w-4 h-4 rounded-full transition-[filter,background-color] duration-200 ${
            ICON_BADGE_CLASSES[variant]
          } ${shouldAnimate ? 'soft-play-pulse-icon' : ''}`}
        >
          <Play className="w-2.5 h-2.5 fill-current translate-x-[0.5px]" />
        </span>
      </span>
      <span className="relative z-[1] truncate">{label}</span>
    </button>
  );
};
