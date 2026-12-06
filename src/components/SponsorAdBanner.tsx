import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type {
  CampanaPatrocinio,
  SponsorArtDirection,
  SponsorImageKey,
  Usuario,
} from '../types/tennis';

import imgAcePoint from '../assets/images/ad_ace_point_1796531896172.jpg';
import imgTennisPerformance from '../assets/images/ad_tennis_performance_1796531896443.jpg';
import imgCourtStyle from '../assets/images/ad_court_style_1796531897458.jpg';
import imgSportRecovery from '../assets/images/ad_sport_recovery_1796531899277.jpg';
import imgMatchPoint from '../assets/images/ad_match_point_1796531898818.jpg';
import imgTennisTravel from '../assets/images/ad_tennis_travel_1796531898328.jpg';

const SPONSOR_IMAGES: Record<SponsorImageKey, string> = {
  ace_point: imgAcePoint,
  tennis_performance: imgTennisPerformance,
  court_style: imgCourtStyle,
  sport_recovery: imgSportRecovery,
  match_point: imgMatchPoint,
  tennis_travel: imgTennisTravel,
};

interface ArtDirectionTheme {
  surfaceBg: string;
  borderClass: string;
  blendGradient: string;
  hoverGlow: string;
  courtLineColor: string;
  courtLineOpacity: number;
  sponsorColor: string;
  accentBarColor: string;
  headlineColor: string;
  headlineFont: string;
  headlineSizeClass: string;
  descColor: string;
  ctaClass: string;
  closeIconWrapClass: string;
  photoPositionClass: string;
  isLight: boolean;
}

