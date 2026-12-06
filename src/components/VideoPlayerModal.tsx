import React, { useEffect } from 'react';
import { Film, Play, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildSafeYouTubeEmbedUrl, canShowVideoLocation } from '../data/videoLocations';

export const VideoPlayerModal: React.FC = () => {
  const {
    state,
    currentUser,
    activeVideoLocationId,
    closeVideoModal,
    isModuleEnabled,
  } = useApp();

  useEffect(() => {
    if (!activeVideoLocationId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeVideoModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeVideoLocationId, closeVideoModal]);

  if (!activeVideoLocationId) return null;

  const visibility = canShowVideoLocation(
    state.videoConfig,
    activeVideoLocationId,
    currentUser.rol,
    activeVideoLocationId === 'suscripcion_premium' ||
      activeVideoLocationId === 'bienvenida' ||
      activeVideoLocationId === 'inicio'
      ? undefined
      : (modId) => isModuleEnabled(modId)
  );

  if (!visibility.visible || !visibility.location) {
    return null;
  }

  const { location, videoId, isSimulation } = visibility;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-player-modal-title"
      data-testid="video-player-modal"
      onClick={closeVideoModal}
      className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl bg-[#131F3A] text-white border border-white/15 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Modal Header */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-[#182647] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#B6E22E]/15 border border-[#B6E22E]/40 text-[#B6E22E] flex items-center justify-center shrink-0">
              <Film className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="video-player-modal-title"
                className="text-sm sm:text-base font-extrabold text-white truncate"
              >
                {location.titulo}
              </h2>
              <div className="flex items-center gap-2 text-[10.5px] text-white/70">
                <span>Tennis Club · Video contextual</span>
                {isSimulation && (
                  <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-[9.5px] font-extrabold text-amber-200">
                    Simulación DEMO
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={closeVideoModal}
            aria-label="Cerrar reproductor"
            className="min-h-[40px] min-w-[40px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 16:9 Responsive Player Container */}
        <div className="relative w-full aspect-video bg-[#0B1222]">
          {videoId ? (
            <iframe
              key={videoId}
              src={buildSafeYouTubeEmbedUrl(videoId)}
              title={location.titulo}
              className="w-full h-full border-0"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-5 sm:p-8 text-center relative overflow-hidden bg-gradient-to-br from-[#14223F] via-[#1B2F56] to-[#0E172B]">
              {/* Subtle court line geometry */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 border border-white/10 rounded-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 left-1/2 w-px bg-white/10"
              />

              <span className="relative z-10 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-200 mb-3">
                Vista de simulación DEMO · Sin enlace YouTube asignado
              </span>

              <div className="relative z-10 w-14 h-14 rounded-full bg-[#B6E22E] text-[#16223B] flex items-center justify-center shadow-lg mb-3">
                <Play className="w-6 h-6 fill-[#16223B] ml-0.5" />
              </div>

              <p className="relative z-10 text-sm sm:text-base font-extrabold text-white max-w-md">
                {location.titulo}
              </p>
              <p className="relative z-10 mt-1.5 text-xs text-white/80 max-w-md leading-relaxed">
                {location.descripcionDemo}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#15213C] border-t border-white/10 flex items-center justify-between gap-3 text-[11px] text-white/70">
          <span className="truncate">
            {videoId
              ? 'Reproducción oficial vía YouTube · Sin reproducción automática'
              : 'Espacio listo para vincular enlace oficial de YouTube en formato 16:9.'}
          </span>
          <button
            type="button"
            onClick={closeVideoModal}
            className="shrink-0 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white cursor-pointer transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
