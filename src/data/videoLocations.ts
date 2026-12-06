import type {
  AppModuleId,
  Role,
  VideoLocationConfig,
  VideoLocationId,
  VideoSystemConfig,
} from '../types/tennis';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts and validates an 11-character YouTube video ID strictly from
 * official YouTube watch, short, shorts, or embed URLs.
 * Returns null for empty, malformed, or untrusted URLs.
 */
export function extractYouTubeVideoId(rawUrl: string | undefined | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  let candidate: string | null = null;
  if (host === 'youtu.be') {
    candidate = parsed.pathname.replace(/^\/+/, '').split('/')[0] || null;
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v');
  } else if (
    parsed.pathname.startsWith('/embed/') ||
    parsed.pathname.startsWith('/shorts/') ||
    parsed.pathname.startsWith('/live/')
  ) {
    candidate = parsed.pathname.split('/')[2] || null;
  }

  if (!candidate || !YOUTUBE_ID_REGEX.test(candidate)) return null;
  return candidate;
}

export function isValidYouTubeUrl(url: string | undefined | null): boolean {
  return extractYouTubeVideoId(url) !== null;
}

export const DEMO_VIDEO_DEFAULT_URL = 'https://youtu.be/ey2gi47e5Wg';

/**
 * Builds a privacy-enhanced YouTube embed URL with autoplay and inline playback
 * (mounted only after explicit user interaction inside VideoPlayerModal).
 */