const ART_DIRECTION_THEMES: Record<SponsorArtDirection, ArtDirectionTheme> = {
  SPORT_PERFORMANCE: {
    surfaceBg: 'linear-gradient(125deg, #091326 0%, #10203D 55%, #162B50 100%)',
    borderClass: 'border-[#253B63]',
    blendGradient:
      'linear-gradient(96deg, #091326 0%, #0C1830 42%, rgba(12,24,48,0.82) 62%, rgba(12,24,48,0.28) 100%)',
    hoverGlow:
      'radial-gradient(circle at 78% 50%, rgba(182, 226, 46, 0.18), transparent 62%)',
    courtLineColor: '#B6E22E',
    courtLineOpacity: 0.14,
    sponsorColor: 'text-[#B6E22E]',
    accentBarColor: 'bg-[#B6E22E]',
    headlineColor: 'text-white',
    headlineFont: "'Barlow Condensed', 'Inter', sans-serif",
    headlineSizeClass: 'text-[20px] sm:text-[22px] font-bold tracking-[-0.005em] leading-[1.02]',
    descColor: 'text-slate-200/90',
    ctaClass:
      'bg-[#B6E22E] text-[#0D1A30] group-hover:bg-[#C6F042] shadow-sm font-bold',
    closeIconWrapClass:
      'bg-[#091326]/65 text-white/85 group-hover/close:bg-[#091326]/90 group-hover/close:text-white border border-white/15',
    photoPositionClass: 'object-[74%_40%]',
    isLight: false,
  },
  SPORT_TECHNOLOGY: {
    surfaceBg: 'linear-gradient(125deg, #07162B 0%, #0B2342 58%, #0E345A 100%)',
    borderClass: 'border-cyan-400/25',
    blendGradient:
      'linear-gradient(96deg, #07162B 0%, #091E3A 44%, rgba(9,30,58,0.80) 64%, rgba(14,52,90,0.24) 100%)',
    hoverGlow:
      'radial-gradient(circle at 76% 45%, rgba(45, 212, 191, 0.20), transparent 60%)',
    courtLineColor: '#5EEAD4',
    courtLineOpacity: 0.15,
    sponsorColor: 'text-[#5EEAD4]',
    accentBarColor: 'bg-[#2DD4BF]',
    headlineColor: 'text-white',
    headlineFont: "'Barlow Condensed', 'Inter', sans-serif",
    headlineSizeClass: 'text-[19.5px] sm:text-[21px] font-bold tracking-[0.005em] leading-[1.03]',
    descColor: 'text-cyan-100/85',
    ctaClass:
      'bg-[#134E6F]/85 border border-cyan-300/45 text-cyan-50 group-hover:bg-[#1A658E] font-semibold',
    closeIconWrapClass:
      'bg-[#07162B]/65 text-cyan-100/85 group-hover/close:bg-[#07162B]/90 group-hover/close:text-white border border-cyan-300/20',
    photoPositionClass: 'object-[76%_28%]',
    isLight: false,
  },
  COURT_LIFESTYLE: {
    surfaceBg: 'linear-gradient(125deg, #EFE5D6 0%, #E7D9C4 60%, #DFCEB5 100%)',
    borderClass: 'border-[#D3BFA4]',
    blendGradient:
      'linear-gradient(96deg, #EFE5D6 0%, #ECE0CE 43%, rgba(236,224,206,0.84) 64%, rgba(236,224,206,0.18) 100%)',
    hoverGlow:
      'radial-gradient(circle at 75% 50%, rgba(194, 134, 72, 0.16), transparent 60%)',
    courtLineColor: '#7C5832',
    courtLineOpacity: 0.12,
    sponsorColor: 'text-[#734F2B]',
    accentBarColor: 'bg-[#8F653A]',
    headlineColor: 'text-[#211810]',
    headlineFont: "'Cormorant Garamond', Georgia, serif",
    headlineSizeClass: 'text-[18.5px] sm:text-[20px] font-bold tracking-[-0.015em] leading-[1.02]',
    descColor: 'text-[#4E3E2E]',
    ctaClass:
      'bg-[#231A11] text-[#F9F4EC] group-hover:bg-[#38291B] font-semibold',
    closeIconWrapClass:
      'bg-[#F9F4EC]/80 text-[#3B2E21] group-hover/close:bg-white group-hover/close:text-[#1D150E] border border-[#C8B296]',
    photoPositionClass: 'object-[68%_56%]',
    isLight: true,
  },
  MINIMAL_LUXURY: {
    surfaceBg: 'linear-gradient(125deg, #F3F5F0 0%, #E9EFE5 62%, #DFE8DA 100%)',
    borderClass: 'border-[#CED9C9]',
    blendGradient:
      'linear-gradient(96deg, #F3F5F0 0%, #EDF2EA 44%, rgba(237,242,234,0.85) 65%, rgba(237,242,234,0.18) 100%)',
    hoverGlow:
      'radial-gradient(circle at 78% 50%, rgba(96, 132, 92, 0.14), transparent 62%)',
    courtLineColor: '#375236',
    courtLineOpacity: 0.11,
    sponsorColor: 'text-[#395738]',
    accentBarColor: 'bg-[#4E724D]',
    headlineColor: 'text-[#182419]',
    headlineFont: "'Cormorant Garamond', Georgia, serif",
    headlineSizeClass: 'text-[18.5px] sm:text-[20px] font-semibold italic tracking-[-0.01em] leading-[1.03]',
    descColor: 'text-[#3E4F3E]',
    ctaClass:
      'bg-white/85 border border-[#2A3F2B]/30 text-[#182419] group-hover:bg-[#1D2D1E] group-hover:text-white font-semibold',
    closeIconWrapClass:
      'bg-white/80 text-[#293B2A] group-hover/close:bg-white group-hover/close:text-[#142015] border border-[#C5D2BF]',
    photoPositionClass: 'object-[76%_52%]',
    isLight: true,
  },
  COMPETITION_NIGHT: {
    surfaceBg: 'linear-gradient(125deg, #090D20 0%, #131336 56%, #201747 100%)',
    borderClass: 'border-violet-400/25',
    blendGradient:
      'linear-gradient(96deg, #090D20 0%, #10112E 42%, rgba(16,17,46,0.82) 63%, rgba(32,23,71,0.24) 100%)',
    hoverGlow:
      'radial-gradient(circle at 76% 48%, rgba(167, 139, 250, 0.20), transparent 62%)',
    courtLineColor: '#C4B5FD',
    courtLineOpacity: 0.14,
    sponsorColor: 'text-[#C4B5FD]',
    accentBarColor: 'bg-[#A78BFA]',
    headlineColor: 'text-white',
    headlineFont: "'Barlow Condensed', 'Inter', sans-serif",
    headlineSizeClass: 'text-[20px] sm:text-[22px] font-bold tracking-[-0.005em] leading-[1.02]',
    descColor: 'text-slate-200/90',
    ctaClass:
      'bg-violet-400/20 border border-violet-300/45 text-white group-hover:bg-violet-400/35 font-semibold',
    closeIconWrapClass:
      'bg-[#090D20]/65 text-violet-100/85 group-hover/close:bg-[#090D20]/90 group-hover/close:text-white border border-violet-300/20',
    photoPositionClass: 'object-[72%_58%]',
    isLight: false,
  },
  PREMIUM_GOLD: {
    surfaceBg: 'linear-gradient(125deg, #100E0C 0%, #1B1610 58%, #261E14 100%)',
    borderClass: 'border-[#C8A45D]/35',
    blendGradient:
      'linear-gradient(96deg, #100E0C 0%, #16120E 44%, rgba(22,18,14,0.84) 65%, rgba(38,30,20,0.22) 100%)',
    hoverGlow:
      'radial-gradient(circle at 76% 50%, rgba(216, 180, 101, 0.20), transparent 60%)',
    courtLineColor: '#E4C378',
    courtLineOpacity: 0.15,
    sponsorColor: 'text-[#E4C378]',
    accentBarColor: 'bg-[#D8B465]',
    headlineColor: 'text-[#FAF4E8]',
    headlineFont: "'Cormorant Garamond', Georgia, serif",
    headlineSizeClass: 'text-[18px] sm:text-[19.5px] font-bold tracking-[-0.01em] leading-[1.02]',
    descColor: 'text-[#DDD2BE]',
    ctaClass:
      'bg-[#D8B465] text-[#17120A] group-hover:bg-[#E7C679] shadow-sm font-bold',
    closeIconWrapClass:
      'bg-[#100E0C]/70 text-[#EFE5D1] group-hover/close:bg-[#100E0C]/95 group-hover/close:text-white border border-[#C8A45D]/30',
    photoPositionClass: 'object-[78%_40%]',
    isLight: false,
  },
};

// In-memory rotation counter (never persists dismissal or hides ads across visits/reloads)
const IN_MEMORY_ROTATION: Record<string, number> = {};

export function filterValidSponsorCampaigns(
  campaigns: CampanaPatrocinio[],
  user: Pick<Usuario, 'esMenor'>,
  preferredUbicacion?: CampanaPatrocinio['ubicacion']
): CampanaPatrocinio[] {
  const now = Date.now();
  const eligible = campaigns.filter((c) => {
    if (!c.activa) return false;
    if (user.esMenor && c.excluyeMenores) return false;
    if (c.fechaFin) {
      const endMs = new Date(c.fechaFin).getTime();
      if (!Number.isNaN(endMs) && endMs < now) return false;
    }
    return true;
  });

  if (!preferredUbicacion) return eligible;
  const preferred = eligible.filter((c) => c.ubicacion === preferredUbicacion);
  return preferred.length > 0 ? preferred : eligible;
}

export interface SponsorAdBannerProps {
  /** Single campaign or eligible campaign pool for clean rotation */
  campaigns: CampanaPatrocinio[];
  /** Stable slot identifier used for advertiser rotation */
  slotId: string;
  /** Navigation / visit token so returning to a screen always restores visibility */
  visitKey?: string | number;
  /** Optional override to preview a specific art direction style */
  styleOverride?: SponsorArtDirection;
  onSelect: (campaign: CampanaPatrocinio) => void;
  onDismiss?: (campaign: CampanaPatrocinio) => void;
  className?: string;
}