export function buildSafeYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`;
}

export const VIDEO_LOCATIONS_SEED: VideoLocationConfig[] = [
  {
    id: 'inicio',
    titulo: 'Conoce Tennis Club',
    textoAcceso: 'Conoce Tennis Club',
    modulo: 'general',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Presentación breve de Tennis Club Full: reservas rápidas en sedes públicas y privadas, partidos abiertos y comunidad en Panamá.',
  },
  {
    id: 'bienvenida',
    titulo: 'Bienvenido a Tennis Club',
    textoAcceso: 'Conoce Tennis Club',
    modulo: 'general',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Recorrido institucional de bienvenida antes de iniciar sesión: cómo reservar cancha, conectarte con rivales e impulsar tu juego.',
  },
  {
    id: 'suscripcion_premium',
    titulo: 'Descubre los beneficios Premium',
    textoAcceso: 'Descubre los beneficios',
    modulo: 'suscripcion',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Video comercial sobre Mi Club, Academia Digital, Ranking Elo, Tennis Coach, Marcador en cancha y Marketplace incluidos por B/. 4,99/mes.',
  },
  {
    id: 'canchas',
    titulo: 'Cómo explorar y reservar canchas',
    textoAcceso: 'Cómo funciona',
    modulo: 'reservas',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Tutorial práctico: filtra clubes por provincia, superficie o iluminación, elige horario y confirma tu reserva en pocos pasos.',
  },
  {
    id: 'clases',
    titulo: 'Clases e instructores certificados',
    textoAcceso: 'Ver tutorial',
    modulo: 'clases',
    appModuleId: 'clases',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Cómo elegir instructor certificado, reservar sesión individual o grupal y gestionar tus bonos de entrenamiento.',
  },
  {
    id: 'mi_club',
    titulo: 'Tu espacio deportivo en Mi Club',
    textoAcceso: 'Cómo funciona',
    modulo: 'mi_club',
    appModuleId: 'mi_club',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Vista general de Mi Club: resumen de partidos, historial deportivo, metas personales, equipamiento y agenda unificada.',
  },
  {
    id: 'academia_digital',
    titulo: 'Academia Digital de Tenis',
    textoAcceso: 'Ver tutorial',
    modulo: 'academia',
    appModuleId: 'academia',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Cómo aprovechar los cursos por nivel, lecciones ilustradas, ejercicios de saque y control de progreso técnico.',
  },
  {
    id: 'ranking',
    titulo: 'Cómo funciona el Ranking Elo',
    textoAcceso: 'Cómo funciona',
    modulo: 'partidos_ranking',
    appModuleId: 'partidos_ranking',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Explicación clara del sistema Elo por categoría (Junior, Amateur y Pro), reporte de resultados y retos competitivos.',
  },
  {
    id: 'tennis_coach',
    titulo: 'Tennis Coach · Recomendaciones',
    textoAcceso: 'Cómo funciona',
    modulo: 'tennis_coach',
    appModuleId: 'tennis_coach',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Cómo analiza Tennis Coach tus partidos confirmados, rachas, compatibilidad y rutinas para sugerirte mejoras reales.',
  },
  {
    id: 'marcador',
    titulo: 'Marcador de partido en cancha',
    textoAcceso: 'Ver tutorial',
    modulo: 'marcador_personal',
    appModuleId: 'marcador_personal',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Aprende a llevar el conteo punto a punto con deuce, tie-break, tarjeta compartible y guardado directo al historial.',
  },
  {
    id: 'estadisticas_deportivas',
    titulo: 'Estadísticas y rendimiento deportivo',
    textoAcceso: 'Ver tutorial',
    modulo: 'analitica',
    appModuleId: 'analitica',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Guía rápida para interpretar tu efectividad, horas jugadas, mejores rachas y filtros por superficie o período.',
  },
  {
    id: 'marketplace',
    titulo: 'Marketplace entre socios del club',
    textoAcceso: 'Cómo funciona',
    modulo: 'marketplace',
    appModuleId: 'marketplace',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Cómo publicar raquetas, calzado o accesorios en buen estado y coordinar intercambio o compra segura dentro del club.',
  },
  {
    id: 'torneos',
    titulo: 'Torneos, cuadros y llaves',
    textoAcceso: 'Cómo funciona',
    modulo: 'torneos',
    appModuleId: 'torneos',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Cómo inscribirte en torneos abiertos, consultar rondas eliminatorias y registrar marcadores oficiales del cuadro.',
  },
  {
    id: 'actualidad_pro',
    titulo: 'Actualidad Pro y circuito de tenis',
    textoAcceso: 'Cómo funciona',
    modulo: 'actualidad',
    appModuleId: 'actualidad',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Descubre las noticias nacionales, calendario referencial del circuito, guías reglamentarias y seguimiento de jugadores.',
  },
  {
    id: 'pro_shop',
    titulo: 'Pro Shop y directorio aliado',
    textoAcceso: 'Conoce los beneficios',
    modulo: 'servicios_club',
    appModuleId: 'servicios_club',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Cómo acceder a tiendas especializadas asociadas, convenios exclusivos de socios y servicios de encordado en Panamá.',
  },
  {
    id: 'afiliacion_instructores',
    titulo: 'Afiliación profesional de instructores',
    textoAcceso: 'Cómo funciona',
    modulo: 'afiliacion',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Proceso paso a paso para entrenadores: postulación, validación de certificaciones, agenda en sedes y 0% comisión por clase.',
  },
  {
    id: 'afiliacion_instalaciones',
    titulo: 'Afiliación de clubes e instalaciones',
    textoAcceso: 'Cómo funciona',
    modulo: 'afiliacion',
    youtubeUrl: '',
    perfilesAutorizados: ['admin', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Presentación para administradores de sede: digitalización de canchas, tarifas por franja, check-in QR y planes Essential / Plus.',
  },
  {
    id: 'centro_ayuda',
    titulo: 'Centro de ayuda Tennis Club',
    textoAcceso: 'Video de ayuda',
    modulo: 'ayuda',
    youtubeUrl: '',
    perfilesAutorizados: ['jugador', 'admin', 'instructor', 'superadmin'],
    activo: true,
    descripcionDemo:
      'Guía central de soporte: reservas, pagos directos con comprobante, suscripción Premium, privacidad y contacto de ayuda.',
  },
];

export function createDefaultVideoConfig(): VideoSystemConfig {
  return {
    habilitadoGlobal: true,
    modoSimulacionDemo: true,
    demoDefaultUrl: DEMO_VIDEO_DEFAULT_URL,
    ubicaciones: VIDEO_LOCATIONS_SEED.map((loc) => ({
      ...loc,
      perfilesAutorizados: [...loc.perfilesAutorizados],
    })),
  };
}

export interface VideoVisibilityResult {
  visible: boolean;
  location: VideoLocationConfig | null;
  videoId: string | null;
  isSimulation: boolean;
  isUsingDemoDefault: boolean;
}

/**
 * Evaluates whether a contextual video button should render for the active
 * user role, organization module settings, and global/location visibility rules.
 *
 * - Individual location YouTube URL always takes priority over DEMO_VIDEO_DEFAULT_URL.
 * - DEMO mode (modoSimulacionDemo = true): active locations without an individual URL
 *   automatically fall back to the centralized DEMO_VIDEO_DEFAULT_URL.
 * - Normal mode (modoSimulacionDemo = false): locations without an individual YouTube URL
 *   remain hidden until configured by Super Admin.
 * - Watching a video NEVER unlocks Premium or alters subscriptions.
 */
export function canShowVideoLocation(
  config: VideoSystemConfig | undefined,
  locationId: VideoLocationId,
  role: Role,
  isOrgModuleEnabled?: (moduleId: AppModuleId) => boolean
): VideoVisibilityResult {
  if (!config || !config.habilitadoGlobal) {
    return {
      visible: false,
      location: null,
      videoId: null,
      isSimulation: false,
      isUsingDemoDefault: false,
    };
  }

  const location = config.ubicaciones.find((u) => u.id === locationId) || null;
  if (!location || !location.activo) {
    return {
      visible: false,
      location: null,
      videoId: null,
      isSimulation: false,
      isUsingDemoDefault: false,
    };
  }

  if (!location.perfilesAutorizados.includes(role)) {
    return {
      visible: false,
      location,
      videoId: null,
      isSimulation: false,
      isUsingDemoDefault: false,
    };
  }

  if (location.appModuleId && isOrgModuleEnabled && !isOrgModuleEnabled(location.appModuleId)) {
    return {
      visible: false,
      location,
      videoId: null,
      isSimulation: false,
      isUsingDemoDefault: false,
    };
  }

  const individualVideoId = extractYouTubeVideoId(location.youtubeUrl);
  if (individualVideoId) {
    return {
      visible: true,
      location,
      videoId: individualVideoId,
      isSimulation: false,
      isUsingDemoDefault: false,
    };
  }

  if (config.modoSimulacionDemo) {
    const fallbackUrl =
      typeof config.demoDefaultUrl === 'string' ? config.demoDefaultUrl : DEMO_VIDEO_DEFAULT_URL;
    const demoVideoId = extractYouTubeVideoId(fallbackUrl);
    return {
      visible: true,
      location,
      videoId: demoVideoId,
      isSimulation: true,
      isUsingDemoDefault: Boolean(demoVideoId),
    };
  }

  return {
    visible: false,
    location,
    videoId: null,
    isSimulation: false,
    isUsingDemoDefault: false,
  };
}