export const SponsorAdBanner: React.FC<SponsorAdBannerProps> = ({
  campaigns,
  slotId,
  visitKey = 'default',
  styleOverride,
  onSelect,
  onDismiss,
  className = '',
}) => {
  // Temporary React state strictly tied to the current visit of the screen
  const [dismissed, setDismissed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  // Pick rotation index for this visit and advance in-memory counter for the next visit
  const rotationIdx = useMemo(() => {
    if (!campaigns.length) return 0;
    const current = IN_MEMORY_ROTATION[slotId] ?? 0;
    IN_MEMORY_ROTATION[slotId] = (current + 1) % campaigns.length;
    return current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotId, visitKey, campaigns.length]);

  // Reset temporary dismissal whenever user navigates to a new screen/section/visit
  useEffect(() => {
    setDismissed(false);
  }, [visitKey, slotId]);

  const activeCampaign = useMemo(() => {
    if (!campaigns.length) return null;
    return campaigns[rotationIdx % campaigns.length] || campaigns[0];
  }, [campaigns, rotationIdx]);

  useEffect(() => {
    setImgFailed(false);
  }, [activeCampaign?.id]);

  if (!activeCampaign || dismissed) return null;

  const artStyle: SponsorArtDirection =
    styleOverride || activeCampaign.estilo || 'SPORT_PERFORMANCE';
  const theme = ART_DIRECTION_THEMES[artStyle];

  const resolvedImage =
    activeCampaign.imagenUrl ||
    (activeCampaign.imagenKey ? SPONSOR_IMAGES[activeCampaign.imagenKey] : undefined);

  const headline = activeCampaign.titular || activeCampaign.titulo;
  const description =
    activeCampaign.descripcion || `Vigencia: ${activeCampaign.vigencia}`;
  const ctaLabel = activeCampaign.ctaTexto || 'Ver más';

  const handleDismiss = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDismissed(true);
    onDismiss?.(activeCampaign);
  };

  return (
    <aside
      aria-label={`Publicidad patrocinada de ${activeCampaign.marca}`}
      data-testid={`sponsor-banner-${slotId}`}
      data-campaign-id={activeCampaign.id}
      data-art-style={artStyle}
      className={`block w-full relative group overflow-hidden rounded-2xl border shadow-[0_6px_22px_-12px_rgba(15,23,42,0.35)] min-h-[98px] sm:h-[98px] ${theme.borderClass} ${className}`}
      style={{ background: theme.surfaceBg }}
    >
      {/* Background photographic layer integrated organically from right */}
      {resolvedImage && !imgFailed && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[68%] sm:w-[64%] overflow-hidden"
        >
          <img
            src={resolvedImage}
            alt=""
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover ${theme.photoPositionClass} motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-[1.04] motion-reduce:transform-none`}
          />
        </div>
      )}

      {/* Organic multi-stop gradient mask blending photography into solid editorial base */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: theme.blendGradient }}
      />

      {/* Subtle hover ambient lighting sweep (respects prefers-reduced-motion) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 motion-safe:transition-opacity motion-safe:duration-300 motion-reduce:transition-none"
        style={{ background: theme.hoverGlow }}
      />

      {/* Subtle architectural tennis court lines motif */}
      <svg
        aria-hidden="true"
        viewBox="0 0 440 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        style={{ opacity: theme.courtLineOpacity }}
      >
        <line
          x1="28"
          y1="0"
          x2="68"
          y2="100"
          stroke={theme.courtLineColor}
          strokeWidth="1"
        />
        <line
          x1="0"
          y1="78"
          x2="265"
          y2="78"
          stroke={theme.courtLineColor}
          strokeWidth="0.9"
        />
        <path
          d="M 218 0 L 254 100 M 192 48 L 288 48"
          stroke={theme.courtLineColor}
          strokeWidth="0.8"
          fill="none"
        />
      </svg>

      {/* Primary interactive surface & CTA */}
      <button
        type="button"
        onClick={() => onSelect(activeCampaign)}
        className="relative z-10 w-full min-h-[98px] sm:h-[98px] px-3 sm:px-3.5 py-2.5 text-left flex items-end justify-between gap-2 sm:gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B6E22E]"
      >
        {/* Left editorial hierarchy: Sponsor ID -> Dominant Headline -> Description */}
        <div className="min-w-0 flex-1 self-center flex flex-col justify-center gap-0.5 sm:max-w-[66%] pr-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`inline-block w-3 h-[1.5px] shrink-0 rounded-full ${theme.accentBarColor}`}
              aria-hidden="true"
            />
            <span
              className={`text-[9.5px] font-bold uppercase tracking-[0.14em] truncate ${theme.sponsorColor}`}
            >
              {activeCampaign.marca} · Patrocinado
            </span>
          </div>

          <h3
            className={`${theme.headlineColor} ${theme.headlineSizeClass} break-words`}
            style={{ fontFamily: theme.headlineFont }}
          >
            {headline}
          </h3>

          <p
            className={`text-[10px] sm:text-[11px] leading-snug line-clamp-1 ${theme.descColor}`}
          >
            {description}
          </p>
        </div>

        {/* Right discreet CTA anchored cleanly below the X close button */}
        <span
          className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10.5px] sm:text-[11px] leading-none tracking-[0.01em] whitespace-nowrap motion-safe:transition-all motion-safe:duration-200 ${theme.ctaClass}`}
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight className="w-3 h-3 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
        </span>
      </button>

      {/* Integrated Close (X) Button with guaranteed 44x44px touch target */}
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Cerrar anuncio"
        title="Cerrar anuncio"
        className="group/close absolute top-0 right-0 z-20 min-w-[44px] min-h-[44px] flex items-start justify-end p-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B6E22E] rounded-tr-2xl"
      >
        <span
          className={`w-6 h-6 rounded-full flex items-center justify-center backdrop-blur-sm motion-safe:transition-colors ${theme.closeIconWrapClass}`}
        >
          <X className="w-3.5 h-3.5 stroke-[2.25]" />
        </span>
      </button>
    </aside>
  );
};
