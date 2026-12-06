import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialState } from '../data/seedData';
import type {
  AdminSubRole,
  AnuncioMarketplace,
  AppModuleId,
  AppState,
  BonoClase,
  ClaseProgramada,
  Convocatoria,
  EditionPlan,
  Equipamiento,
  EsperaCancha,
  EventoPersonal,
  IncidenciaMantenimiento,
  MarcadorPartido,
  Modality,
  ObjetivoDeportivo,
  PartidoResultado,
  PaymentMethod,
  PreferenciaCompatibilidad,
  PublicacionFeed,
  RankingCategory,
  Reserva,
  ReservaEstado,
  PagoEstado,
  Notificacion,
  RetoCompetitivo,
  Role,
  SkillLevel,
  SplashFrequency,
  SurfaceType,
  TarifaRegla,
  Torneo,
  Usuario,
  VideoLocationId,
} from '../types/tennis';
import { createDefaultVideoConfig } from '../data/videoLocations';
import { createDefaultSplashConfig, isCustomVideoAsset } from '../data/splashConfig';
import {
  applyConfirmedMatchResult,
  calculateBookingTotals,
  findMatchingWaitlistEntries,
  formatHour12,
  isInstructorAvailable,
  isModuleEnabledForSede,
  isSlotAvailable,
  joinConvocatoriaLogic,
  MODULE_LABELS,
  validateCourtRates,
  validateModuleToggle,
  votePlanificacionLogic,
} from '../utils/tennisLogic';
import {
  advanceTournamentMatch,
  applyPointToScoreboard,
  computeLoyaltyPoints,
  computeWalletBalance,
  createMarcadorPartido,
  evaluateUserAchievements,
  formatMarcadorSetsString,
  generateTournamentDraw,
  getActiveMembershipForUser,
  getAvailableRentalStock,
  undoLastPointFromScoreboard,
} from '../utils/plusLogic';

const STORAGE_KEY = 'tenis_club_panama_state_v4';
const LEGACY_STORAGE_KEY = 'tenis_club_panama_state_v3';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface CreateBookingInput {
  sedeId: string;
  canchaId: string;
  fecha: string;
  horaInicio: string;
  duracionMin: 60 | 90 | 120;
  modalidad: Modality;
  participantes: string[];
  metodoPago: PaymentMethod;
  pagoReferencia?: string;
  comprobanteArchivo?: string;
  pagoEstado?: PagoEstado;
  simulateFailure?: boolean;
  holdTemporary?: boolean;
  tipoOrigen?: Reserva['tipoOrigen'];
  usuarioIdOverride?: string;
  notas?: string;
}

interface AppContextValue {
  state: AppState;
  currentUser: Usuario;
  activeSede: AppState['sedes'][number];
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  isModuleEnabled: (moduleId: AppModuleId, sedeId?: string) => boolean;
  loginDemo: (emailOrRole: string | Role, authed?: boolean) => void;
  registerDemoPlayer: (nombre: string, email: string, provincia: string, nivel: SkillLevel) => void;
  logout: () => void;
  switchRole: (rol: Role, adminSubRol?: AdminSubRole) => void;
  switchSede: (sedeId: string) => void;
  toggleFavoriteSede: (sedeId: string) => void;
  updateUserPreferences: (patch: Partial<Usuario>) => void;
  resetDemoData: () => void;
  // Base Booking + Hold + Waitlist
  createReservation: (input: CreateBookingInput) => { ok: boolean; reserva?: Reserva; error?: string };
  confirmTemporaryReservation: (reservaId: string, metodoPago: PaymentMethod) => { ok: boolean; error?: string };
  cancelReservation: (reservaId: string, byAdmin?: boolean) => void;
  rescheduleReservation: (reservaId: string, nuevaFecha: string, nuevaHora: string) => { ok: boolean; error?: string };
  validateCheckInCode: (codigo: string) => { ok: boolean; message: string };
  toggleCourtStatus: (canchaId: string) => void;
  updateCourtRates: (
    canchaId: string,
    config: {
      precioHora: number;
      precioNocturno?: number;
      preciosPorDuracion?: Partial<Record<60 | 90 | 120, number>>;
      tarifasPersonalizadas?: TarifaRegla[];
    }
  ) => { ok: boolean; error?: string };
  joinCourtWaitlist: (input: {
    sedeId: string;
    canchaId?: string;
    fecha: string;
    horaDesde: string;
    horaHasta: string;
  }) => { ok: boolean; error?: string };
  cancelWaitlistEntry: (esperaId: string) => void;
  claimWaitlistSlot: (
    esperaId: string,
    canchaId: string,
    horaInicio: string,
    duracionMin: 60 | 90 | 120,
    metodoPago: PaymentMethod
  ) => { ok: boolean; error?: string };
  // Community & Planning
  createConvocatoria: (input: {
    reservaId: string;
    titulo: string;
    nivel: SkillLevel;
    modalidad: Modality;
    cupoTotal: number;
    aportePorJugador: number;
    descripcion: string;
    visibilidad: 'Pública' | 'Privada';
    aprobacionAutomatica: boolean;
  }) => { ok: boolean; convocatoria?: Convocatoria; error?: string };
  joinConvocatoria: (convId: string) => { ok: boolean; message: string };
  approvePendingPlayer: (convId: string, userId: string, approve: boolean) => void;
  leaveConvocatoria: (convId: string) => void;
  sendConvocatoriaMessage: (convId: string, texto: string) => void;
  createPlanificacion: (input: {
    titulo: string;
    modalidad: Modality;
    nivel: SkillLevel;
    tipo: 'Amistoso' | 'Competitivo';
    quorumMinimo: number;
    opciones: { fecha: string; horaInicio: string; horaFin: string; sedeId: string }[];
  }) => void;
  votePlanificacion: (planId: string, opcionId: string) => void;
  sendPlanificacionMessage: (planId: string, texto: string) => void;
  convertPlanificacionToBooking: (
    planId: string,
    opcionId: string,
    canchaId: string,
    metodoPago: PaymentMethod
  ) => { ok: boolean; error?: string };
  // Classes & Instructors
  bookClass: (input: {
    instructorId: string;
    sedeId: string;
    canchaId: string;
    tipo: ClaseProgramada['tipo'];
    fecha: string;
    horaInicio: string;
    duracionMin: 60 | 90;
    metodoPago: PaymentMethod;
    usarBonoId?: string;
  }) => { ok: boolean; error?: string };
  enrollInExistingClass: (claseId: string) => { ok: boolean; message: string };
  toggleClassAttendance: (claseId: string, alumnoId: string) => void;
  createInstructorClass: (input: {
    sedeId: string;
    canchaId: string;
    titulo: string;
    tipo: ClaseProgramada['tipo'];
    fecha: string;
    horaInicio: string;
    duracionMin: 60 | 90;
    precioPorCupo: number;
    cupoMax: number;
  }) => { ok: boolean; error?: string };
  updateInstructorProfile: (
    instructorId: string,
    patch: { precioBase?: number; especialidades?: string[]; horariosDisponibles?: string[] }
  ) => void;
  // Matches & Ranking
  reportMatchResult: (input: {
    sedeId: string;
    modalidad: 'Individual' | 'Dobles';
    tipo: 'Amistoso' | 'Competitivo';
    categoria: RankingCategory;
    rivalId?: string;
    partnerId?: string;
    rivalPartnerId?: string;
    rivalExternalName?: string;
    marcadorSets: string;
    ganadorEquipo: 'A' | 'B';
    superficie?: SurfaceType;
    duracionMin?: number;
    esExternoNoVerificado?: boolean;
    notaPrivada?: string;
    reservaVinculadaId?: string;
  }) => { ok: boolean; error?: string };
  editMatchResult: (
    matchId: string,
    patch: { marcadorSets?: string; superficie?: SurfaceType; duracionMin?: number; notaPrivada?: string }
  ) => void;
  confirmMatchResult: (matchId: string) => void;
  disputeMatchResult: (matchId: string, motivo: string) => void;
  resolveDisputedMatch: (matchId: string, ganadorEquipo: 'A' | 'B') => void;
  // Essential: Agenda, Goals, Equipment
  addPersonalEvent: (input: Omit<EventoPersonal, 'id' | 'usuarioId'>) => { ok: boolean; error?: string };
  deletePersonalEvent: (eventId: string) => void;
  createGoal: (input: { titulo: string; tipo: ObjetivoDeportivo['tipo']; periodo: ObjetivoDeportivo['periodo']; meta: number }) => { ok: boolean; error?: string };
  updateGoal: (
    goalId: string,
    patch: { titulo: string; tipo: ObjetivoDeportivo['tipo']; periodo: ObjetivoDeportivo['periodo']; meta: number }
  ) => { ok: boolean; error?: string };
  toggleGoalStatus: (goalId: string, nextStatus: ObjetivoDeportivo['estado']) => void;
  invitePartner: (
    targetUserId: string,
    modalidad: Modality,
    mensaje?: string
  ) => { ok: boolean; error?: string };
  addEquipment: (input: Omit<Equipamiento, 'id' | 'usuarioId' | 'archivada' | 'mantenimientoHistorial'>) => { ok: boolean; error?: string };
  logEquipmentHours: (equipId: string, extraHours: number) => void;
  addEquipmentMaintenance: (equipId: string, detalle: string, costo?: number) => void;
  archiveEquipment: (equipId: string) => void;
  // Scoreboard E09 / P04
  startScoreboard: (input: {
    sedeId: string;
    modalidad: 'Individual' | 'Dobles';
    equipoANombre: string;
    equipoBNombre: string;
    equipoAId?: string;
    equipoBId?: string;
    mejorDeSets: 1 | 3;
    conTieBreak: boolean;
    superTieBreakUltimoSet: boolean;
  }) => { ok: boolean; marcador?: MarcadorPartido; error?: string };
  scorePoint: (marcadorId: string, equipo: 'A' | 'B') => void;
  undoScorePoint: (marcadorId: string) => void;
  togglePauseScoreboard: (marcadorId: string) => void;
  toggleLiveShareScoreboard: (marcadorId: string) => { ok: boolean; error?: string };
  saveScoreboardAsMatch: (marcadorId: string, tipo: 'Amistoso' | 'Competitivo') => { ok: boolean; error?: string };
  // Plus P01–P03: Compatibility & Challenges
  updateCompatibilityWeights: (weights: Omit<PreferenciaCompatibilidad, 'usuarioId'>) => void;
  sendChallenge: (input: {
    retadoId: string;
    sedeId: string;
    modalidad: 'Individual' | 'Dobles';
    tipo: 'Competitivo' | 'Amistoso';
    reglas: string;
    fechaPropuesta: string;
    horaPropuesta: string;
  }) => { ok: boolean; error?: string };
  respondChallenge: (retoId: string, accept: boolean) => { ok: boolean; error?: string };
  completeChallengeMatch: (retoId: string, marcadorSets: string, ganadorEquipo: 'A' | 'B') => { ok: boolean; error?: string };
  // Plus P07–P11: Tournaments, Leagues, Academy, Coach, Actualidad
  createTournament: (input: {
    sedeId: string;
    nombre: string;
    categoria: RankingCategory;
    modalidad: 'Individual' | 'Dobles';
    formato: Torneo['formato'];
    fechaInicio: string;
    cupoMax: number;
    tarifaDemo: number;
    reglas: string;
  }) => { ok: boolean; error?: string };
  registerInTournament: (torneoId: string) => { ok: boolean; message: string };
  generateDrawForTournament: (torneoId: string) => { ok: boolean; error?: string };
  reportTournamentResult: (
    torneoId: string,
    partidoTorneoId: string,
    ganadorId: string,
    marcadorSets: string
  ) => { ok: boolean; error?: string };
  recordLeagueMatchResult: (
    ligaId: string,
    ganadorId: string,
    perdedorId: string,
    marcador: string
  ) => { ok: boolean; error?: string };
  toggleDrillCompletion: (planId: string, ejercicioId: string) => void;
  assignAcademyDrill: (planId: string, nombre: string, foco: string, duracionMin: number) => void;
  updateAcademyFeedback: (planId: string, retroalimentacion: string) => void;
  toggleCoachRule: (ruleId: string) => void;
  toggleFavoritePro: (name: string) => void;
  // Plus P12: Feed & Social
  createFeedPost: (input: {
    texto: string;
    visibilidad: PublicacionFeed['visibilidad'];
    fotoUrl?: string;
    partidoVinculadoId?: string;
  }) => { ok: boolean; error?: string };
  togglePostReaction: (postId: string) => void;
  addPostComment: (postId: string, texto: string) => void;
  reportFeedPost: (postId: string) => void;
  moderateFeedPost: (postId: string, hide: boolean) => void;
  toggleFollowUser: (targetId: string) => void;
  toggleBlockUser: (targetId: string) => void;
  // Plus P13–P17: Memberships, Wallet, Loyalty, Marketplace, Shop, Club Services, Sponsors
  activateMembership: (planId: string, dependientesNombres?: string[]) => { ok: boolean; error?: string };
  purchaseClassBundle: (paquete: BonoClase['paquete']) => { ok: boolean; error?: string };
  topUpDemoWallet: (monto: number) => { ok: boolean; error?: string };
  redeemPointsBenefit: (beneficioId: string, titulo: string, costoPuntos: number) => { ok: boolean; codigo?: string; error?: string };
  createMarketplaceAd: (input: {
    sedeId: string;
    titulo: string;
    categoria: AnuncioMarketplace['categoria'];
    modalidad: AnuncioMarketplace['modalidad'];
    precio: number;
    estadoArticulo: string;
    descripcion: string;
  }) => { ok: boolean; error?: string };
  toggleMarketplaceFavorite: (anuncioId: string) => void;
  contactMarketplaceSeller: (anuncioId: string, texto: string) => { ok: boolean; error?: string };
  reportMarketplaceAd: (anuncioId: string) => void;
  moderateMarketplaceAd: (anuncioId: string, status: AnuncioMarketplace['estadoPublicacion']) => void;
  placeShopOrder: (sedeId: string, productoId: string, variante: string, cantidad: number) => { ok: boolean; error?: string };
  rentClubResource: (recursoId: string, fecha: string, horaInicio: string, cantidad: number) => { ok: boolean; error?: string };
  returnClubRental: (reservaAlquilerId: string) => void;
  placeCafeteriaOrder: (sedeId: string, itemId: string, cantidad: number) => { ok: boolean; error?: string };
  toggleSponsorCampaign: (campId: string) => void;
  recordCampaignClick: (campId: string) => void;
  recordCampaignDismiss: (campId: string) => void;
  // Admin / SuperAdmin Maintenance, Weather, Notifications & Module Config
  reportMaintenance: (input: {
    sedeId: string;
    canchaId: string;
    titulo: string;
    detalle: string;
    prioridad: IncidenciaMantenimiento['prioridad'];
    bloquearCancha: boolean;
  }) => void;
  resolveMaintenance: (incId: string) => void;
  suspendByRain: (sedeId: string, fecha: string, reason: string) => number;
  sendAdminNotification: (titulo: string, mensaje: string) => void;
  markAllNotificationsRead: () => void;
  toggleOrganizationStatus: (orgId: string) => void;
  setOrganizationEditionPlan: (orgId: string, plan: EditionPlan) => void;
  toggleOrganizationModule: (orgId: string, moduleId: AppModuleId) => void;
  verifyProUser: (userId: string) => void;
  updateServiceFee: (pct: number) => void;
  togglePatrocinio: (id: string) => void;
  reviewReservationPayment: (reservaId: string, decision: 'aprobar' | 'rechazar', motivo?: string) => void;
  subscribePremiumDemo: (paymentMeta?: {
    transactionId?: string;
    paidAt?: string;
    nextRenewal?: string;
    metodoResumen?: string;
  }) => void;
  cancelSubscriptionDemo: () => void;
  resetSubscriptionDemo: () => void;
  submitInstructorApplication: (input: {
    experienciaAnos: number;
    especialidad: string;
    tarifaHora: number;
    certificaciones?: string;
    telefonoContacto?: string;
  }) => void;
  reviewInstructorApplicationDemo: (decision: 'aprobar' | 'rechazar', motivo?: string) => void;
  activateInstructorAddonDemo: (paymentMeta?: {
    transactionId?: string;
    paidAt?: string;
    nextRenewal?: string;
    metodoResumen?: string;
  }) => { ok: boolean; error?: string };
  activateFacilityPlanDemo: (input: {
    orgId: string;
    planEdicion: EditionPlan;
    planComercial: 'Básico' | 'Club Pro' | 'Institucional';
    precioMensual: number;
    transactionId?: string;
    paidAt?: string;
    nextRenewal?: string;
  }) => { ok: boolean };
  // Contextual Videos & Modal Player
  activeVideoLocationId: VideoLocationId | null;
  openVideoLocation: (locationId: VideoLocationId) => void;
  closeVideoModal: () => void;
  toggleGlobalVideos: () => void;
  toggleVideoSimulationMode: () => void;
  toggleVideoLocation: (locationId: VideoLocationId) => void;
  updateVideoLocationUrl: (locationId: VideoLocationId, youtubeUrl: string) => void;
  updateDemoDefaultVideoUrl: (youtubeUrl: string) => void;
  // Splash Screen Configuration
  toggleSplashEnabled: () => void;
  updateSplashFrequency: (frecuencia: SplashFrequency) => void;
  updateSplashAsset: (url: string) => void;
  resetSplashAsset: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function mergeWithInitial(parsed: Partial<AppState>, initial: AppState): AppState {
  const mergedOrgs = (parsed.organizaciones || initial.organizaciones).map((org) => {
    const seedOrg = initial.organizaciones.find((o) => o.id === org.id) || initial.organizaciones[0];
    return {
      ...seedOrg,
      ...org,
      planEdicion: org.planEdicion || seedOrg.planEdicion,
      modulosHabilitados: {
        ...seedOrg.modulosHabilitados,
        ...(org.modulosHabilitados || {}),
      },
    };
  });

  const mergedUsers = (parsed.usuarios || initial.usuarios).map((u) => {
    const seedU = initial.usuarios.find((su) => su.id === u.id);
    const base = seedU ? { ...seedU, ...u } : u;
    return {
      ...base,
      suscripcion: base.suscripcion || seedU?.suscripcion || {
        planId: 'free',
        estado: 'free',
        precioMensual: 0,
        complementoInstructor: false,
        origen: 'demo',
      },
      solicitudInstructor: base.solicitudInstructor || seedU?.solicitudInstructor || {
        estado: 'ninguna',
      },
    };
  });

  const parsedCampaigns = parsed.campanasPatrocinio || [];
  const mergedCampaigns = initial.campanasPatrocinio.map((seedCamp) => {
    const existing = parsedCampaigns.find((c) => c.id === seedCamp.id);
    if (!existing) return seedCamp;
    return {
      ...seedCamp,
      activa: existing.activa,
      impresiones: existing.impresiones ?? seedCamp.impresiones,
      clics: existing.clics ?? seedCamp.clics,
      cierres: existing.cierres ?? seedCamp.cierres ?? 0,
    };
  });

  const defaultVideo = createDefaultVideoConfig();
  const parsedVideo = parsed.videoConfig;
  const mergedVideoLocations = defaultVideo.ubicaciones.map((seedLoc) => {
    const existingLoc = parsedVideo?.ubicaciones?.find((u) => u.id === seedLoc.id);
    if (!existingLoc) return seedLoc;
    return {
      ...seedLoc,
      activo: typeof existingLoc.activo === 'boolean' ? existingLoc.activo : seedLoc.activo,
      youtubeUrl:
        typeof existingLoc.youtubeUrl === 'string' ? existingLoc.youtubeUrl : seedLoc.youtubeUrl,
    };
  });

  const defaultSplash = createDefaultSplashConfig();
  const parsedSplash = parsed.splashConfig;

  return {
    ...initial,
    ...parsed,
    serviceFeePct: 0, // Zero platform commission enforced
    usuarios: mergedUsers,
    organizaciones: mergedOrgs,
    campanasPatrocinio: mergedCampaigns,
    videoConfig: {
      habilitadoGlobal:
        typeof parsedVideo?.habilitadoGlobal === 'boolean'
          ? parsedVideo.habilitadoGlobal
          : defaultVideo.habilitadoGlobal,
      modoSimulacionDemo:
        typeof parsedVideo?.modoSimulacionDemo === 'boolean'
          ? parsedVideo.modoSimulacionDemo
          : defaultVideo.modoSimulacionDemo,
      demoDefaultUrl:
        typeof parsedVideo?.demoDefaultUrl === 'string'
          ? parsedVideo.demoDefaultUrl
          : defaultVideo.demoDefaultUrl,
      ubicaciones: mergedVideoLocations,
    },
    splashConfig: {
      activo:
        typeof parsedSplash?.activo === 'boolean' ? parsedSplash.activo : defaultSplash.activo,
      frecuencia: parsedSplash?.frecuencia || defaultSplash.frecuencia,
      recursoPersonalizadoUrl:
        typeof parsedSplash?.recursoPersonalizadoUrl === 'string'
          ? parsedSplash.recursoPersonalizadoUrl
          : defaultSplash.recursoPersonalizadoUrl,
      recursoTipo: parsedSplash?.recursoTipo || defaultSplash.recursoTipo,
      duracionMs:
        typeof parsedSplash?.duracionMs === 'number' && parsedSplash.duracionMs >= 1000
          ? parsedSplash.duracionMs
          : defaultSplash.duracionMs,
    },
  };
}

function loadPersistedState(): AppState {
  const initial = createInitialState();
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  try {
    const rawV4 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV4) {
      const parsed = JSON.parse(rawV4) as Partial<AppState>;
      if (parsed && Array.isArray(parsed.sedes) && Array.isArray(parsed.usuarios)) {
        const merged = mergeWithInitial(parsed, initial);
        return autostart ? { ...merged, isAuthenticated: true } : merged;
      }
    }
    const rawLegacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const parsed = JSON.parse(rawLegacy) as Partial<AppState>;
      if (parsed && Array.isArray(parsed.sedes) && Array.isArray(parsed.usuarios)) {
        const merged = mergeWithInitial(parsed, initial);
        return autostart ? { ...merged, isAuthenticated: true } : merged;
      }
    }
  } catch {
    // Fallback cleanly to initial state
  }
  return autostart ? { ...initial, isAuthenticated: true } : initial;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadPersistedState);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [activeVideoLocationId, setActiveVideoLocationId] = useState<VideoLocationId | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const currentUser = useMemo(
    () => state.usuarios.find((u) => u.id === state.currentUserId) || state.usuarios[0],
    [state.usuarios, state.currentUserId]
  );

  const activeSede = useMemo(
    () => state.sedes.find((s) => s.id === state.activeSedeId) || state.sedes[0],
    [state.sedes, state.activeSedeId]
  );

  const isModuleEnabled = useCallback(
    (moduleId: AppModuleId, sedeId?: string) => {
      return isModuleEnabledForSede(state, sedeId || state.activeSedeId, moduleId);
    },
    [state]
  );

  const requireModule = useCallback(
    (moduleId: AppModuleId, sedeId?: string): { ok: true } | { ok: false; error: string } => {
      const enabled = isModuleEnabledForSede(state, sedeId || state.activeSedeId, moduleId);
      if (!enabled) {
        const label = MODULE_LABELS[moduleId]?.nombre || moduleId;
        const msg = `Módulo "${label}" deshabilitado para la organización activa.`;
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      return { ok: true };
    },
    [state, showToast]
  );

  const loginDemo = useCallback((emailOrRole: string | Role) => {
    setState((prev) => {
      let targetUser = prev.usuarios.find((u) => u.rol === emailOrRole);
      if (!targetUser && typeof emailOrRole === 'string') {
        targetUser = prev.usuarios.find(
          (u) => u.email.toLowerCase() === emailOrRole.toLowerCase()
        );
      }
      if (!targetUser) {
        targetUser = prev.usuarios.find((u) => u.rol === 'jugador') || prev.usuarios[0];
      }
      return {
        ...prev,
        currentUserId: targetUser.id,
        isAuthenticated: true,
      };
    });
  }, []);

  const registerDemoPlayer = useCallback(
    (nombre: string, email: string, provincia: string, nivel: SkillLevel) => {
      const id = `u_${Date.now()}`;
      const newUser: Usuario = {
        id,
        nombre: nombre.trim(),
        email: email.trim(),
        telefono: '+507 6000-9999',
        rol: 'jugador',
        provincia,
        distrito: provincia === 'Panamá' ? 'Ciudad de Panamá' : 'Centro',
        categoria: 'Amateur',
        nivel,
        elo: { Junior: 1500, Amateur: 1500, Profesional: 1500 },
        ganados: 0,
        perdidos: 0,
        asistenciaScore: 100,
        favoritosSedes: ['sede_tcp'],
        avatarSeed: nombre.slice(0, 4).toLowerCase(),
        pushHabilitado: true,
        recordatoriosFrecuencia: 'semanal',
        disponibilidad: { dias: ['Sáb', 'Dom'], franjas: ['Mañana (06-11)'] },
        preferenciasModalidad: ['Individual'],
        perfilPublico: true,
        mostrarEnBuscador: true,
        silenciarLogros: false,
        suscripcion: {
          planId: 'free',
          estado: 'free',
          precioMensual: 0,
          complementoInstructor: false,
          origen: 'demo',
        },
        solicitudInstructor: {
          estado: 'ninguna',
        },
      };
      setState((prev) => ({
        ...prev,
        usuarios: [...prev.usuarios, newUser],
        currentUserId: id,
        isAuthenticated: true,
      }));
      showToast(`Bienvenido a Tenis Club Panamá, ${newUser.nombre}`);
    },
    [showToast]
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
  }, []);

  const switchRole = useCallback(
    (rol: Role, adminSubRol?: AdminSubRole) => {
      setState((prev) => {
        const match = prev.usuarios.find((u) => u.rol === rol);
        if (!match) return prev;
        const updatedUsuarios =
          rol === 'admin' && adminSubRol
            ? prev.usuarios.map((u) => (u.id === match.id ? { ...u, adminSubRol } : u))
            : prev.usuarios;
        return {
          ...prev,
          usuarios: updatedUsuarios,
          currentUserId: match.id,
          isAuthenticated: true,
        };
      });
      const label =
        rol === 'jugador'
          ? 'Jugador'
          : rol === 'admin'
            ? `Administrador${adminSubRol ? ` (${adminSubRol})` : ''}`
            : rol === 'instructor'
              ? 'Instructor'
              : 'Superadministrador';
      showToast(`Perfil activo: ${label}`, 'info');
    },
    [showToast]
  );

  const switchSede = useCallback((sedeId: string) => {
    setState((prev) => ({ ...prev, activeSedeId: sedeId }));
  }, []);

  const toggleFavoriteSede = useCallback((sedeId: string) => {
    setState((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) => {
        if (u.id !== prev.currentUserId) return u;
        const exists = u.favoritosSedes.includes(sedeId);
        return {
          ...u,
          favoritosSedes: exists
            ? u.favoritosSedes.filter((id) => id !== sedeId)
            : [...u.favoritosSedes, sedeId],
        };
      }),
    }));
  }, []);

  const updateUserPreferences = useCallback(
    (patch: Partial<Usuario>) => {
      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) => (u.id === prev.currentUserId ? { ...u, ...patch } : u)),
      }));
      showToast('Preferencias actualizadas');
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialState();
    fresh.isAuthenticated = true;
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    showToast('Datos de demostración reiniciados', 'info');
  }, [showToast]);

  // ---------- BOOKING + HOLD + WAITLIST ----------

  const createReservation = useCallback(
    (input: CreateBookingInput): { ok: boolean; reserva?: Reserva; error?: string } => {
      const cancha = state.canchas.find((c) => c.id === input.canchaId);
      if (!cancha) return { ok: false, error: 'Cancha no encontrada' };

      const avail = isSlotAvailable(
        state,
        input.canchaId,
        input.fecha,
        input.horaInicio,
        input.duracionMin
      );
      if (!avail.available) {
        return { ok: false, error: avail.reason || 'Horario no disponible' };
      }

      const totals = calculateBookingTotals(
        cancha,
        input.horaInicio,
        input.duracionMin,
        state.serviceFeePct,
        false,
        input.fecha
      );
      if (!totals.tarifaValida || totals.totalPagado <= 0) {
        return {
          ok: false,
          error: 'Esta cancha requiere una tarifa válida mayor a B/. 0.00 para confirmar la reserva.',
        };
      }
      if (!input.metodoPago) {
        return { ok: false, error: 'Selecciona un método de pago para continuar.' };
      }

      const userId = input.usuarioIdOverride || state.currentUserId;
      const membershipEnabled = isModuleEnabledForSede(state, input.sedeId, 'membresias');
      const memBenefits = membershipEnabled
        ? getActiveMembershipForUser(state, userId, input.sedeId)
        : { descuentoPct: 0, pasesRestantes: 0 };

      const descuentoMembresia =
        memBenefits.descuentoPct > 0
          ? Number(((totals.precioCancha * memBenefits.descuentoPct) / 100).toFixed(2))
          : 0;
      const precioConDescuento = Math.max(1, Number((totals.precioCancha - descuentoMembresia).toFixed(2)));
      const cargoServicio = Number(((precioConDescuento * state.serviceFeePct) / 100).toFixed(2));
      const totalFinal = Number((precioConDescuento + cargoServicio).toFixed(2));

      if (input.metodoPago === 'Monedero Demo' && !input.holdTemporary && !input.simulateFailure) {
        if (!isModuleEnabledForSede(state, input.sedeId, 'monedero')) {
          return { ok: false, error: 'El monedero demo está deshabilitado para esta sede.' };
        }
        const bal = computeWalletBalance(state.movimientosCredito, userId);
        if (bal < totalFinal) {
          return {
            ok: false,
            error: `Saldo insuficiente en Monedero Demo (disponible B/. ${bal.toFixed(2)} vs B/. ${totalFinal.toFixed(2)}).`,
          };
        }
      }

      const code = `TCP-${Math.floor(2500 + Math.random() * 7000)}`;

      if (input.simulateFailure) {
        const failedRes: Reserva = {
          id: `res_${Date.now()}`,
          codigo: code,
          sedeId: input.sedeId,
          canchaId: input.canchaId,
          usuarioId: userId,
          fecha: input.fecha,
          horaInicio: input.horaInicio,
          duracionMin: input.duracionMin,
          modalidad: input.modalidad,
          participantes: input.participantes,
          estado: 'Cancelada',
          asistenciaValidada: false,
          precioCancha: precioConDescuento,
          cargoServicio,
          descuentoMembresia: descuentoMembresia || undefined,
          totalPagado: totalFinal,
          metodoPago: input.metodoPago,
          pagoEstado: 'Rechazado',
          creadaEn: new Date().toISOString(),
          tipoOrigen: input.tipoOrigen || 'Jugador',
          notas: 'Pago simulado rechazado; el turno volvió a quedar disponible.',
        };
        setState((prev) => ({
          ...prev,
          reservas: [failedRes, ...prev.reservas],
          notificaciones: [
            {
              id: `not_${Date.now()}`,
              usuarioId: userId,
              titulo: `Pago rechazado · ${code}`,
              mensaje: 'Tu pago simulado fue rechazado y el turno volvió a quedar disponible.',
              categoria: 'Reserva',
              leida: false,
              fechaTexto: 'Ahora',
            },
            ...prev.notificaciones,
          ],
        }));
        return { ok: false, error: 'Pago simulado rechazado. El horario fue liberado.' };
      }

      if (input.holdTemporary) {
        const tempRes: Reserva = {
          id: `res_${Date.now()}`,
          codigo: code,
          sedeId: input.sedeId,
          canchaId: input.canchaId,
          usuarioId: userId,
          fecha: input.fecha,
          horaInicio: input.horaInicio,
          duracionMin: input.duracionMin,
          modalidad: input.modalidad,
          participantes: input.participantes.length > 0 ? input.participantes : [currentUser.nombre],
          estado: 'Temporal',
          asistenciaValidada: false,
          precioCancha: precioConDescuento,
          cargoServicio,
          descuentoMembresia: descuentoMembresia || undefined,
          totalPagado: totalFinal,
          metodoPago: input.metodoPago,
          pagoEstado: 'Pendiente',
          creadaEn: new Date().toISOString(),
          expiraHoldEn: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          tipoOrigen: input.tipoOrigen || 'Jugador',
          notas: 'Hold temporal de 5 minutos (sin bloqueo definitivo hasta confirmar pago).',
        };
        setState((prev) => ({
          ...prev,
          reservas: [tempRes, ...prev.reservas],
        }));
        showToast(`Hold temporal creado (${code}) · Completa el pago para bloquear la cancha`, 'info');
        return { ok: true, reserva: tempRes };
      }

      const isDirectPayment =
        input.metodoPago === 'Transferencia bancaria' ||
        input.metodoPago === 'Yappy directo' ||
        input.metodoPago === 'Depósito bancario' ||
        input.metodoPago === 'Pago en recepción' ||
        input.metodoPago === 'Transferencia / Yappy manual';

      const initialPagoEstado: PagoEstado = isDirectPayment ? 'Pendiente' : (input.pagoEstado || 'Aprobado');
      const initialReservaEstado: ReservaEstado = isDirectPayment ? 'Temporal' : 'Confirmada';

      const newRes: Reserva = {
        id: `res_${Date.now()}`,
        codigo: code,
        sedeId: input.sedeId,
        canchaId: input.canchaId,
        usuarioId: userId,
        fecha: input.fecha,
        horaInicio: input.horaInicio,
        duracionMin: input.duracionMin,
        modalidad: input.modalidad,
        participantes: input.participantes.length > 0 ? input.participantes : [currentUser.nombre],
        estado: initialReservaEstado,
        asistenciaValidada: false,
        precioCancha: precioConDescuento,
        cargoServicio,
        descuentoMembresia: descuentoMembresia || undefined,
        totalPagado: totalFinal,
        metodoPago: input.metodoPago,
        pagoEstado: initialPagoEstado,
        pagoReferencia: input.pagoReferencia,
        comprobanteArchivo: input.comprobanteArchivo,
        creadaEn: new Date().toISOString(),
        tipoOrigen: input.tipoOrigen || 'Jugador',
        notas: input.notas || (isDirectPayment ? `Comprobante enviado (Ref: ${input.pagoReferencia || 'S/R'}). Pendiente de validación administrativa.` : undefined),
      };

      const sede = state.sedes.find((s) => s.id === input.sedeId);
      const walletDebit =
        input.metodoPago === 'Monedero Demo'
          ? [
              {
                id: `mc_${Date.now()}`,
                usuarioId: userId,
                tipo: 'Consumo' as const,
                monto: -totalFinal,
                concepto: `Reserva ${code} (${cancha.nombre})`,
                fecha: input.fecha,
              },
            ]
          : [];

      const loyaltyGain = isModuleEnabledForSede(state, input.sedeId, 'monedero')
        ? [
            {
              id: `mp_${Date.now()}`,
              usuarioId: userId,
              puntos: 25,
              concepto: `Reserva confirmada ${code}`,
              fecha: input.fecha,
              expira: '2027-06-30',
            },
          ]
        : [];

      setState((prev) => ({
        ...prev,
        reservas: [newRes, ...prev.reservas],
        movimientosCredito: [...walletDebit, ...prev.movimientosCredito],
        movimientosPuntos: [...loyaltyGain, ...prev.movimientosPuntos],
        notificaciones: [
          {
            id: `not_${Date.now()}`,
            usuarioId: userId,
            titulo: `Reserva confirmada · ${code}`,
            mensaje: `${cancha.nombre} en ${sede?.nombre || 'Sede'} el ${input.fecha} a las ${formatHour12(input.horaInicio)}.`,
            categoria: 'Reserva',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: `aud_${Date.now()}`,
            fecha: '2026-11-26 19:20',
            actor: currentUser.nombre,
            rol: currentUser.rol,
            accion: 'Reserva confirmada',
            detalle: `${code} · ${cancha.nombre} (${input.metodoPago} · B/. ${totalFinal.toFixed(2)})`,
            sedeId: input.sedeId,
          },
          ...prev.auditoria,
        ],
      }));
      return { ok: true, reserva: newRes };
    },
    [state, currentUser, showToast]
  );

  const confirmTemporaryReservation = useCallback(
    (reservaId: string, metodoPago: PaymentMethod): { ok: boolean; error?: string } => {
      const target = state.reservas.find((r) => r.id === reservaId);
      if (!target || target.estado !== 'Temporal') {
        return { ok: false, error: 'El hold temporal ya no está activo.' };
      }
      const avail = isSlotAvailable(
        state,
        target.canchaId,
        target.fecha,
        target.horaInicio,
        target.duracionMin,
        target.id
      );
      if (!avail.available) {
        return { ok: false, error: avail.reason || 'El horario fue tomado antes de confirmar.' };
      }
      if (metodoPago === 'Monedero Demo') {
        if (!isModuleEnabledForSede(state, target.sedeId, 'monedero')) {
          return { ok: false, error: 'Monedero deshabilitado para esta sede.' };
        }
        const bal = computeWalletBalance(state.movimientosCredito, target.usuarioId);
        if (bal < target.totalPagado) {
          return { ok: false, error: `Saldo insuficiente en Monedero Demo (B/. ${bal.toFixed(2)}).` };
        }
      }

      setState((prev) => ({
        ...prev,
        reservas: prev.reservas.map((r) =>
          r.id === reservaId
            ? {
                ...r,
                estado: 'Confirmada',
                pagoEstado: 'Aprobado',
                metodoPago,
                expiraHoldEn: undefined,
                notas: 'Pago completado y turno bloqueado.',
              }
            : r
        ),
        movimientosCredito:
          metodoPago === 'Monedero Demo'
            ? [
                {
                  id: `mc_${Date.now()}`,
                  usuarioId: target.usuarioId,
                  tipo: 'Consumo',
                  monto: -target.totalPagado,
                  concepto: `Confirmación hold ${target.codigo}`,
                  fecha: target.fecha,
                },
                ...prev.movimientosCredito,
              ]
            : prev.movimientosCredito,
      }));
      showToast(`Pago aprobado · Reserva ${target.codigo} confirmada`);
      return { ok: true };
    },
    [state, showToast]
  );

  const cancelReservation = useCallback(
    (reservaId: string, byAdmin = false) => {
      setState((prev) => {
        const target = prev.reservas.find((r) => r.id === reservaId);
        if (!target) return prev;
        const refunded = target.totalPagado > 0 ? 'Devuelto' : target.pagoEstado;

        // Notify waitlist entries if lista_espera module is enabled
        const waitlistEnabled = isModuleEnabledForSede(prev, target.sedeId, 'lista_espera');
        const matchingWaitlist = waitlistEnabled
          ? findMatchingWaitlistEntries(
              prev.esperasCancha,
              target.sedeId,
              target.canchaId,
              target.fecha,
              target.horaInicio
            )
          : [];

        const updatedWaitlist = prev.esperasCancha.map((w) =>
          matchingWaitlist.some((m) => m.id === w.id)
            ? {
                ...w,
                estado: 'Turno disponible' as const,
                slotDisponible: target.horaInicio,
                expiraReclamoTexto: 'Ventana 15 min (sin cobro automático)',
              }
            : w
        );

        const waitlistAlerts = matchingWaitlist.map((w) => ({
          id: `not_wait_${Date.now()}_${w.id}`,
          usuarioId: w.usuarioId,
          titulo: `Cupo liberado en lista de espera · ${formatHour12(target.horaInicio)}`,
          mensaje: `Se liberó un turno el ${target.fecha}. Reclámalo manualmente con pago para confirmar.`,
          categoria: 'Espera' as const,
          leida: false,
          fechaTexto: 'Ahora',
        }));

        const walletRefund =
          target.metodoPago === 'Monedero Demo' && target.pagoEstado === 'Aprobado'
            ? [
                {
                  id: `mc_ref_${Date.now()}`,
                  usuarioId: target.usuarioId,
                  tipo: 'Reverso' as const,
                  monto: target.totalPagado,
                  concepto: `Reembolso demo reserva ${target.codigo}`,
                  fecha: target.fecha,
                },
              ]
            : [];

        return {
          ...prev,
          reservas: prev.reservas.map((r) =>
            r.id === reservaId
              ? {
                  ...r,
                  estado: 'Cancelada',
                  pagoEstado: refunded,
                  notas: byAdmin ? 'Cancelada por administración (reembolso simulado).' : 'Cancelada según política.',
                }
              : r
          ),
          esperasCancha: updatedWaitlist,
          movimientosCredito: [...walletRefund, ...prev.movimientosCredito],
          notificaciones: [
            ...waitlistAlerts,
            {
              id: `not_${Date.now()}`,
              usuarioId: target.usuarioId,
              titulo: `Reserva cancelada · ${target.codigo}`,
              mensaje:
                target.totalPagado > 0
                  ? `Se liberó el turno y se procesó devolución simulada de B/. ${target.totalPagado.toFixed(2)}.`
                  : 'Se liberó el turno correctamente.',
              categoria: 'Reserva',
              leida: false,
              fechaTexto: 'Ahora',
            },
            ...prev.notificaciones,
          ],
          auditoria: [
            {
              id: `aud_${Date.now()}`,
              fecha: '2026-11-26 19:25',
              actor: currentUser.nombre,
              rol: currentUser.rol,
              accion: 'Cancelación de reserva',
              detalle: `Reserva ${target.codigo} cancelada`,
              sedeId: target.sedeId,
            },
            ...prev.auditoria,
          ],
        };
      });
      showToast('Reserva cancelada y horario liberado');
    },
    [currentUser, showToast]
  );

  const rescheduleReservation = useCallback(
    (reservaId: string, nuevaFecha: string, nuevaHora: string): { ok: boolean; error?: string } => {
      const target = state.reservas.find((r) => r.id === reservaId);
      if (!target) return { ok: false, error: 'Reserva no encontrada' };

      const avail = isSlotAvailable(
        state,
        target.canchaId,
        nuevaFecha,
        nuevaHora,
        target.duracionMin,
        target.id
      );
      if (!avail.available) {
        return { ok: false, error: avail.reason || 'Nuevo horario no disponible' };
      }

      setState((prev) => ({
        ...prev,
        reservas: prev.reservas.map((r) =>
          r.id === reservaId ? { ...r, fecha: nuevaFecha, horaInicio: nuevaHora } : r
        ),
        notificaciones: [
          {
            id: `not_${Date.now()}`,
            usuarioId: target.usuarioId,
            titulo: `Reserva reprogramada · ${target.codigo}`,
            mensaje: `Nuevo horario: ${nuevaFecha} a las ${formatHour12(nuevaHora)}.`,
            categoria: 'Reserva',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: `aud_${Date.now()}`,
            fecha: '2026-11-26 19:30',
            actor: currentUser.nombre,
            rol: currentUser.rol,
            accion: 'Reprogramación de reserva',
            detalle: `${target.codigo} movida a ${nuevaFecha} ${nuevaHora}`,
            sedeId: target.sedeId,
          },
          ...prev.auditoria,
        ],
      }));
      showToast('Reserva reprogramada correctamente');
      return { ok: true };
    },
    [state, currentUser, showToast]
  );

  const validateCheckInCode = useCallback(
    (codigo: string): { ok: boolean; message: string } => {
      const clean = codigo.trim().toUpperCase();
      const target = state.reservas.find((r) => r.codigo.toUpperCase() === clean);
      if (!target) {
        return { ok: false, message: `Código ${clean} no encontrado en la agenda.` };
      }
      if (target.estado === 'Cancelada' || target.estado === 'Temporal') {
        return { ok: false, message: `La reserva ${clean} está ${target.estado.toLowerCase()}.` };
      }
      setState((prev) => ({
        ...prev,
        reservas: prev.reservas.map((r) =>
          r.id === target.id ? { ...r, asistenciaValidada: true, estado: 'En curso' } : r
        ),
      }));
      showToast(`Check-in validado para ${clean}`);
      return { ok: true, message: `Asistencia validada: ${target.participantes.join(', ')}` };
    },
    [state.reservas, showToast]
  );

  const toggleCourtStatus = useCallback(
    (canchaId: string) => {
      setState((prev) => {
        const cancha = prev.canchas.find((c) => c.id === canchaId);
        if (!cancha) return prev;
        const nextEstado = cancha.estado === 'Disponible' ? 'Bloqueada' : 'Disponible';
        return {
          ...prev,
          canchas: prev.canchas.map((c) =>
            c.id === canchaId
              ? {
                  ...c,
                  estado: nextEstado,
                  motivoBloqueo: nextEstado === 'Bloqueada' ? 'Bloqueo administrativo' : undefined,
                }
              : c
          ),
          auditoria: [
            {
              id: `aud_${Date.now()}`,
              fecha: '2026-11-26 19:32',
              actor: currentUser.nombre,
              rol: currentUser.rol,
              accion: `Cancha ${nextEstado}`,
              detalle: `${cancha.nombre} marcada como ${nextEstado}`,
              sedeId: cancha.sedeId,
            },
            ...prev.auditoria,
          ],
        };
      });
      showToast('Estado de cancha actualizado');
    },
    [currentUser, showToast]
  );

  const updateCourtRates = useCallback(
    (
      canchaId: string,
      config: {
        precioHora: number;
        precioNocturno?: number;
        preciosPorDuracion?: Partial<Record<60 | 90 | 120, number>>;
        tarifasPersonalizadas?: TarifaRegla[];
      }
    ): { ok: boolean; error?: string } => {
      const cancha = state.canchas.find((c) => c.id === canchaId);
      if (!cancha) return { ok: false, error: 'Cancha no encontrada' };

      const validation = validateCourtRates(config);
      if (!validation.valid) {
        showToast(validation.error || 'Tarifa inválida', 'error');
        return { ok: false, error: validation.error };
      }

      setState((prev) => ({
        ...prev,
        canchas: prev.canchas.map((c) =>
          c.id === canchaId
            ? {
                ...c,
                precioHora: Number(config.precioHora.toFixed(2)),
                precioNocturno:
                  config.precioNocturno !== undefined
                    ? Number(config.precioNocturno.toFixed(2))
                    : undefined,
                preciosPorDuracion: config.preciosPorDuracion,
                tarifasPersonalizadas: config.tarifasPersonalizadas,
              }
            : c
        ),
        auditoria: [
          {
            id: `aud_${Date.now()}`,
            fecha: '2026-11-26 19:33',
            actor: currentUser.nombre,
            rol: currentUser.rol,
            accion: 'Tarifa de cancha actualizada',
            detalle: `${cancha.nombre}: base B/. ${config.precioHora.toFixed(2)}/h`,
            sedeId: cancha.sedeId,
          },
          ...prev.auditoria,
        ],
      }));
      showToast(`Tarifas actualizadas para ${cancha.nombre}`);
      return { ok: true };
    },
    [state.canchas, currentUser, showToast]
  );

  const joinCourtWaitlist = useCallback(
    (input: {
      sedeId: string;
      canchaId?: string;
      fecha: string;
      horaDesde: string;
      horaHasta: string;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('lista_espera', input.sedeId);
      if (!mod.ok) return mod;

      const duplicate = state.esperasCancha.find(
        (e) =>
          e.usuarioId === state.currentUserId &&
          e.sedeId === input.sedeId &&
          e.fecha === input.fecha &&
          e.horaDesde === input.horaDesde &&
          (e.estado === 'Activa' || e.estado === 'Turno disponible')
      );
      if (duplicate) {
        return { ok: false, error: 'Ya estás anotado en lista de espera para esa franja.' };
      }

      const entry: EsperaCancha = {
        id: `esp_${Date.now()}`,
        sedeId: input.sedeId,
        canchaId: input.canchaId,
        fecha: input.fecha,
        horaDesde: input.horaDesde,
        horaHasta: input.horaHasta,
        usuarioId: state.currentUserId,
        estado: 'Activa',
        creadaEn: '2026-11-26',
      };
      setState((prev) => ({
        ...prev,
        esperasCancha: [entry, ...prev.esperasCancha],
      }));
      showToast('Anotado en lista de espera · Recibirás aviso si se libera un turno');
      return { ok: true };
    },
    [state.esperasCancha, state.currentUserId, requireModule, showToast]
  );

  const cancelWaitlistEntry = useCallback(
    (esperaId: string) => {
      setState((prev) => ({
        ...prev,
        esperasCancha: prev.esperasCancha.map((e) =>
          e.id === esperaId ? { ...e, estado: 'Cancelada' } : e
        ),
      }));
      showToast('Salida de lista de espera confirmada', 'info');
    },
    [showToast]
  );

  const claimWaitlistSlot = useCallback(
    (
      esperaId: string,
      canchaId: string,
      horaInicio: string,
      duracionMin: 60 | 90 | 120,
      metodoPago: PaymentMethod
    ): { ok: boolean; error?: string } => {
      const espera = state.esperasCancha.find((e) => e.id === esperaId);
      if (!espera) return { ok: false, error: 'Solicitud no encontrada' };
      const mod = requireModule('lista_espera', espera.sedeId);
      if (!mod.ok) return mod;

      const res = createReservation({
        sedeId: espera.sedeId,
        canchaId,
        fecha: espera.fecha,
        horaInicio,
        duracionMin,
        modalidad: 'Individual',
        participantes: [currentUser.nombre],
        metodoPago,
      });
      if (!res.ok) return { ok: false, error: res.error };

      setState((prev) => ({
        ...prev,
        esperasCancha: prev.esperasCancha.map((e) =>
          e.id === esperaId ? { ...e, estado: 'Reclamada' } : e
        ),
      }));
      showToast('Turno reclamado y reserva confirmada');
      return { ok: true };
    },
    [state.esperasCancha, currentUser.nombre, createReservation, requireModule, showToast]
  );

  // ---------- COMMUNITY & PLANNING ----------

  const createConvocatoria = useCallback(
    (input: {
      reservaId: string;
      titulo: string;
      nivel: SkillLevel;
      modalidad: Modality;
      cupoTotal: number;
      aportePorJugador: number;
      descripcion: string;
      visibilidad: 'Pública' | 'Privada';
      aprobacionAutomatica: boolean;
    }) => {
      const mod = requireModule('comunidad_basica');
      if (!mod.ok) return { ok: false, error: mod.error };
      const reserva = state.reservas.find((r) => r.id === input.reservaId);
      if (!reserva || reserva.estado === 'Cancelada' || reserva.estado === 'Temporal') {
        return { ok: false, error: 'Selecciona una reserva confirmada válida' };
      }
      const conv: Convocatoria = {
        id: `conv_${Date.now()}`,
        reservaId: reserva.id,
        sedeId: reserva.sedeId,
        canchaId: reserva.canchaId,
        organizadorId: state.currentUserId,
        titulo: input.titulo,
        modalidad: input.modalidad,
        nivel: input.nivel,
        fecha: reserva.fecha,
        horaInicio: reserva.horaInicio,
        duracionMin: reserva.duracionMin,
        cupoTotal: input.cupoTotal,
        jugadoresIds: [state.currentUserId],
        listaEsperaIds: [],
        pendientesAprobacionIds: [],
        aprobacionAutomatica: input.aprobacionAutomatica,
        visibilidad: input.visibilidad,
        aportePorJugador: input.aportePorJugador,
        pagosCompartidosIds: [state.currentUserId],
        descripcion: input.descripcion,
        estado: 'Abierta',
        mensajes: [],
      };
      setState((prev) => ({
        ...prev,
        convocatorias: [conv, ...prev.convocatorias],
      }));
      showToast('Convocatoria publicada en Comunidad');
      return { ok: true, convocatoria: conv };
    },
    [state.reservas, state.currentUserId, requireModule, showToast]
  );

  const joinConvocatoria = useCallback(
    (convId: string): { ok: boolean; message: string } => {
      const conv = state.convocatorias.find((c) => c.id === convId);
      if (!conv) return { ok: false, message: 'Convocatoria no encontrada' };

      const res = joinConvocatoriaLogic(conv, state.currentUserId);
      if (res.outcome === 'already') {
        return { ok: false, message: 'Ya participas o estás en lista de espera en este partido.' };
      }
      if (res.outcome === 'closed') {
        return { ok: false, message: 'Esta convocatoria ya fue cerrada.' };
      }

      setState((prev) => ({
        ...prev,
        convocatorias: prev.convocatorias.map((c) => (c.id === convId ? res.updated : c)),
        notificaciones: [
          {
            id: `not_${Date.now()}`,
            usuarioId: state.currentUserId,
            titulo:
              res.outcome === 'waitlist'
                ? 'Añadido a lista de espera'
                : res.outcome === 'pending'
                  ? 'Solicitud enviada'
                  : 'Te uniste al partido',
            mensaje: conv.titulo,
            categoria: 'Comunidad',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
      }));

      const msg =
        res.outcome === 'waitlist'
          ? 'Cupo completo: entraste en lista de espera'
          : res.outcome === 'pending'
            ? 'Solicitud enviada al organizador'
            : '¡Te uniste al partido!';
      showToast(msg, res.outcome === 'waitlist' ? 'info' : 'success');
      return { ok: true, message: msg };
    },
    [state.convocatorias, state.currentUserId, showToast]
  );

  const approvePendingPlayer = useCallback(
    (convId: string, userId: string, approve: boolean) => {
      setState((prev) => ({
        ...prev,
        convocatorias: prev.convocatorias.map((c) => {
          if (c.id !== convId) return c;
          const pending = c.pendientesAprobacionIds.filter((id) => id !== userId);
          if (!approve) return { ...c, pendientesAprobacionIds: pending };
          const nextJ = [...c.jugadoresIds, userId];
          return {
            ...c,
            pendientesAprobacionIds: pending,
            jugadoresIds: nextJ,
            estado: nextJ.length >= c.cupoTotal ? 'Completa' : 'Abierta',
          };
        }),
      }));
      showToast(approve ? 'Jugador aprobado' : 'Solicitud rechazada');
    },
    [showToast]
  );

  const leaveConvocatoria = useCallback(
    (convId: string) => {
      setState((prev) => ({
        ...prev,
        convocatorias: prev.convocatorias.map((c) => {
          if (c.id !== convId) return c;
          const nextJ = c.jugadoresIds.filter((id) => id !== prev.currentUserId);
          const promoted = c.listaEsperaIds[0];
          const nextWait = promoted ? c.listaEsperaIds.slice(1) : c.listaEsperaIds;
          const finalJ = promoted ? [...nextJ, promoted] : nextJ;
          return {
            ...c,
            jugadoresIds: finalJ,
            listaEsperaIds: nextWait,
            estado: finalJ.length >= c.cupoTotal ? 'Completa' : 'Abierta',
          };
        }),
      }));
      showToast('Has salido de la convocatoria (la reserva mantiene su política)', 'info');
    },
    [showToast]
  );

  const sendConvocatoriaMessage = useCallback(
    (convId: string, texto: string) => {
      if (!texto.trim()) return;
      if (currentUser.esMenor) {
        showToast('Cuentas Junior tienen chat abierto deshabilitado por seguridad', 'error');
        return;
      }
      setState((prev) => ({
        ...prev,
        convocatorias: prev.convocatorias.map((c) =>
          c.id === convId
            ? {
                ...c,
                mensajes: [
                  ...c.mensajes,
                  {
                    id: `cm_${Date.now()}`,
                    autorId: currentUser.id,
                    autorNombre: currentUser.nombre.split(' ')[0],
                    texto: texto.trim(),
                    hora: 'Ahora',
                  },
                ],
              }
            : c
        ),
      }));
    },
    [currentUser, showToast]
  );

  const createPlanificacion = useCallback(
    (input: {
      titulo: string;
      modalidad: Modality;
      nivel: SkillLevel;
      tipo: 'Amistoso' | 'Competitivo';
      quorumMinimo: number;
      opciones: { fecha: string; horaInicio: string; horaFin: string; sedeId: string }[];
    }) => {
      const mod = requireModule('comunidad_basica');
      if (!mod.ok) return;
      const id = `plan_${Date.now()}`;
      setState((prev) => ({
        ...prev,
        planificaciones: [
          {
            id,
            organizadorId: prev.currentUserId,
            titulo: input.titulo,
            subtitulo: 'En planificación · sin reserva',
            modalidad: input.modalidad,
            nivel: input.nivel,
            tipo: input.tipo,
            quorumMinimo: input.quorumMinimo,
            jugadoresIds: [prev.currentUserId],
            opciones: input.opciones.map((o, idx) => ({
              id: `op_${Date.now()}_${idx}`,
              ...o,
              votosIds: idx === 0 ? [prev.currentUserId] : [],
            })),
            cierraEnTexto: 'Cierra en 24 h',
            estado: 'En planificación · sin reserva',
            mensajes: [],
          },
          ...prev.planificaciones,
        ],
      }));
      showToast('Planificación creada (sin bloqueo ni cobro previo)');
    },
    [requireModule, showToast]
  );

  const votePlanificacion = useCallback((planId: string, opcionId: string) => {
    setState((prev) => ({
      ...prev,
      planificaciones: prev.planificaciones.map((p) =>
        p.id === planId ? votePlanificacionLogic(p, opcionId, prev.currentUserId) : p
      ),
    }));
  }, []);

  const sendPlanificacionMessage = useCallback(
    (planId: string, texto: string) => {
      if (!texto.trim()) return;
      if (currentUser.esMenor) {
        showToast('Chat abierto deshabilitado para cuentas Junior', 'error');
        return;
      }
      setState((prev) => ({
        ...prev,
        planificaciones: prev.planificaciones.map((p) =>
          p.id === planId
            ? {
                ...p,
                mensajes: [
                  ...p.mensajes,
                  {
                    id: `pm_${Date.now()}`,
                    autorId: currentUser.id,
                    autorNombre: currentUser.nombre.split(' ')[0],
                    texto: texto.trim(),
                    hora: 'Ahora',
                  },
                ],
              }
            : p
        ),
      }));
    },
    [currentUser, showToast]
  );

  const convertPlanificacionToBooking = useCallback(
    (planId: string, opcionId: string, canchaId: string, metodoPago: PaymentMethod) => {
      const plan = state.planificaciones.find((p) => p.id === planId);
      const opcion = plan?.opciones.find((o) => o.id === opcionId);
      if (!plan || !opcion) return { ok: false, error: 'Opción no encontrada' };
      if (plan.jugadoresIds.length < plan.quorumMinimo) {
        return { ok: false, error: 'Aún no se alcanza el quórum mínimo para reservar' };
      }

      const participantes = plan.jugadoresIds.map(
        (id) => state.usuarios.find((u) => u.id === id)?.nombre || 'Jugador'
      );

      const bookingResult = createReservation({
        sedeId: opcion.sedeId,
        canchaId,
        fecha: opcion.fecha,
        horaInicio: opcion.horaInicio,
        duracionMin: 90,
        modalidad: plan.modalidad,
        participantes,
        metodoPago,
        tipoOrigen: 'Planificación',
      });

      if (!bookingResult.ok || !bookingResult.reserva) {
        return { ok: false, error: bookingResult.error || 'Horario no disponible' };
      }

      setState((prev) => ({
        ...prev,
        planificaciones: prev.planificaciones.map((p) =>
          p.id === planId
            ? { ...p, estado: 'Reservada', reservaVinculadaId: bookingResult.reserva!.id }
            : p
        ),
      }));
      showToast('¡Planificación confirmada y cancha reservada!');
      return { ok: true };
    },
    [state.planificaciones, state.usuarios, createReservation, showToast]
  );

  // ---------- CLASSES & INSTRUCTORS ----------

  const bookClass = useCallback(
    (input: {
      instructorId: string;
      sedeId: string;
      canchaId: string;
      tipo: ClaseProgramada['tipo'];
      fecha: string;
      horaInicio: string;
      duracionMin: 60 | 90;
      metodoPago: PaymentMethod;
      usarBonoId?: string;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('clases', input.sedeId);
      if (!mod.ok) return mod;

      const courtCheck = isSlotAvailable(
        state,
        input.canchaId,
        input.fecha,
        input.horaInicio,
        input.duracionMin
      );
      if (!courtCheck.available) {
        return { ok: false, error: `Cancha ocupada: ${courtCheck.reason}` };
      }

      const instCheck = isInstructorAvailable(
        state,
        input.instructorId,
        input.fecha,
        input.horaInicio,
        input.duracionMin
      );
      if (!instCheck.available) {
        return { ok: false, error: instCheck.reason || 'Instructor ocupado en ese horario' };
      }

      const inst = state.instructores.find((i) => i.id === input.instructorId);
      if (!inst) return { ok: false, error: 'Instructor no encontrado' };

      if (input.usarBonoId) {
        const bono = state.bonosClase.find(
          (b) => b.id === input.usarBonoId && b.usuarioId === state.currentUserId && b.estado === 'Activo'
        );
        if (!bono || bono.sesionesUsadas >= bono.sesionesTotales) {
          return { ok: false, error: 'El bono seleccionado no tiene sesiones disponibles.' };
        }
      }

      const cupoMax = input.tipo === 'Individual' ? 1 : input.tipo === 'Pareja' ? 2 : 6;
      const newClass: ClaseProgramada = {
        id: `cl_${Date.now()}`,
        sedeId: input.sedeId,
        canchaId: input.canchaId,
        instructorId: input.instructorId,
        titulo: `Clase ${input.tipo} · ${inst.nombre}`,
        tipo: input.tipo,
        fecha: input.fecha,
        horaInicio: input.horaInicio,
        duracionMin: input.duracionMin,
        precioPorCupo: inst.precioBase,
        cupoMax,
        alumnosIds: [state.currentUserId],
        asistenciaIds: [],
        estado: cupoMax === 1 ? 'Completa' : 'Abierta',
      };

      setState((prev) => ({
        ...prev,
        clases: [newClass, ...prev.clases],
        bonosClase: input.usarBonoId
          ? prev.bonosClase.map((b) => {
              if (b.id !== input.usarBonoId) return b;
              const nextUsed = b.sesionesUsadas + 1;
              return {
                ...b,
                sesionesUsadas: nextUsed,
                estado: nextUsed >= b.sesionesTotales ? 'Agotado' : 'Activo',
              };
            })
          : prev.bonosClase,
        notificaciones: [
          {
            id: `not_${Date.now()}`,
            usuarioId: state.currentUserId,
            titulo: 'Clase confirmada',
            mensaje: `${newClass.titulo} el ${input.fecha} a las ${formatHour12(input.horaInicio)}.`,
            categoria: 'Clase',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: `aud_${Date.now()}`,
            fecha: '2026-11-26 19:40',
            actor: currentUser.nombre,
            rol: currentUser.rol,
            accion: 'Clase reservada',
            detalle: `${newClass.titulo}${input.usarBonoId ? ' (con bono de sesiones)' : ''}`,
            sedeId: input.sedeId,
          },
          ...prev.auditoria,
        ],
      }));
      showToast('Clase reservada: cancha e instructor bloqueados');
      return { ok: true };
    },
    [state, currentUser, requireModule, showToast]
  );

  const enrollInExistingClass = useCallback(
    (claseId: string) => {
      const cl = state.clases.find((c) => c.id === claseId);
      if (!cl) return { ok: false, message: 'Clase no encontrada' };
      const mod = requireModule('clases', cl.sedeId);
      if (!mod.ok) return { ok: false, message: mod.error };
      if (cl.alumnosIds.includes(state.currentUserId)) {
        return { ok: false, message: 'Ya estás inscrito en esta clase' };
      }
      if (cl.alumnosIds.length >= cl.cupoMax) {
        return { ok: false, message: 'Esta clase ya completó sus cupos' };
      }
      setState((prev) => ({
        ...prev,
        clases: prev.clases.map((c) => {
          if (c.id !== claseId) return c;
          const nextAlumnos = [...c.alumnosIds, prev.currentUserId];
          return {
            ...c,
            alumnosIds: nextAlumnos,
            estado: nextAlumnos.length >= c.cupoMax ? 'Completa' : 'Abierta',
          };
        }),
      }));
      showToast('Inscripción a clase grupal confirmada');
      return { ok: true, message: 'Inscrito correctamente' };
    },
    [state.clases, state.currentUserId, requireModule, showToast]
  );

  const toggleClassAttendance = useCallback((claseId: string, alumnoId: string) => {
    setState((prev) => ({
      ...prev,
      clases: prev.clases.map((c) => {
        if (c.id !== claseId) return c;
        const exists = c.asistenciaIds.includes(alumnoId);
        return {
          ...c,
          asistenciaIds: exists
            ? c.asistenciaIds.filter((id) => id !== alumnoId)
            : [...c.asistenciaIds, alumnoId],
        };
      }),
    }));
  }, []);

  const createInstructorClass = useCallback(
    (input: {
      sedeId: string;
      canchaId: string;
      titulo: string;
      tipo: ClaseProgramada['tipo'];
      fecha: string;
      horaInicio: string;
      duracionMin: 60 | 90;
      precioPorCupo: number;
      cupoMax: number;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('clases', input.sedeId);
      if (!mod.ok) return mod;

      const inst =
        state.instructores.find((i) => i.usuarioId === state.currentUserId) ||
        state.instructores[0];
      const avail = isSlotAvailable(state, input.canchaId, input.fecha, input.horaInicio, input.duracionMin);
      if (!avail.available) return { ok: false, error: avail.reason };
      const instAvail = isInstructorAvailable(state, inst.id, input.fecha, input.horaInicio, input.duracionMin);
      if (!instAvail.available) return { ok: false, error: instAvail.reason };

      const newCl: ClaseProgramada = {
        id: `cl_${Date.now()}`,
        sedeId: input.sedeId,
        canchaId: input.canchaId,
        instructorId: inst.id,
        titulo: input.titulo,
        tipo: input.tipo,
        fecha: input.fecha,
        horaInicio: input.horaInicio,
        duracionMin: input.duracionMin,
        precioPorCupo: input.precioPorCupo,
        cupoMax: input.cupoMax,
        alumnosIds: [],
        asistenciaIds: [],
        estado: 'Abierta',
      };
      setState((prev) => ({ ...prev, clases: [newCl, ...prev.clases] }));
      showToast('Nueva clase programada en agenda');
      return { ok: true };
    },
    [state, requireModule, showToast]
  );

  const updateInstructorProfile = useCallback(
    (
      instructorId: string,
      patch: { precioBase?: number; especialidades?: string[]; horariosDisponibles?: string[] }
    ) => {
      setState((prev) => ({
        ...prev,
        instructores: prev.instructores.map((i) =>
          i.id === instructorId ? { ...i, ...patch } : i
        ),
      }));
      showToast('Perfil y disponibilidad de instructor actualizados');
    },
    [showToast]
  );

  // ---------- MATCHES & RANKING ----------

  const syncAchievements = useCallback((nextState: AppState, userId: string): AppState => {
    const user = nextState.usuarios.find((u) => u.id === userId);
    if (!user) return nextState;
    const unlocked = evaluateUserAchievements(
      nextState.logros,
      user,
      nextState.partidos,
      nextState.objetivos,
      nextState.equipamiento,
      nextState.clases
    );
    if (unlocked.length === 0) return nextState;
    const alerts = user.silenciarLogros
      ? []
      : unlocked.map((l) => ({
          id: `not_log_${Date.now()}_${l.codigo}`,
          usuarioId: userId,
          titulo: `Logro desbloqueado · ${l.titulo}`,
          mensaje: l.descripcion,
          categoria: 'Logro' as const,
          leida: false,
          fechaTexto: 'Ahora',
        }));
    return {
      ...nextState,
      logros: [...unlocked, ...nextState.logros],
      notificaciones: [...alerts, ...nextState.notificaciones],
    };
  }, []);

  const reportMatchResult = useCallback(
    (input: {
      sedeId: string;
      modalidad: 'Individual' | 'Dobles';
      tipo: 'Amistoso' | 'Competitivo';
      categoria: RankingCategory;
      rivalId?: string;
      partnerId?: string;
      rivalPartnerId?: string;
      rivalExternalName?: string;
      marcadorSets: string;
      ganadorEquipo: 'A' | 'B';
      superficie?: SurfaceType;
      duracionMin?: number;
      esExternoNoVerificado?: boolean;
      notaPrivada?: string;
      reservaVinculadaId?: string;
    }): { ok: boolean; error?: string } => {
      if (!input.esExternoNoVerificado) {
        const mod = requireModule('partidos_ranking', input.sedeId);
        if (!mod.ok) return mod;
      }

      if (input.reservaVinculadaId) {
        const dup = state.partidos.find(
          (p) => p.reservaVinculadaId === input.reservaVinculadaId && p.tipo === 'Competitivo'
        );
        if (dup) {
          return { ok: false, error: 'Ya existe un partido competitivo vinculado a esta reserva.' };
        }
      }

      const eqA = [state.currentUserId, ...(input.partnerId ? [input.partnerId] : [])];
      const eqB = input.rivalId
        ? [input.rivalId, ...(input.rivalPartnerId ? [input.rivalPartnerId] : [])]
        : [];

      const matchId = `match_${Date.now()}`;
      const newMatch: PartidoResultado = {
        id: matchId,
        sedeId: input.sedeId,
        fecha: '2026-11-26',
        modalidad: input.modalidad,
        tipo: input.esExternoNoVerificado ? 'Amistoso' : input.tipo,
        categoria: input.categoria,
        equipoAIds: eqA,
        equipoBIds: eqB,
        equipoBNombresExternos: input.rivalExternalName ? [input.rivalExternalName.trim()] : undefined,
        marcadorSets: input.marcadorSets,
        ganadorEquipo: input.ganadorEquipo,
        estado: input.esExternoNoVerificado ? 'Confirmado' : 'Pendiente',
        eloProcesado: false,
        reportadoPorId: state.currentUserId,
        superficie: input.superficie,
        duracionMin: input.duracionMin,
        esExternoNoVerificado: Boolean(input.esExternoNoVerificado),
        notaPrivada: input.notaPrivada,
        reservaVinculadaId: input.reservaVinculadaId,
      };

      setState((prev) => {
        const next: AppState = {
          ...prev,
          partidos: [newMatch, ...prev.partidos],
        };
        return input.esExternoNoVerificado ? syncAchievements(next, prev.currentUserId) : next;
      });
      showToast(
        input.esExternoNoVerificado
          ? 'Partido externo registrado en tu historial (no afecta el ranking oficial)'
          : 'Marcador registrado (pendiente de confirmación)'
      );
      return { ok: true };
    },
    [state.partidos, state.currentUserId, requireModule, syncAchievements, showToast]
  );

  const editMatchResult = useCallback(
    (
      matchId: string,
      patch: { marcadorSets?: string; superficie?: SurfaceType; duracionMin?: number; notaPrivada?: string }
    ) => {
      setState((prev) => ({
        ...prev,
        partidos: prev.partidos.map((m) => {
          if (m.id !== matchId) return m;
          const prevAudit = m.auditEdiciones || [];
          return {
            ...m,
            ...patch,
            auditEdiciones: [
              `2026-11-26 · Editado por ${currentUser.nombre}`,
              ...prevAudit,
            ],
          };
        }),
      }));
      showToast('Ficha técnica del partido actualizada');
    },
    [currentUser.nombre, showToast]
  );

  const confirmMatchResult = useCallback(
    (matchId: string) => {
      setState((prev) => {
        const match = prev.partidos.find((m) => m.id === matchId);
        if (!match) return prev;
        const confirmed = { ...match, estado: 'Confirmado' as const };
        const { updatedUsuarios, updatedPartido, applied } = applyConfirmedMatchResult(
          prev.usuarios,
          confirmed
        );
        let nextState: AppState = {
          ...prev,
          usuarios: updatedUsuarios,
          partidos: prev.partidos.map((m) => (m.id === matchId ? updatedPartido : m)),
          notificaciones: applied
            ? [
                {
                  id: `not_${Date.now()}`,
                  usuarioId: 'ALL',
                  titulo: 'Ranking Elo actualizado',
                  mensaje: `Resultado confirmado (${match.marcadorSets}). Ajuste aplicado una sola vez.`,
                  categoria: 'Ranking',
                  leida: false,
                  fechaTexto: 'Ahora',
                },
                ...prev.notificaciones,
              ]
            : prev.notificaciones,
        };
        for (const uid of [...match.equipoAIds, ...match.equipoBIds]) {
          nextState = syncAchievements(nextState, uid);
        }
        return nextState;
      });
      showToast('Resultado confirmado y ranking actualizado');
    },
    [syncAchievements, showToast]
  );

  const disputeMatchResult = useCallback(
    (matchId: string, motivo: string) => {
      setState((prev) => ({
        ...prev,
        partidos: prev.partidos.map((m) =>
          m.id === matchId
            ? { ...m, estado: 'Disputado', motivoDisputa: motivo || 'Discrepancia en el marcador' }
            : m
        ),
      }));
      showToast('Resultado marcado en disputa (no afecta ranking hasta resolverse)', 'info');
    },
    [showToast]
  );

  const resolveDisputedMatch = useCallback(
    (matchId: string, ganadorEquipo: 'A' | 'B') => {
      setState((prev) => {
        const match = prev.partidos.find((m) => m.id === matchId);
        if (!match) return prev;
        const resolved = { ...match, ganadorEquipo, estado: 'Confirmado' as const };
        const { updatedUsuarios, updatedPartido } = applyConfirmedMatchResult(
          prev.usuarios,
          resolved
        );
        return {
          ...prev,
          usuarios: updatedUsuarios,
          partidos: prev.partidos.map((m) => (m.id === matchId ? updatedPartido : m)),
          auditoria: [
            {
              id: `aud_${Date.now()}`,
              fecha: '2026-11-26 19:45',
              actor: currentUser.nombre,
              rol: currentUser.rol,
              accion: 'Disputa resuelta',
              detalle: `Partido ${match.id} confirmado con ganador Equipo ${ganadorEquipo}`,
              sedeId: match.sedeId,
            },
            ...prev.auditoria,
          ],
        };
      });
      showToast('Disputa resuelta y Elo aplicado');
    },
    [currentUser, showToast]
  );

  // ---------- ESSENTIAL: AGENDA, GOALS, EQUIPMENT ----------

  const addPersonalEvent = useCallback(
    (input: Omit<EventoPersonal, 'id' | 'usuarioId'>): { ok: boolean; error?: string } => {
      const mod = requireModule('mi_club');
      if (!mod.ok) return mod;
      const ev: EventoPersonal = {
        id: `ev_${Date.now()}`,
        usuarioId: state.currentUserId,
        ...input,
      };
      setState((prev) => ({
        ...prev,
        eventosPersonales: [ev, ...prev.eventosPersonales],
      }));
      showToast('Actividad añadida a tu agenda personal');
      return { ok: true };
    },
    [state.currentUserId, requireModule, showToast]
  );

  const deletePersonalEvent = useCallback(
    (eventId: string) => {
      setState((prev) => ({
        ...prev,
        eventosPersonales: prev.eventosPersonales.filter((e) => e.id !== eventId),
      }));
      showToast('Evento eliminado de tu agenda', 'info');
    },
    [showToast]
  );

  const createGoal = useCallback(
    (input: {
      titulo: string;
      tipo: ObjetivoDeportivo['tipo'];
      periodo: ObjetivoDeportivo['periodo'];
      meta: number;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('mi_club');
      if (!mod.ok) return mod;
      if (!input.titulo.trim() || input.meta <= 0) {
        return { ok: false, error: 'Ingresa un título y una meta mayor a 0.' };
      }
      const goal: ObjetivoDeportivo = {
        id: `obj_${Date.now()}`,
        usuarioId: state.currentUserId,
        titulo: input.titulo.trim(),
        tipo: input.tipo,
        periodo: input.periodo,
        meta: input.meta,
        estado: 'Activo',
        fechaInicio: '2026-11-01',
      };
      setState((prev) => ({
        ...prev,
        objetivos: [goal, ...prev.objetivos],
      }));
      showToast('Objetivo deportivo guardado');
      return { ok: true };
    },
    [state.currentUserId, requireModule, showToast]
  );

  const updateGoal = useCallback(
    (
      goalId: string,
      patch: { titulo: string; tipo: ObjetivoDeportivo['tipo']; periodo: ObjetivoDeportivo['periodo']; meta: number }
    ): { ok: boolean; error?: string } => {
      if (!patch.titulo.trim() || patch.meta <= 0) {
        return { ok: false, error: 'Ingresa un título y una meta mayor a 0.' };
      }
      setState((prev) => ({
        ...prev,
        objetivos: prev.objetivos.map((o) =>
          o.id === goalId
            ? {
                ...o,
                titulo: patch.titulo.trim(),
                tipo: patch.tipo,
                periodo: patch.periodo,
                meta: patch.meta,
              }
            : o
        ),
      }));
      showToast('Objetivo deportivo actualizado');
      return { ok: true };
    },
    [showToast]
  );

  const toggleGoalStatus = useCallback(
    (goalId: string, nextStatus: ObjetivoDeportivo['estado']) => {
      setState((prev) => {
        const next: AppState = {
          ...prev,
          objetivos: prev.objetivos.map((o) => (o.id === goalId ? { ...o, estado: nextStatus } : o)),
        };
        return nextStatus === 'Completado' ? syncAchievements(next, prev.currentUserId) : next;
      });
      showToast(`Objetivo marcado como ${nextStatus}`);
    },
    [syncAchievements, showToast]
  );

  const invitePartner = useCallback(
    (targetUserId: string, modalidad: Modality, mensaje?: string): { ok: boolean; error?: string } => {
      const target = state.usuarios.find((u) => u.id === targetUserId);
      if (!target) return { ok: false, error: 'Jugador no encontrado' };
      if (Boolean(currentUser.esMenor) !== Boolean(target.esMenor)) {
        return { ok: false, error: 'Protección de menores: invitaciones restringidas a tu misma categoría.' };
      }
      if (currentUser.bloqueadosIds?.includes(target.id) || target.bloqueadosIds?.includes(currentUser.id)) {
        return { ok: false, error: 'No puedes invitar a un usuario bloqueado.' };
      }
      if (target.perfilPublico === false || target.mostrarEnBuscador === false) {
        return { ok: false, error: 'Este jugador tiene restringido su perfil en el buscador.' };
      }
      setState((prev) => ({
        ...prev,
        notificaciones: [
          {
            id: `not_inv_${Date.now()}`,
            usuarioId: target.id,
            titulo: `Invitación a jugar (${modalidad}) de ${currentUser.nombre}`,
            mensaje:
              mensaje?.trim() ||
              `${currentUser.nombre} (${currentUser.nivel}) te invitó a coordinar un partido de ${modalidad} en ${activeSede.nombre}.`,
            categoria: 'Comunidad',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
      }));
      showToast(`Invitación enviada a ${target.nombre}`);
      return { ok: true };
    },
    [state.usuarios, currentUser, activeSede.nombre, showToast]
  );

  const addEquipment = useCallback(
    (input: Omit<Equipamiento, 'id' | 'usuarioId' | 'archivada' | 'mantenimientoHistorial'>): { ok: boolean; error?: string } => {
      const mod = requireModule('mi_club');
      if (!mod.ok) return mod;
      const eq: Equipamiento = {
        id: `eq_${Date.now()}`,
        usuarioId: state.currentUserId,
        ...input,
        mantenimientoHistorial: [
          { fecha: input.fechaEncordado, detalle: `Registro inicial (${input.tipoCuerda} · ${input.tensionValor} ${input.tensionUnidad})` },
        ],
      };
      setState((prev) => {
        const next: AppState = { ...prev, equipamiento: [eq, ...prev.equipamiento] };
        return syncAchievements(next, prev.currentUserId);
      });
      showToast(`${eq.marca} ${eq.modelo} registrada en Mi Equipamiento`);
      return { ok: true };
    },
    [state.currentUserId, requireModule, syncAchievements, showToast]
  );

  const logEquipmentHours = useCallback(
    (equipId: string, extraHours: number) => {
      if (extraHours <= 0) return;
      setState((prev) => {
        const target = prev.equipamiento.find((e) => e.id === equipId);
        if (!target) return prev;
        const nextHours = Number((target.horasUso + extraHours).toFixed(1));
        const reachedAlert = nextHours >= target.intervaloRevisionHoras && target.horasUso < target.intervaloRevisionHoras;
        return {
          ...prev,
          equipamiento: prev.equipamiento.map((e) =>
            e.id === equipId ? { ...e, horasUso: nextHours } : e
          ),
          notificaciones: reachedAlert
            ? [
                {
                  id: `not_eq_${Date.now()}`,
                  usuarioId: target.usuarioId,
                  titulo: `Revisión sugerida · ${target.marca} ${target.modelo}`,
                  mensaje: `Alcanzaste ${nextHours} h de uso (intervalo configurado: ${target.intervaloRevisionHoras} h).`,
                  categoria: 'Equipamiento',
                  leida: false,
                  fechaTexto: 'Ahora',
                },
                ...prev.notificaciones,
              ]
            : prev.notificaciones,
        };
      });
      showToast(`+${extraHours} h registradas en equipamiento`);
    },
    [showToast]
  );

  const addEquipmentMaintenance = useCallback(
    (equipId: string, detalle: string, costo?: number) => {
      setState((prev) => ({
        ...prev,
        equipamiento: prev.equipamiento.map((e) =>
          e.id === equipId
            ? {
                ...e,
                horasUso: 0,
                fechaEncordado: '2026-11-26',
                mantenimientoHistorial: [
                  { fecha: '2026-11-26', detalle, costo },
                  ...(e.mantenimientoHistorial || []),
                ],
              }
            : e
        ),
      }));
      showToast('Mantenimiento / encordado registrado (contador de horas reiniciado)');
    },
    [showToast]
  );

  const archiveEquipment = useCallback(
    (equipId: string) => {
      setState((prev) => ({
        ...prev,
        equipamiento: prev.equipamiento.map((e) =>
          e.id === equipId ? { ...e, archivada: !e.archivada } : e
        ),
      }));
      showToast('Estado de raqueta actualizado', 'info');
    },
    [showToast]
  );

  // ---------- SCOREBOARD E09 / P04 ----------

  const startScoreboard = useCallback(
    (input: {
      sedeId: string;
      modalidad: 'Individual' | 'Dobles';
      equipoANombre: string;
      equipoBNombre: string;
      equipoAId?: string;
      equipoBId?: string;
      mejorDeSets: 1 | 3;
      conTieBreak: boolean;
      superTieBreakUltimoSet: boolean;
    }): { ok: boolean; marcador?: MarcadorPartido; error?: string } => {
      const mod = requireModule('marcador_personal', input.sedeId);
      if (!mod.ok) return mod;

      const created = createMarcadorPartido({
        ...input,
        creadorId: state.currentUserId,
        restringidoMenores: Boolean(currentUser.esMenor),
      });
      setState((prev) => ({
        ...prev,
        marcadores: [created, ...prev.marcadores],
      }));
      showToast('Marcador de partido iniciado');
      return { ok: true, marcador: created };
    },
    [state.currentUserId, currentUser.esMenor, requireModule, showToast]
  );

  const scorePoint = useCallback((marcadorId: string, equipo: 'A' | 'B') => {
    setState((prev) => ({
      ...prev,
      marcadores: prev.marcadores.map((m) =>
        m.id === marcadorId ? applyPointToScoreboard(m, equipo) : m
      ),
    }));
  }, []);

  const undoScorePoint = useCallback((marcadorId: string) => {
    setState((prev) => ({
      ...prev,
      marcadores: prev.marcadores.map((m) =>
        m.id === marcadorId ? undoLastPointFromScoreboard(m) : m
      ),
    }));
  }, []);

  const togglePauseScoreboard = useCallback((marcadorId: string) => {
    setState((prev) => ({
      ...prev,
      marcadores: prev.marcadores.map((m) =>
        m.id === marcadorId && m.estado !== 'Finalizado'
          ? { ...m, estado: m.estado === 'Pausado' ? 'En curso' : 'Pausado' }
          : m
      ),
    }));
  }, []);

  const toggleLiveShareScoreboard = useCallback(
    (marcadorId: string): { ok: boolean; error?: string } => {
      const mod = requireModule('marcador_vivo');
      if (!mod.ok) return mod;
      const target = state.marcadores.find((m) => m.id === marcadorId);
      if (!target) return { ok: false, error: 'Marcador no encontrado' };
      if (target.restringidoMenores || currentUser.esMenor) {
        return { ok: false, error: 'Por protección de menores, el marcador en vivo público está deshabilitado.' };
      }
      setState((prev) => ({
        ...prev,
        marcadores: prev.marcadores.map((m) =>
          m.id === marcadorId
            ? {
                ...m,
                enVivoPublico: !m.enVivoPublico,
                enlaceDemoToken: m.enlaceDemoToken || `TCP-LIVE-${Math.floor(1000 + Math.random() * 8999)}`,
              }
            : m
        ),
      }));
      showToast('Estado de transmisión demo en vivo actualizado', 'info');
      return { ok: true };
    },
    [state.marcadores, currentUser.esMenor, requireModule, showToast]
  );

  const saveScoreboardAsMatch = useCallback(
    (marcadorId: string, tipo: 'Amistoso' | 'Competitivo'): { ok: boolean; error?: string } => {
      const target = state.marcadores.find((m) => m.id === marcadorId);
      if (!target) return { ok: false, error: 'Marcador no encontrado' };
      if (target.guardadoComoResultado) {
        return { ok: false, error: 'Este marcador ya fue guardado en tu historial.' };
      }

      const setsString = formatMarcadorSetsString(target);
      const ganador = target.ganadorEquipo || 'A';
      const externalOnly = !target.equipoBId;

      const res = reportMatchResult({
        sedeId: target.sedeId,
        modalidad: target.modalidad,
        tipo: externalOnly ? 'Amistoso' : tipo,
        categoria: currentUser.categoria,
        rivalId: target.equipoBId,
        rivalExternalName: externalOnly ? target.equipoBNombre : undefined,
        marcadorSets: setsString,
        ganadorEquipo: ganador,
        esExternoNoVerificado: externalOnly,
        duracionMin: Math.max(45, target.historialPuntos.length * 2),
        notaPrivada: 'Guardado desde Marcador en Cancha',
      });

      if (!res.ok) return res;
      setState((prev) => ({
        ...prev,
        marcadores: prev.marcadores.map((m) =>
          m.id === marcadorId ? { ...m, guardadoComoResultado: true } : m
        ),
      }));
      return { ok: true };
    },
    [state.marcadores, currentUser.categoria, reportMatchResult]
  );

  // ---------- PLUS P01–P03: COMPATIBILITY & CHALLENGES ----------

  const updateCompatibilityWeights = useCallback(
    (weights: Omit<PreferenciaCompatibilidad, 'usuarioId'>) => {
      const mod = requireModule('compatibilidad');
      if (!mod.ok) return;
      setState((prev) => {
        const exists = prev.preferenciasCompatibilidad.some((p) => p.usuarioId === prev.currentUserId);
        return {
          ...prev,
          preferenciasCompatibilidad: exists
            ? prev.preferenciasCompatibilidad.map((p) =>
                p.usuarioId === prev.currentUserId ? { ...p, ...weights } : p
              )
            : [{ usuarioId: prev.currentUserId, ...weights }, ...prev.preferenciasCompatibilidad],
        };
      });
      showToast('Ponderación de compatibilidad guardada');
    },
    [requireModule, showToast]
  );

  const sendChallenge = useCallback(
    (input: {
      retadoId: string;
      sedeId: string;
      modalidad: 'Individual' | 'Dobles';
      tipo: 'Competitivo' | 'Amistoso';
      reglas: string;
      fechaPropuesta: string;
      horaPropuesta: string;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('retos', input.sedeId);
      if (!mod.ok) return mod;

      const rival = state.usuarios.find((u) => u.id === input.retadoId);
      if (!rival) return { ok: false, error: 'Jugador no encontrado' };
      if (Boolean(currentUser.esMenor) !== Boolean(rival.esMenor)) {
        return { ok: false, error: 'Protección de menores: retos restringidos a la misma categoría.' };
      }
      if (currentUser.bloqueadosIds?.includes(rival.id) || rival.bloqueadosIds?.includes(currentUser.id)) {
        return { ok: false, error: 'No puedes retar a un usuario bloqueado.' };
      }

      const reto: RetoCompetitivo = {
        id: `reto_${Date.now()}`,
        retadorId: currentUser.id,
        retadoId: rival.id,
        sedeId: input.sedeId,
        modalidad: input.modalidad,
        tipo: input.tipo,
        reglas: input.reglas || 'Mejor de 3 sets',
        fechaPropuesta: input.fechaPropuesta,
        horaPropuesta: input.horaPropuesta,
        venceTexto: 'Vence en 24 h',
        estado: 'Enviado',
      };
      setState((prev) => ({
        ...prev,
        retos: [reto, ...prev.retos],
        notificaciones: [
          {
            id: `not_reto_${Date.now()}`,
            usuarioId: rival.id,
            titulo: `Nuevo reto de ${currentUser.nombre}`,
            mensaje: `${input.modalidad} (${input.tipo}) el ${input.fechaPropuesta} a las ${formatHour12(input.horaPropuesta)}.`,
            categoria: 'Reto',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
      }));
      showToast(`Reto enviado a ${rival.nombre}`);
      return { ok: true };
    },
    [state.usuarios, currentUser, requireModule, showToast]
  );

  const respondChallenge = useCallback(
    (retoId: string, accept: boolean): { ok: boolean; error?: string } => {
      const reto = state.retos.find((r) => r.id === retoId);
      if (!reto) return { ok: false, error: 'Reto no encontrado' };
      const mod = requireModule('retos', reto.sedeId);
      if (!mod.ok) return mod;

      setState((prev) => ({
        ...prev,
        retos: prev.retos.map((r) =>
          r.id === retoId
            ? {
                ...r,
                estado: accept ? 'Aceptado' : 'Rechazado',
                venceTexto: accept ? 'Listo para jugar' : 'Rechazado',
              }
            : r
        ),
      }));
      showToast(accept ? 'Reto aceptado · Pueden reservar cancha o jugar y reportar' : 'Reto rechazado', 'info');
      return { ok: true };
    },
    [state.retos, requireModule, showToast]
  );

  const completeChallengeMatch = useCallback(
    (retoId: string, marcadorSets: string, ganadorEquipo: 'A' | 'B'): { ok: boolean; error?: string } => {
      const reto = state.retos.find((r) => r.id === retoId);
      if (!reto) return { ok: false, error: 'Reto no encontrado' };
      if (reto.partidoId || reto.estado === 'Finalizado') {
        return { ok: false, error: 'Este reto ya registró su resultado una vez.' };
      }

      const mod = requireModule('retos', reto.sedeId);
      if (!mod.ok) return mod;

      const matchId = `match_reto_${Date.now()}`;
      const matchObj: PartidoResultado = {
        id: matchId,
        sedeId: reto.sedeId,
        fecha: reto.fechaPropuesta,
        modalidad: reto.modalidad === 'Dobles' ? 'Dobles' : 'Individual',
        tipo: reto.tipo,
        categoria: currentUser.categoria,
        equipoAIds: [reto.retadorId],
        equipoBIds: [reto.retadoId],
        marcadorSets,
        ganadorEquipo,
        estado: 'Confirmado',
        eloProcesado: false,
        reportadoPorId: currentUser.id,
        retoId: reto.id,
        superficie: 'Dura (Hard Court)',
        duracionMin: 90,
      };

      setState((prev) => {
        const { updatedUsuarios, updatedPartido } = applyConfirmedMatchResult(prev.usuarios, matchObj);
        return {
          ...prev,
          usuarios: updatedUsuarios,
          partidos: [updatedPartido, ...prev.partidos],
          retos: prev.retos.map((r) =>
            r.id === retoId
              ? { ...r, estado: 'Finalizado', partidoId: matchId, venceTexto: 'Finalizado' }
              : r
          ),
        };
      });
      showToast('Reto finalizado y resultado aplicado al ranking');
      return { ok: true };
    },
    [state.retos, currentUser, requireModule, showToast]
  );

  // ---------- PLUS P07–P11: TOURNAMENTS, LEAGUES, ACADEMY, COACH, ACTUALIDAD ----------

  const createTournament = useCallback(
    (input: {
      sedeId: string;
      nombre: string;
      categoria: RankingCategory;
      modalidad: 'Individual' | 'Dobles';
      formato: Torneo['formato'];
      fechaInicio: string;
      cupoMax: number;
      tarifaDemo: number;
      reglas: string;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('torneos', input.sedeId);
      if (!mod.ok) return mod;
      const tor: Torneo = {
        id: `tor_${Date.now()}`,
        sedeId: input.sedeId,
        nombre: input.nombre.trim(),
        categoria: input.categoria,
        modalidad: input.modalidad,
        formato: input.formato,
        fechaInicio: input.fechaInicio,
        cupoMax: input.cupoMax,
        tarifaDemo: input.tarifaDemo,
        reglas: input.reglas,
        estado: 'Abierto',
        inscritosIds: [],
        listaEsperaIds: [],
        cabezasSerieIds: [],
        partidos: [],
      };
      setState((prev) => ({ ...prev, torneos: [tor, ...prev.torneos] }));
      showToast(`Torneo "${tor.nombre}" creado`);
      return { ok: true };
    },
    [requireModule, showToast]
  );

  const registerInTournament = useCallback(
    (torneoId: string): { ok: boolean; message: string } => {
      const tor = state.torneos.find((t) => t.id === torneoId);
      if (!tor) return { ok: false, message: 'Torneo no encontrado' };
      const mod = requireModule('torneos', tor.sedeId);
      if (!mod.ok) return { ok: false, message: mod.error };

      if (tor.inscritosIds.includes(state.currentUserId) || tor.listaEsperaIds.includes(state.currentUserId)) {
        return { ok: false, message: 'Ya estás inscrito o en lista de espera en este torneo.' };
      }

      const full = tor.inscritosIds.length >= tor.cupoMax;
      setState((prev) => ({
        ...prev,
        torneos: prev.torneos.map((t) =>
          t.id !== torneoId
            ? t
            : full
              ? { ...t, listaEsperaIds: [...t.listaEsperaIds, prev.currentUserId] }
              : { ...t, inscritosIds: [...t.inscritosIds, prev.currentUserId] }
        ),
      }));
      const msg = full
        ? 'Cupo lleno: agregado a lista de espera del torneo.'
        : 'Inscripción al torneo confirmada (demo).';
      showToast(msg, full ? 'info' : 'success');
      return { ok: true, message: msg };
    },
    [state.torneos, state.currentUserId, requireModule, showToast]
  );

  const generateDrawForTournament = useCallback(
    (torneoId: string): { ok: boolean; error?: string } => {
      const tor = state.torneos.find((t) => t.id === torneoId);
      if (!tor) return { ok: false, error: 'Torneo no encontrado' };
      const mod = requireModule('torneos', tor.sedeId);
      if (!mod.ok) return mod;

      const sedeCourts = state.canchas.filter((c) => c.sedeId === tor.sedeId).map((c) => c.id);
      const draw = generateTournamentDraw(tor, sedeCourts);
      if (!draw.ok || !draw.partidos) {
        return { ok: false, error: draw.error || 'No se pudo generar el cuadro' };
      }
      setState((prev) => ({
        ...prev,
        torneos: prev.torneos.map((t) =>
          t.id === torneoId ? { ...t, estado: 'En curso', partidos: draw.partidos! } : t
        ),
      }));
      showToast('Cuadro y horarios generados');
      return { ok: true };
    },
    [state.torneos, state.canchas, requireModule, showToast]
  );

  const reportTournamentResult = useCallback(
    (
      torneoId: string,
      partidoTorneoId: string,
      ganadorId: string,
      marcadorSets: string
    ): { ok: boolean; error?: string } => {
      const tor = state.torneos.find((t) => t.id === torneoId);
      if (!tor) return { ok: false, error: 'Torneo no encontrado' };
      const mod = requireModule('torneos', tor.sedeId);
      if (!mod.ok) return mod;

      const tp = tor.partidos.find((p) => p.id === partidoTorneoId);
      if (!tp || !tp.jugadorAId || !tp.jugadorBId) {
        return { ok: false, error: 'Este cruce aún no tiene ambos jugadores definidos.' };
      }
      if (tp.estado === 'Finalizado' || tp.partidoResultadoId) {
        return { ok: false, error: 'Este cruce de torneo ya fue reportado.' };
      }

      const updatedTor = advanceTournamentMatch(tor, partidoTorneoId, ganadorId, marcadorSets);
      const resId = `match_tor_${Date.now()}`;
      const ganadorEquipo: 'A' | 'B' = ganadorId === tp.jugadorAId ? 'A' : 'B';

      const newMatch: PartidoResultado = {
        id: resId,
        sedeId: tor.sedeId,
        fecha: tp.fecha || tor.fechaInicio,
        modalidad: tor.modalidad,
        tipo: 'Competitivo',
        categoria: tor.categoria,
        equipoAIds: [tp.jugadorAId],
        equipoBIds: [tp.jugadorBId],
        marcadorSets,
        ganadorEquipo,
        estado: 'Confirmado',
        eloProcesado: false,
        reportadoPorId: state.currentUserId,
        torneoId: tor.id,
        superficie: 'Dura (Hard Court)',
        duracionMin: 85,
      };

      setState((prev) => {
        const { updatedUsuarios, updatedPartido } = applyConfirmedMatchResult(prev.usuarios, newMatch);
        return {
          ...prev,
          usuarios: updatedUsuarios,
          partidos: [updatedPartido, ...prev.partidos],
          torneos: prev.torneos.map((t) =>
            t.id === torneoId
              ? {
                  ...updatedTor,
                  partidos: updatedTor.partidos.map((p) =>
                    p.id === partidoTorneoId ? { ...p, partidoResultadoId: resId } : p
                  ),
                }
              : t
          ),
        };
      });
      showToast('Resultado registrado y ganador avanzado a la siguiente ronda');
      return { ok: true };
    },
    [state.torneos, state.currentUserId, requireModule, showToast]
  );

  const recordLeagueMatchResult = useCallback(
    (ligaId: string, ganadorId: string, perdedorId: string, marcador: string): { ok: boolean; error?: string } => {
      const liga = state.ligas.find((l) => l.id === ligaId);
      if (!liga) return { ok: false, error: 'Liga no encontrada' };
      const mod = requireModule('ligas');
      if (!mod.ok) return mod;

      if (ganadorId === perdedorId) return { ok: false, error: 'Selecciona dos jugadores distintos.' };
      const matchKey = `${ligaId}_${ganadorId}_${perdedorId}_${marcador}`;
      if (liga.partidosProcesadosIds.includes(matchKey)) {
        return { ok: false, error: 'Este partido de liga ya fue contabilizado.' };
      }

      setState((prev) => ({
        ...prev,
        ligas: prev.ligas.map((l) => {
          if (l.id !== ligaId) return l;
          const updatedPos = l.posiciones.map((pos) => {
            if (pos.usuarioId === ganadorId) {
              return {
                ...pos,
                puntos: pos.puntos + (l.tipo === 'Ladder' ? 12 : 3),
                jugados: pos.jugados + 1,
                ganados: pos.ganados + 1,
              };
            }
            if (pos.usuarioId === perdedorId) {
              return {
                ...pos,
                puntos: pos.puntos + 1,
                jugados: pos.jugados + 1,
                perdidos: pos.perdidos + 1,
              };
            }
            return pos;
          });
          updatedPos.sort((a, b) => b.puntos - a.puntos || b.ganados - a.ganados);
          const reindexed = updatedPos.map((p, idx) => ({ ...p, posicion: idx + 1 }));
          return {
            ...l,
            posiciones: reindexed,
            partidosProcesadosIds: [...l.partidosProcesadosIds, matchKey],
          };
        }),
      }));
      showToast('Tabla de posiciones actualizada (separada del rating Elo)');
      return { ok: true };
    },
    [state.ligas, requireModule, showToast]
  );

  const toggleDrillCompletion = useCallback(
    (planId: string, ejercicioId: string) => {
      const mod = requireModule('academia');
      if (!mod.ok) return;
      setState((prev) => ({
        ...prev,
        planesAcademia: prev.planesAcademia.map((pl) =>
          pl.id !== planId
            ? pl
            : {
                ...pl,
                actualizadoEn: '2026-11-26',
                ejercicios: pl.ejercicios.map((ej) =>
                  ej.id === ejercicioId ? { ...ej, completado: !ej.completado } : ej
                ),
              }
        ),
      }));
    },
    [requireModule]
  );

  const assignAcademyDrill = useCallback(
    (planId: string, nombre: string, foco: string, duracionMin: number) => {
      const mod = requireModule('academia');
      if (!mod.ok) return;
      if (!nombre.trim()) return;
      setState((prev) => ({
        ...prev,
        planesAcademia: prev.planesAcademia.map((pl) =>
          pl.id !== planId
            ? pl
            : {
                ...pl,
                actualizadoEn: '2026-11-26',
                ejercicios: [
                  ...pl.ejercicios,
                  {
                    id: `ej_${Date.now()}`,
                    nombre: nombre.trim(),
                    foco: foco || 'Técnica general',
                    duracionMin,
                    completado: false,
                  },
                ],
              }
        ),
      }));
      showToast('Ejercicio asignado en Academia Digital');
    },
    [requireModule, showToast]
  );

  const updateAcademyFeedback = useCallback(
    (planId: string, retroalimentacion: string) => {
      const mod = requireModule('academia');
      if (!mod.ok) return;
      setState((prev) => ({
        ...prev,
        planesAcademia: prev.planesAcademia.map((pl) =>
          pl.id === planId ? { ...pl, retroalimentacion, actualizadoEn: '2026-11-26' } : pl
        ),
      }));
      showToast('Retroalimentación guardada para el alumno');
    },
    [requireModule, showToast]
  );

  const toggleCoachRule = useCallback(
    (ruleId: string) => {
      setState((prev) => ({
        ...prev,
        reglasCoach: prev.reglasCoach.map((r) =>
          r.id === ruleId ? { ...r, activa: !r.activa } : r
        ),
      }));
      showToast('Regla de Tennis Coach actualizada', 'info');
    },
    [showToast]
  );

  const toggleFavoritePro = useCallback(
    (name: string) => {
      const mod = requireModule('actualidad');
      if (!mod.ok) return;
      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) => {
          if (u.id !== prev.currentUserId) return u;
          const cur = u.favoritosPro || [];
          const exists = cur.includes(name);
          return {
            ...u,
            favoritosPro: exists ? cur.filter((x) => x !== name) : [...cur, name],
          };
        }),
      }));
    },
    [requireModule]
  );

  // ---------- PLUS P12: FEED & SOCIAL ----------

  const createFeedPost = useCallback(
    (input: {
      texto: string;
      visibilidad: PublicacionFeed['visibilidad'];
      fotoUrl?: string;
      partidoVinculadoId?: string;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('comunidad_plus');
      if (!mod.ok) return mod;
      if (currentUser.esMenor) {
        return { ok: false, error: 'Las cuentas Junior tienen publicación social abierta restringida.' };
      }
      const text = input.texto.trim();
      if (!text || text.length > 280) {
        return { ok: false, error: 'Escribe un texto entre 1 y 280 caracteres.' };
      }

      const post: PublicacionFeed = {
        id: `post_${Date.now()}`,
        autorId: currentUser.id,
        sedeId: state.activeSedeId,
        texto: text,
        fotoUrl: input.fotoUrl,
        partidoVinculadoId: input.partidoVinculadoId,
        visibilidad: input.visibilidad,
        reaccionesIds: [],
        comentarios: [],
        reportadaPorIds: [],
        fechaTexto: 'Ahora',
      };
      setState((prev) => ({
        ...prev,
        publicacionesFeed: [post, ...prev.publicacionesFeed],
      }));
      showToast('Publicación compartida en el Muro');
      return { ok: true };
    },
    [currentUser.esMenor, currentUser.id, state.activeSedeId, requireModule, showToast]
  );

  const togglePostReaction = useCallback(
    (postId: string) => {
      const mod = requireModule('comunidad_plus');
      if (!mod.ok) return;
      setState((prev) => ({
        ...prev,
        publicacionesFeed: prev.publicacionesFeed.map((p) => {
          if (p.id !== postId) return p;
          const has = p.reaccionesIds.includes(prev.currentUserId);
          return {
            ...p,
            reaccionesIds: has
              ? p.reaccionesIds.filter((id) => id !== prev.currentUserId)
              : [...p.reaccionesIds, prev.currentUserId],
          };
        }),
      }));
    },
    [requireModule]
  );

  const addPostComment = useCallback(
    (postId: string, texto: string) => {
      const mod = requireModule('comunidad_plus');
      if (!mod.ok) return;
      if (currentUser.esMenor) {
        showToast('Comentarios públicos restringidos para cuentas Junior', 'error');
        return;
      }
      if (!texto.trim()) return;
      setState((prev) => ({
        ...prev,
        publicacionesFeed: prev.publicacionesFeed.map((p) =>
          p.id !== postId
            ? p
            : {
                ...p,
                comentarios: [
                  ...p.comentarios,
                  {
                    id: `com_${Date.now()}`,
                    autorId: prev.currentUserId,
                    texto: texto.trim().slice(0, 180),
                    fechaTexto: 'Ahora',
                  },
                ],
              }
        ),
      }));
    },
    [currentUser.esMenor, requireModule, showToast]
  );

  const reportFeedPost = useCallback(
    (postId: string) => {
      setState((prev) => ({
        ...prev,
        publicacionesFeed: prev.publicacionesFeed.map((p) =>
          p.id === postId && !p.reportadaPorIds.includes(prev.currentUserId)
            ? { ...p, reportadaPorIds: [...p.reportadaPorIds, prev.currentUserId] }
            : p
        ),
      }));
      showToast('Publicación reportada para revisión administrativa', 'info');
    },
    [showToast]
  );

  const moderateFeedPost = useCallback(
    (postId: string, hide: boolean) => {
      setState((prev) => ({
        ...prev,
        publicacionesFeed: prev.publicacionesFeed.map((p) =>
          p.id === postId ? { ...p, ocultaPorModeracion: hide } : p
        ),
      }));
      showToast(hide ? 'Publicación ocultada por moderación' : 'Publicación restaurada', 'info');
    },
    [showToast]
  );

  const toggleFollowUser = useCallback(
    (targetId: string) => {
      if (targetId === currentUser.id) return;
      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) => {
          if (u.id === prev.currentUserId) {
            const cur = u.siguiendoIds || [];
            const exists = cur.includes(targetId);
            return {
              ...u,
              siguiendoIds: exists ? cur.filter((id) => id !== targetId) : [...cur, targetId],
            };
          }
          if (u.id === targetId) {
            const cur = u.seguidoresIds || [];
            const exists = cur.includes(prev.currentUserId);
            return {
              ...u,
              seguidoresIds: exists
                ? cur.filter((id) => id !== prev.currentUserId)
                : [...cur, prev.currentUserId],
            };
          }
          return u;
        }),
      }));
    },
    [currentUser.id]
  );

  const toggleBlockUser = useCallback(
    (targetId: string) => {
      if (targetId === currentUser.id) return;
      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) => {
          if (u.id !== prev.currentUserId) return u;
          const cur = u.bloqueadosIds || [];
          const exists = cur.includes(targetId);
          return {
            ...u,
            bloqueadosIds: exists ? cur.filter((id) => id !== targetId) : [...cur, targetId],
          };
        }),
      }));
      showToast('Lista de usuarios bloqueados actualizada', 'info');
    },
    [currentUser.id, showToast]
  );

  // ---------- PLUS P13–P17: MEMBERSHIPS, WALLET, LOYALTY, MARKETPLACE, SHOP, SERVICES, SPONSORS ----------

  const activateMembership = useCallback(
    (planId: string, dependientesNombres: string[] = []): { ok: boolean; error?: string } => {
      const mod = requireModule('membresias');
      if (!mod.ok) return mod;
      const plan = state.membresiaPlanes.find((p) => p.id === planId);
      if (!plan) return { ok: false, error: 'Plan no encontrado' };

      const newId = `mem_${Date.now()}`;
      setState((prev) => ({
        ...prev,
        membresiasUsuario: [
          {
            id: newId,
            usuarioId: prev.currentUserId,
            planId: plan.id,
            estado: 'Activa',
            vigenciaHasta: '2027-01-31',
            invitadosRestantes: plan.pasesInvitadoMes,
            dependientesNombres,
          },
          ...prev.membresiasUsuario.map((m) =>
            m.usuarioId === prev.currentUserId && m.estado === 'Activa'
              ? { ...m, estado: 'Suspendida' as const }
              : m
          ),
        ],
        usuarios: prev.usuarios.map((u) =>
          u.id === prev.currentUserId ? { ...u, membresiaActivaId: newId } : u
        ),
      }));
      showToast(`Membresía "${plan.nombre}" activada (${plan.descuentoReservaPct}% dcto en reservas)`);
      return { ok: true };
    },
    [state.membresiaPlanes, requireModule, showToast]
  );

  const purchaseClassBundle = useCallback(
    (paquete: BonoClase['paquete']): { ok: boolean; error?: string } => {
      const mod = requireModule('membresias');
      if (!mod.ok) return mod;
      const bono: BonoClase = {
        id: `bono_${Date.now()}`,
        usuarioId: state.currentUserId,
        paquete,
        sesionesTotales: paquete,
        sesionesUsadas: 0,
        estado: 'Activo',
        fechaCompra: '2026-11-26',
      };
      setState((prev) => ({ ...prev, bonosClase: [bono, ...prev.bonosClase] }));
      showToast(`Bono de ${paquete} clases activado (demo)`);
      return { ok: true };
    },
    [state.currentUserId, requireModule, showToast]
  );

  const topUpDemoWallet = useCallback(
    (monto: number): { ok: boolean; error?: string } => {
      const mod = requireModule('monedero');
      if (!mod.ok) return mod;
      if (!Number.isFinite(monto) || monto <= 0 || monto > 500) {
        return { ok: false, error: 'Ingresa un monto demo entre B/. 1 y B/. 500.' };
      }
      setState((prev) => ({
        ...prev,
        movimientosCredito: [
          {
            id: `mc_${Date.now()}`,
            usuarioId: prev.currentUserId,
            tipo: 'Recarga demo',
            monto: Number(monto.toFixed(2)),
            concepto: 'Recarga de saldo de demostración (sin dinero real)',
            fecha: '2026-11-26',
          },
          ...prev.movimientosCredito,
        ],
      }));
      showToast(`+B/. ${monto.toFixed(2)} agregados al Monedero Demo`);
      return { ok: true };
    },
    [requireModule, showToast]
  );

  const redeemPointsBenefit = useCallback(
    (
      beneficioId: string,
      titulo: string,
      costoPuntos: number
    ): { ok: boolean; codigo?: string; error?: string } => {
      const mod = requireModule('monedero');
      if (!mod.ok) return mod;
      const pts = computeLoyaltyPoints(state.movimientosPuntos, state.currentUserId);
      if (pts < costoPuntos) {
        return { ok: false, error: `Te faltan ${costoPuntos - pts} pts para canjear este beneficio.` };
      }
      const already = state.canjesBeneficio.find(
        (c) => c.usuarioId === state.currentUserId && c.beneficioId === beneficioId && !c.usado
      );
      if (already) {
        return { ok: false, error: `Ya tienes un cupón activo para este beneficio (${already.codigo}).` };
      }

      const codigo = `CANJE-${Math.floor(1000 + Math.random() * 8999)}`;
      setState((prev) => ({
        ...prev,
        movimientosPuntos: [
          {
            id: `mp_canje_${Date.now()}`,
            usuarioId: prev.currentUserId,
            puntos: -costoPuntos,
            concepto: `Canje: ${titulo} (${codigo})`,
            fecha: '2026-11-26',
            expira: '2026-12-31',
          },
          ...prev.movimientosPuntos,
        ],
        canjesBeneficio: [
          {
            id: `cb_${Date.now()}`,
            usuarioId: prev.currentUserId,
            beneficioId,
            titulo,
            costoPuntos,
            codigo,
            canjeadoEn: '2026-11-26',
            usado: false,
          },
          ...prev.canjesBeneficio,
        ],
      }));
      showToast(`Beneficio canjeado · Código ${codigo}`);
      return { ok: true, codigo };
    },
    [state.movimientosPuntos, state.currentUserId, state.canjesBeneficio, requireModule, showToast]
  );

  const createMarketplaceAd = useCallback(
    (input: {
      sedeId: string;
      titulo: string;
      categoria: AnuncioMarketplace['categoria'];
      modalidad: AnuncioMarketplace['modalidad'];
      precio: number;
      estadoArticulo: string;
      descripcion: string;
    }): { ok: boolean; error?: string } => {
      const mod = requireModule('marketplace', input.sedeId);
      if (!mod.ok) return mod;
      if (currentUser.esMenor) {
        return { ok: false, error: 'Las cuentas Junior no pueden publicar anuncios de compraventa.' };
      }
      if (!input.titulo.trim() || input.precio < 0) {
        return { ok: false, error: 'Completa el título y un monto válido.' };
      }
      const ad: AnuncioMarketplace = {
        id: `mkt_${Date.now()}`,
        vendedorId: currentUser.id,
        sedeId: input.sedeId,
        titulo: input.titulo.trim(),
        categoria: input.categoria,
        modalidad: input.modalidad,
        precio: input.precio,
        estadoArticulo: input.estadoArticulo,
        descripcion: input.descripcion.trim(),
        fotoUrl: '/assets/photos/fondos/fondo_01.webp',
        favoritosIds: [],
        estadoPublicacion: 'Activo',
        reportadoPorIds: [],
        mensajesContacto: [],
      };
      setState((prev) => ({
        ...prev,
        anunciosMarketplace: [ad, ...prev.anunciosMarketplace],
      }));
      showToast('Anuncio publicado en Marketplace (solo entrega en sede)');
      return { ok: true };
    },
    [currentUser.esMenor, currentUser.id, requireModule, showToast]
  );

  const toggleMarketplaceFavorite = useCallback(
    (anuncioId: string) => {
      const mod = requireModule('marketplace');
      if (!mod.ok) return;
      setState((prev) => ({
        ...prev,
        anunciosMarketplace: prev.anunciosMarketplace.map((a) => {
          if (a.id !== anuncioId) return a;
          const has = a.favoritosIds.includes(prev.currentUserId);
          return {
            ...a,
            favoritosIds: has
              ? a.favoritosIds.filter((id) => id !== prev.currentUserId)
              : [...a.favoritosIds, prev.currentUserId],
          };
        }),
      }));
    },
    [requireModule]
  );

  const contactMarketplaceSeller = useCallback(
    (anuncioId: string, texto: string): { ok: boolean; error?: string } => {
      const mod = requireModule('marketplace');
      if (!mod.ok) return mod;
      if (currentUser.esMenor) {
        return { ok: false, error: 'Cuentas Junior no pueden iniciar chats en Marketplace.' };
      }
      if (!texto.trim()) return { ok: false, error: 'Escribe un mensaje.' };
      setState((prev) => ({
        ...prev,
        anunciosMarketplace: prev.anunciosMarketplace.map((a) =>
          a.id !== anuncioId
            ? a
            : {
                ...a,
                mensajesContacto: [
                  ...a.mensajesContacto,
                  {
                    id: `mc_chat_${Date.now()}`,
                    autorId: prev.currentUserId,
                    texto: texto.trim(),
                    hora: 'Ahora',
                  },
                ],
              }
        ),
      }));
      showToast('Mensaje enviado de forma interna (sin exponer teléfonos)');
      return { ok: true };
    },
    [currentUser.esMenor, requireModule, showToast]
  );

  const reportMarketplaceAd = useCallback(
    (anuncioId: string) => {
      setState((prev) => ({
        ...prev,
        anunciosMarketplace: prev.anunciosMarketplace.map((a) =>
          a.id === anuncioId && !a.reportadoPorIds.includes(prev.currentUserId)
            ? { ...a, reportadoPorIds: [...a.reportadoPorIds, prev.currentUserId] }
            : a
        ),
      }));
      showToast('Anuncio reportado al administrador del club', 'info');
    },
    [showToast]
  );

  const moderateMarketplaceAd = useCallback(
    (anuncioId: string, status: AnuncioMarketplace['estadoPublicacion']) => {
      setState((prev) => ({
        ...prev,
        anunciosMarketplace: prev.anunciosMarketplace.map((a) =>
          a.id === anuncioId ? { ...a, estadoPublicacion: status } : a
        ),
      }));
      showToast(`Anuncio marcado como ${status}`, 'info');
    },
    [showToast]
  );

  const placeShopOrder = useCallback(
    (sedeId: string, productoId: string, variante: string, cantidad: number): { ok: boolean; error?: string } => {
      const mod = requireModule('marketplace', sedeId);
      if (!mod.ok) return mod;
      const prod = state.productosTienda.find((p) => p.id === productoId);
      if (!prod) return { ok: false, error: 'Producto no encontrado' };
      if (cantidad <= 0 || prod.stock < cantidad) {
        return { ok: false, error: `Stock insuficiente (disponible: ${prod.stock}).` };
      }

      const subtotal = Number((prod.precio * cantidad).toFixed(2));
      setState((prev) => ({
        ...prev,
        productosTienda: prev.productosTienda.map((p) =>
          p.id === productoId ? { ...p, stock: Math.max(0, p.stock - cantidad) } : p
        ),
        pedidosTienda: [
          {
            id: `ped_t_${Date.now()}`,
            usuarioId: prev.currentUserId,
            sedeId,
            items: [{ productoId: prod.id, nombre: prod.nombre, variante, cantidad, subtotal }],
            total: subtotal,
            estado: 'Confirmado (Demo)',
            fecha: '2026-11-26',
          },
          ...prev.pedidosTienda,
        ],
      }));
      showToast(`Pedido confirmado en Pro Shop (${prod.nombre} x${cantidad})`);
      return { ok: true };
    },
    [state.productosTienda, requireModule, showToast]
  );

  const rentClubResource = useCallback(
    (recursoId: string, fecha: string, horaInicio: string, cantidad: number): { ok: boolean; error?: string } => {
      const recurso = state.recursosAlquiler.find((r) => r.id === recursoId);
      if (!recurso) return { ok: false, error: 'Recurso no encontrado' };
      const mod = requireModule('servicios_club', recurso.sedeId);
      if (!mod.ok) return mod;

      const available = getAvailableRentalStock(state, recursoId, fecha, horaInicio);
      if (cantidad <= 0 || available < cantidad) {
        return {
          ok: false,
          error: `Sin unidades suficientes en ese horario (disponibles: ${available}).`,
        };
      }
      const total = Number((recurso.precioHora * cantidad).toFixed(2));
      setState((prev) => ({
        ...prev,
        reservasAlquiler: [
          {
            id: `ralq_${Date.now()}`,
            recursoId,
            sedeId: recurso.sedeId,
            usuarioId: prev.currentUserId,
            fecha,
            horaInicio,
            cantidad,
            total,
            estado: 'Reservado',
          },
          ...prev.reservasAlquiler,
        ],
      }));
      showToast(`Alquiler reservado: ${recurso.nombre} (${formatHour12(horaInicio)})`);
      return { ok: true };
    },
    [state, requireModule, showToast]
  );

  const returnClubRental = useCallback(
    (reservaAlquilerId: string) => {
      setState((prev) => ({
        ...prev,
        reservasAlquiler: prev.reservasAlquiler.map((r) =>
          r.id === reservaAlquilerId ? { ...r, estado: 'Devuelto' } : r
        ),
      }));
      showToast('Recurso marcado como devuelto (stock liberado)');
    },
    [showToast]
  );

  const placeCafeteriaOrder = useCallback(
    (sedeId: string, itemId: string, cantidad: number): { ok: boolean; error?: string } => {
      const mod = requireModule('servicios_club', sedeId);
      if (!mod.ok) return mod;
      const item = state.itemsCafeteria.find((i) => i.id === itemId && i.disponible);
      if (!item) return { ok: false, error: 'Producto no disponible en cafetería' };

      const subtotal = Number((item.precio * cantidad).toFixed(2));
      setState((prev) => ({
        ...prev,
        pedidosCafeteria: [
          {
            id: `caf_ped_${Date.now()}`,
            sedeId,
            usuarioId: prev.currentUserId,
            items: [{ itemId: item.id, nombre: item.nombre, cantidad, subtotal }],
            total: subtotal,
            estado: 'En preparación (Demo)',
            fecha: '2026-11-26',
          },
          ...prev.pedidosCafeteria,
        ],
      }));
      showToast(`Pedido en Cafetería enviado (${item.nombre})`);
      return { ok: true };
    },
    [state.itemsCafeteria, requireModule, showToast]
  );

  const toggleSponsorCampaign = useCallback((campId: string) => {
    setState((prev) => ({
      ...prev,
      campanasPatrocinio: prev.campanasPatrocinio.map((c) =>
        c.id === campId ? { ...c, activa: !c.activa } : c
      ),
    }));
  }, []);

  const recordCampaignClick = useCallback(
    (campId: string) => {
      if (currentUser.esMenor) return;
      setState((prev) => ({
        ...prev,
        campanasPatrocinio: prev.campanasPatrocinio.map((c) =>
          c.id === campId ? { ...c, clics: c.clics + 1 } : c
        ),
      }));
      showToast('Enlace informativo de patrocinador (entorno demo)', 'info');
    },
    [currentUser.esMenor, showToast]
  );

  const recordCampaignDismiss = useCallback((campId: string) => {
    setState((prev) => ({
      ...prev,
      campanasPatrocinio: prev.campanasPatrocinio.map((c) =>
        c.id === campId ? { ...c, cierres: (c.cierres ?? 0) + 1 } : c
      ),
    }));
  }, []);

  // ---------- ADMIN / SUPERADMIN / MODULE CONFIG ----------

  const reportMaintenance = useCallback(
    (input: {
      sedeId: string;
      canchaId: string;
      titulo: string;
      detalle: string;
      prioridad: IncidenciaMantenimiento['prioridad'];
      bloquearCancha: boolean;
    }) => {
      setState((prev) => ({
        ...prev,
        incidencias: [
          {
            id: `inc_${Date.now()}`,
            sedeId: input.sedeId,
            canchaId: input.canchaId,
            titulo: input.titulo,
            detalle: input.detalle,
            prioridad: input.prioridad,
            estado: 'Abierta',
            creadaEn: '2026-11-26',
          },
          ...prev.incidencias,
        ],
        canchas: input.bloquearCancha
          ? prev.canchas.map((c) =>
              c.id === input.canchaId
                ? { ...c, estado: 'Mantenimiento', motivoBloqueo: input.titulo }
                : c
            )
          : prev.canchas,
      }));
      showToast('Incidencia de mantenimiento registrada');
    },
    [showToast]
  );

  const resolveMaintenance = useCallback(
    (incId: string) => {
      setState((prev) => {
        const inc = prev.incidencias.find((i) => i.id === incId);
        return {
          ...prev,
          incidencias: prev.incidencias.map((i) =>
            i.id === incId ? { ...i, estado: 'Resuelta' } : i
          ),
          canchas: inc
            ? prev.canchas.map((c) =>
                c.id === inc.canchaId && c.estado !== 'Disponible'
                  ? { ...c, estado: 'Disponible', motivoBloqueo: undefined }
                  : c
              )
            : prev.canchas,
        };
      });
      showToast('Alerta resuelta y cancha habilitada');
    },
    [showToast]
  );

  const suspendByRain = useCallback(
    (sedeId: string, fecha: string, reason: string): number => {
      let affectedCount = 0;
      setState((prev) => {
        const nextReservas = prev.reservas.map((r) => {
          if (r.sedeId === sedeId && r.fecha === fecha && r.estado === 'Confirmada') {
            affectedCount += 1;
            return {
              ...r,
              estado: 'Cancelada' as const,
              pagoEstado: r.totalPagado > 0 ? ('Devuelto' as const) : r.pagoEstado,
              notas: `Suspendida por lluvia: ${reason}`,
            };
          }
          return r;
        });

        const sedeCanchas = prev.canchas.filter((c) => c.sedeId === sedeId && !c.techada);
        const rainBloqueos = sedeCanchas.map((c, idx) => ({
          id: `blq_rain_${Date.now()}_${idx}`,
          sedeId,
          canchaId: c.id,
          fecha,
          horaInicio: '15:00',
          duracionMin: 240,
          motivo: 'Lluvia' as const,
          creadoPor: prev.currentUserId,
        }));

        const sedeNombre = prev.sedes.find((s) => s.id === sedeId)?.nombre || 'la sede';
        return {
          ...prev,
          reservas: nextReservas,
          bloqueos: [...rainBloqueos, ...prev.bloqueos],
          notificaciones: [
            {
              id: `not_rain_${Date.now()}`,
              usuarioId: 'ALL',
              titulo: `Suspensión por lluvia · ${sedeNombre}`,
              mensaje: `${reason}. ${affectedCount} reserva(s) afectada(s) con devolución simulada o crédito para reprogramación.`,
              categoria: 'Clima',
              leida: false,
              fechaTexto: 'Ahora',
            },
            ...prev.notificaciones,
          ],
          auditoria: [
            {
              id: `aud_rain_${Date.now()}`,
              fecha: '2026-11-26 19:50',
              actor: currentUser.nombre,
              rol: currentUser.rol,
              accion: 'Suspensión por lluvia',
              detalle: `${affectedCount} reservas canceladas con reembolso simulado en ${sedeNombre}`,
              sedeId,
            },
            ...prev.auditoria,
          ],
        };
      });
      showToast('Lluvia activada: avisos enviados y devoluciones procesadas');
      return affectedCount;
    },
    [currentUser, showToast]
  );

  const sendAdminNotification = useCallback(
    (titulo: string, mensaje: string) => {
      setState((prev) => ({
        ...prev,
        notificaciones: [
          {
            id: `not_${Date.now()}`,
            usuarioId: 'ALL',
            titulo,
            mensaje,
            categoria: 'Sistema',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
      }));
      showToast('Aviso enviado a todos los usuarios de la sede');
    },
    [showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notificaciones: prev.notificaciones.map((n) => ({ ...n, leida: true })),
    }));
  }, []);

  const toggleOrganizationStatus = useCallback(
    (orgId: string) => {
      setState((prev) => ({
        ...prev,
        organizaciones: prev.organizaciones.map((o) =>
          o.id === orgId ? { ...o, activa: !o.activa } : o
        ),
      }));
      showToast('Estado de organización actualizado');
    },
    [showToast]
  );

  const setOrganizationEditionPlan = useCallback(
    (orgId: string, plan: EditionPlan) => {
      setState((prev) => {
        const seed = createInitialState().organizaciones[0].modulosHabilitados;
        return {
          ...prev,
          organizaciones: prev.organizaciones.map((o) => {
            if (o.id !== orgId) return o;
            const nextModules = { ...seed };
            for (const key of Object.keys(nextModules) as AppModuleId[]) {
              const info = MODULE_LABELS[key];
              nextModules[key] = plan === 'plus' ? true : info?.tier === 'Essential';
            }
            return {
              ...o,
              planEdicion: plan,
              modulosHabilitados: nextModules,
            };
          }),
          auditoria: [
            {
              id: `aud_plan_${Date.now()}`,
              fecha: '2026-11-26 20:00',
              actor: currentUser.nombre,
              rol: currentUser.rol,
              accion: 'Cambio de edición de módulos',
              detalle: `Organización ${orgId} cambiada a ${plan.toUpperCase()} (datos históricos preservados)`,
            },
            ...prev.auditoria,
          ],
        };
      });
      showToast(`Edición actualizada a ${plan === 'plus' ? 'Essential + Plus' : 'Essential'} (datos preservados)`, 'info');
    },
    [currentUser, showToast]
  );

  const toggleOrganizationModule = useCallback(
    (orgId: string, moduleId: AppModuleId) => {
      if (moduleId === 'mi_club') {
        showToast('Mi Club es parte del núcleo Essential y permanece siempre activo.', 'info');
        return;
      }
      setState((prev) => {
        const targetOrg = prev.organizaciones.find((o) => o.id === orgId);
        if (!targetOrg) return prev;
        const enable = !targetOrg.modulosHabilitados[moduleId];
        const { nextModules, cascadeDisabled, cascadeEnabled } = validateModuleToggle(
          targetOrg.modulosHabilitados,
          moduleId,
          enable
        );
        const infoText =
          cascadeDisabled.length > 0
            ? ` (también desactivados dependientes: ${cascadeDisabled.map((m) => MODULE_LABELS[m]?.nombre).join(', ')})`
            : cascadeEnabled.length > 0
              ? ` (también activadas dependencias: ${cascadeEnabled.map((m) => MODULE_LABELS[m]?.nombre).join(', ')})`
              : '';
        return {
          ...prev,
          organizaciones: prev.organizaciones.map((o) =>
            o.id === orgId ? { ...o, modulosHabilitados: nextModules } : o
          ),
          auditoria: [
            {
              id: `aud_mod_${Date.now()}`,
              fecha: '2026-11-26 20:02',
              actor: currentUser.nombre,
              rol: currentUser.rol,
              accion: `Módulo ${enable ? 'habilitado' : 'deshabilitado'}`,
              detalle: `${MODULE_LABELS[moduleId]?.nombre || moduleId} en ${targetOrg.nombre}${infoText}`,
            },
            ...prev.auditoria,
          ],
        };
      });
      showToast('Configuración de módulos actualizada (datos preservados)');
    },
    [currentUser, showToast]
  );

  const verifyProUser = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) =>
          u.id === userId ? { ...u, verificadoPro: !u.verificadoPro } : u
        ),
      }));
      showToast('Verificación deportiva actualizada');
    },
    [showToast]
  );

  const updateServiceFee = useCallback(
    (pct: number) => {
      setState((prev) => ({ ...prev, serviceFeePct: pct }));
      showToast(`Comisión de plataforma ajustada a ${pct}%`);
    },
    [showToast]
  );

  const togglePatrocinio = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      patrociniosActivos: prev.patrociniosActivos.map((p) =>
        p.id === id ? { ...p, activo: !p.activo } : p
      ),
    }));
  }, []);

  const reviewReservationPayment = useCallback(
    (reservaId: string, decision: 'aprobar' | 'rechazar', motivo?: string) => {
      setState((prev) => {
        const target = prev.reservas.find((r) => r.id === reservaId);
        if (!target) return prev;
        const updatedReservas = prev.reservas.map((r) => {
          if (r.id !== reservaId) return r;
          if (decision === 'aprobar') {
            return {
              ...r,
              pagoEstado: 'Aprobado' as const,
              estado: 'Confirmada' as const,
              notas: 'Pago verificado y aprobado por la administración.',
            };
          } else {
            return {
              ...r,
              pagoEstado: 'Rechazado' as const,
              estado: 'Cancelada' as const,
              notas: `Comprobante rechazado: ${motivo || 'No se identificó el abono'}. Turno liberado.`,
            };
          }
        });

        const notif: Notificacion = {
          id: `not_${Date.now()}`,
          usuarioId: target.usuarioId,
          titulo:
            decision === 'aprobar'
              ? `Reserva confirmada · ${target.codigo}`
              : `Comprobante no aprobado · ${target.codigo}`,
          mensaje:
            decision === 'aprobar'
              ? `Tu pago para la reserva ${target.codigo} fue validado y la cancha quedó confirmada.`
              : `El comprobante de la reserva ${target.codigo} fue rechazado (${
                  motivo || 'Referencia no encontrada'
                }). Puedes reintentar con un nuevo comprobante.`,
          categoria: 'Reserva',
          leida: false,
          fechaTexto: 'Ahora',
        };

        return {
          ...prev,
          reservas: updatedReservas,
          notificaciones: [notif, ...prev.notificaciones],
        };
      });
      showToast(
        decision === 'aprobar' ? 'Reserva aprobada y confirmada' : 'Reserva rechazada',
        decision === 'aprobar' ? 'success' : 'error'
      );
    },
    [showToast]
  );

  const subscribePremiumDemo = useCallback(
    (paymentMeta?: {
      transactionId?: string;
      paidAt?: string;
      nextRenewal?: string;
      metodoResumen?: string;
    }) => {
      const now = new Date();
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const txId = paymentMeta?.transactionId || `WC-DEMO-${Math.floor(100000 + Math.random() * 899999)}`;
      const paidAt = paymentMeta?.paidAt || now.toISOString();
      const nextRenewal = paymentMeta?.nextRenewal || nextMonth.toISOString().slice(0, 10);
      const metodoResumen = paymentMeta?.metodoResumen || 'Visa Demo •••• 4242';

      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) => {
          if (u.id !== prev.currentUserId) return u;
          const hasAddon = Boolean(u.suscripcion?.complementoInstructor);
          return {
            ...u,
            suscripcion: {
              planId: 'premium',
              estado: 'active',
              precioMensual: hasAddon ? 7.98 : 4.99,
              complementoInstructor: hasAddon,
              fechaInicio: paidAt,
              vigenciaHasta: nextRenewal,
              origen: 'woocommerce',
              ultimaTransaccionId: txId,
              ultimoPagoFecha: paidAt,
              metodoPagoResumen: metodoResumen,
            },
          };
        }),
        notificaciones: [
          {
            id: `not_${Date.now()}`,
            usuarioId: prev.currentUserId,
            titulo: '¡Bienvenido a Tenis Club Premium!',
            mensaje:
              'Acceso total desbloqueado a Mi Club, Academia, Ranking, Coach, Marcador y Marketplace.',
            categoria: 'Sistema',
            leida: false,
            fechaTexto: 'Ahora',
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: `aud_${Date.now()}`,
            fecha: paidAt.slice(0, 16).replace('T', ' '),
            actor: 'Webhook WooCommerce (DEMO)',
            rol: 'superadmin',
            accion: 'Suscripción Premium activada',
            detalle: `Tx ${txId} · Plan Premium B/. 4,99/mes · Próxima renovación ${nextRenewal}`,
            sedeId: prev.activeSedeId,
          },
          ...prev.auditoria,
        ],
      }));
      showToast('¡Tu membresía Premium ha sido activada!');
    },
    [showToast]
  );

  const resetSubscriptionDemo = useCallback(() => {
    setState((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) => {
        if (u.id !== prev.currentUserId) return u;
        return {
          ...u,
          suscripcion: {
            planId: 'free',
            estado: 'free',
            precioMensual: 0,
            complementoInstructor: false,
            origen: 'demo',
          },
          solicitudInstructor: {
            estado: 'ninguna',
          },
        };
      }),
    }));
    showToast('Suscripción de prueba restablecida a Jugador Free');
  }, [showToast]);

  const cancelSubscriptionDemo = useCallback(() => {
    setState((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) => {
        if (u.id !== prev.currentUserId) return u;
        return {
          ...u,
          suscripcion: {
            ...(u.suscripcion || {
              planId: 'free',
              estado: 'free',
              precioMensual: 0,
              origen: 'demo',
            }),
            estado: 'canceled',
          },
        };
      }),
    }));
    showToast('Cancelación programada al fin del periodo demo');
  }, [showToast]);

  const submitInstructorApplication = useCallback(
    (input: {
      experienciaAnos: number;
      especialidad: string;
      tarifaHora: number;
      certificaciones?: string;
      telefonoContacto?: string;
    }) => {
      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) => {
          if (u.id !== prev.currentUserId) return u;
          return {
            ...u,
            solicitudInstructor: {
              estado: 'enviada',
              ...input,
              actualizadaEn: new Date().toISOString(),
            },
          };
        }),
      }));
      showToast('Solicitud de entrenador enviada para revisión');
    },
    [showToast]
  );

  const reviewInstructorApplicationDemo = useCallback(
    (decision: 'aprobar' | 'rechazar', motivo?: string) => {
      setState((prev) => ({
        ...prev,
        usuarios: prev.usuarios.map((u) => {
          if (u.id !== prev.currentUserId) return u;
          const currentSol = u.solicitudInstructor || { estado: 'ninguna' };
          return {
            ...u,
            solicitudInstructor: {
              ...currentSol,
              estado: decision === 'aprobar' ? 'aprobada_pendiente_pago' : 'rechazada',
              motivoRechazo:
                decision === 'rechazar' ? motivo || 'Documentación incompleta' : undefined,
              actualizadaEn: new Date().toISOString(),
            },
          };
        }),
      }));
      showToast(
        decision === 'aprobar'
          ? 'Solicitud aprobada (pendiente de activación de complemento)'
          : 'Solicitud rechazada',
        decision === 'aprobar' ? 'success' : 'error'
      );
    },
    [showToast]
  );

  const activateInstructorAddonDemo = useCallback(
    (paymentMeta?: {
      transactionId?: string;
      paidAt?: string;
      nextRenewal?: string;
      metodoResumen?: string;
    }) => {
      const now = new Date();
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const txId = paymentMeta?.transactionId || `WC-DEMO-${Math.floor(100000 + Math.random() * 899999)}`;
      const paidAt = paymentMeta?.paidAt || now.toISOString();
      const nextRenewal = paymentMeta?.nextRenewal || nextMonth.toISOString().slice(0, 10);
      const metodoResumen = paymentMeta?.metodoResumen || 'Visa Demo •••• 4242';

      let success = false;
      setState((prev) => {
        const u = prev.usuarios.find((user) => user.id === prev.currentUserId);
        if (!u) return prev;
        if (u.suscripcion?.planId !== 'premium') {
          return prev;
        }
        success = true;

        const exists = prev.instructores.some((inst) => inst.usuarioId === u.id);
        const updatedInstructores = exists
          ? prev.instructores
          : [
              ...prev.instructores,
              {
                id: `inst_${u.id}`,
                usuarioId: u.id,
                nombre: u.nombre,
                titulo: `Entrenador Certificado · ${
                  u.solicitudInstructor?.especialidad || 'Tenis Pro'
                }`,
                sedePrincipalId: 'sede_tcp',
                sedesAutorizadas: ['sede_tcp', 'sede_pacifico', 'sede_balboa'],
                especialidades: [
                  u.solicitudInstructor?.especialidad || 'Técnica y Táctica',
                  'Adultos y Junior',
                ],
                certificaciones: [
                  u.solicitudInstructor?.certificaciones || 'Certificación FPT / PTR (Demo)',
                ],
                tiposClase: ['Privadas' as const, 'Grupales' as const],
                precioBase: u.solicitudInstructor?.tarifaHora || 35,
                rating: 5.0,
                resenasCount: 1,
                disponibleHoy: true,
                proximaSlotTexto: 'Hoy 16:00',
                verificado: true,
                avatarSeed: u.avatarSeed || 'instructor',
                horariosDisponibles: ['08:00', '10:00', '16:00', '18:00'],
              },
            ];

        return {
          ...prev,
          instructores: updatedInstructores,
          usuarios: prev.usuarios.map((user) => {
            if (user.id !== prev.currentUserId) return user;
            return {
              ...user,
              suscripcion: {
                ...user.suscripcion!,
                planId: 'premium',
                estado: 'active',
                precioMensual: 7.98,
                complementoInstructor: true,
                vigenciaHasta: user.suscripcion?.vigenciaHasta || nextRenewal,
                origen: 'woocommerce',
                ultimaTransaccionId: txId,
                ultimoPagoFecha: paidAt,
                metodoPagoResumen: metodoResumen,
              },
              solicitudInstructor: {
                ...user.solicitudInstructor!,
                estado: 'activa',
              },
            };
          }),
          auditoria: [
            {
              id: `aud_${Date.now()}`,
              fecha: paidAt.slice(0, 16).replace('T', ' '),
              actor: 'Webhook WooCommerce (DEMO)',
              rol: 'superadmin',
              accion: 'Complemento Instructor activado',
              detalle: `Tx ${txId} · Complemento B/. 2,99/mes · Total mensual B/. 7,98`,
              sedeId: prev.activeSedeId,
            },
            ...prev.auditoria,
          ],
        };
      });

      if (success) {
        showToast('¡Complemento de Instructor activado! Total mensual: B/. 7,98.');
        return { ok: true };
      } else {
        showToast('Debes tener el Plan Premium activo antes de activar el complemento.', 'error');
        return { ok: false, error: 'Plan Premium requerido' };
      }
    },
    [showToast]
  );

  const activateFacilityPlanDemo = useCallback(
    (input: {
      orgId: string;
      planEdicion: EditionPlan;
      planComercial: 'Básico' | 'Club Pro' | 'Institucional';
      precioMensual: number;
      transactionId?: string;
      paidAt?: string;
      nextRenewal?: string;
    }) => {
      const now = new Date();
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const txId = input.transactionId || `WC-DEMO-${Math.floor(100000 + Math.random() * 899999)}`;
      const paidAt = input.paidAt || now.toISOString();
      const nextRenewal = input.nextRenewal || nextMonth.toISOString().slice(0, 10);

      setState((prev) => {
        const nextMods = { ...prev.organizaciones.find((o) => o.id === input.orgId)?.modulosHabilitados } as Record<AppModuleId, boolean>;
        // Update edition modules consistently with selected plan
        const targetOrg = prev.organizaciones.find((o) => o.id === input.orgId);
        const essentialIds: AppModuleId[] = [
          'partidos_ranking',
          'comunidad_basica',
          'clases',
          'mi_club',
          'marcador_personal',
          'lista_espera',
        ];
        if (targetOrg) {
          (Object.keys(targetOrg.modulosHabilitados) as AppModuleId[]).forEach((mod) => {
            nextMods[mod] = input.planEdicion === 'plus' ? true : essentialIds.includes(mod);
          });
        }

        return {
          ...prev,
          organizaciones: prev.organizaciones.map((o) =>
            o.id === input.orgId
              ? {
                  ...o,
                  activa: true,
                  planEdicion: input.planEdicion,
                  planComercial: input.planComercial,
                  modulosHabilitados: targetOrg ? nextMods : o.modulosHabilitados,
                  suscripcionVigenciaHasta: nextRenewal,
                  ultimaTransaccionId: txId,
                  precioMensualPlan: input.precioMensual,
                }
              : o
          ),
          auditoria: [
            {
              id: `aud_${Date.now()}`,
              fecha: paidAt.slice(0, 16).replace('T', ' '),
              actor: 'Webhook WooCommerce (DEMO)',
              rol: 'superadmin',
              accion: 'Afiliación de instalación activada',
              detalle: `Tx ${txId} · ${targetOrg?.nombre || input.orgId} · Plan ${input.planComercial} (${input.planEdicion.toUpperCase()}) B/. ${input.precioMensual.toFixed(2)}/mes`,
              sedeId: prev.activeSedeId,
            },
            ...prev.auditoria,
          ],
        };
      });

      showToast(`Afiliación ${input.planComercial} activada para la instalación.`);
      return { ok: true };
    },
    [showToast]
  );

  const openVideoLocation = useCallback((locationId: VideoLocationId) => {
    setActiveVideoLocationId(locationId);
  }, []);

  const closeVideoModal = useCallback(() => {
    setActiveVideoLocationId(null);
  }, []);

  const toggleGlobalVideos = useCallback(() => {
    setState((prev) => ({
      ...prev,
      videoConfig: {
        ...prev.videoConfig,
        habilitadoGlobal: !prev.videoConfig.habilitadoGlobal,
      },
    }));
  }, []);

  const toggleVideoSimulationMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      videoConfig: {
        ...prev.videoConfig,
        modoSimulacionDemo: !prev.videoConfig.modoSimulacionDemo,
      },
    }));
  }, []);

  const toggleVideoLocation = useCallback((locationId: VideoLocationId) => {
    setState((prev) => ({
      ...prev,
      videoConfig: {
        ...prev.videoConfig,
        ubicaciones: prev.videoConfig.ubicaciones.map((u) =>
          u.id === locationId ? { ...u, activo: !u.activo } : u
        ),
      },
    }));
  }, []);

  const updateVideoLocationUrl = useCallback((locationId: VideoLocationId, youtubeUrl: string) => {
    setState((prev) => ({
      ...prev,
      videoConfig: {
        ...prev.videoConfig,
        ubicaciones: prev.videoConfig.ubicaciones.map((u) =>
          u.id === locationId ? { ...u, youtubeUrl: youtubeUrl.trim() } : u
        ),
      },
    }));
  }, []);

  const updateDemoDefaultVideoUrl = useCallback((youtubeUrl: string) => {
    setState((prev) => ({
      ...prev,
      videoConfig: {
        ...prev.videoConfig,
        demoDefaultUrl: youtubeUrl.trim(),
      },
    }));
  }, []);

  const toggleSplashEnabled = useCallback(() => {
    setState((prev) => {
      const nextActive = !prev.splashConfig.activo;
      showToast(nextActive ? 'Presentación inicial activada' : 'Presentación inicial desactivada');
      return {
        ...prev,
        splashConfig: {
          ...prev.splashConfig,
          activo: nextActive,
        },
      };
    });
  }, [showToast]);

  const updateSplashFrequency = useCallback(
    (frecuencia: SplashFrequency) => {
      setState((prev) => ({
        ...prev,
        splashConfig: {
          ...prev.splashConfig,
          frecuencia,
        },
      }));
      showToast('Frecuencia de presentación actualizada');
    },
    [showToast]
  );

  const updateSplashAsset = useCallback(
    (url: string) => {
      const cleaned = url.trim();
      setState((prev) => ({
        ...prev,
        splashConfig: {
          ...prev.splashConfig,
          recursoPersonalizadoUrl: cleaned,
          recursoTipo: cleaned
            ? isCustomVideoAsset(cleaned)
              ? 'video_optimizado'
              : 'gif'
            : 'video_optimizado',
        },
      }));
      showToast(
        cleaned ? 'Archivo de presentación actualizado' : 'Restaurada la animación oficial'
      );
    },
    [showToast]
  );

  const resetSplashAsset = useCallback(() => {
    setState((prev) => ({
      ...prev,
      splashConfig: createDefaultSplashConfig(),
    }));
    showToast('Presentación restaurada al recurso oficial');
  }, [showToast]);

  const value: AppContextValue = {
    state,
    currentUser,
    activeSede,
    toast,
    showToast,
    isModuleEnabled,
    loginDemo,
    registerDemoPlayer,
    logout,
    switchRole,
    switchSede,
    toggleFavoriteSede,
    updateUserPreferences,
    resetDemoData,
    createReservation,
    confirmTemporaryReservation,
    cancelReservation,
    rescheduleReservation,
    validateCheckInCode,
    toggleCourtStatus,
    updateCourtRates,
    joinCourtWaitlist,
    cancelWaitlistEntry,
    claimWaitlistSlot,
    createConvocatoria,
    joinConvocatoria,
    approvePendingPlayer,
    leaveConvocatoria,
    sendConvocatoriaMessage,
    createPlanificacion,
    votePlanificacion,
    sendPlanificacionMessage,
    convertPlanificacionToBooking,
    bookClass,
    enrollInExistingClass,
    toggleClassAttendance,
    createInstructorClass,
    updateInstructorProfile,
    reportMatchResult,
    editMatchResult,
    confirmMatchResult,
    disputeMatchResult,
    resolveDisputedMatch,
    addPersonalEvent,
    deletePersonalEvent,
    createGoal,
    updateGoal,
    toggleGoalStatus,
    invitePartner,
    addEquipment,
    logEquipmentHours,
    addEquipmentMaintenance,
    archiveEquipment,
    startScoreboard,
    scorePoint,
    undoScorePoint,
    togglePauseScoreboard,
    toggleLiveShareScoreboard,
    saveScoreboardAsMatch,
    updateCompatibilityWeights,
    sendChallenge,
    respondChallenge,
    completeChallengeMatch,
    createTournament,
    registerInTournament,
    generateDrawForTournament,
    reportTournamentResult,
    recordLeagueMatchResult,
    toggleDrillCompletion,
    assignAcademyDrill,
    updateAcademyFeedback,
    toggleCoachRule,
    toggleFavoritePro,
    createFeedPost,
    togglePostReaction,
    addPostComment,
    reportFeedPost,
    moderateFeedPost,
    toggleFollowUser,
    toggleBlockUser,
    activateMembership,
    purchaseClassBundle,
    topUpDemoWallet,
    redeemPointsBenefit,
    createMarketplaceAd,
    toggleMarketplaceFavorite,
    contactMarketplaceSeller,
    reportMarketplaceAd,
    moderateMarketplaceAd,
    placeShopOrder,
    rentClubResource,
    returnClubRental,
    placeCafeteriaOrder,
    toggleSponsorCampaign,
    recordCampaignClick,
    recordCampaignDismiss,
    reportMaintenance,
    resolveMaintenance,
    suspendByRain,
    sendAdminNotification,
    markAllNotificationsRead,
    toggleOrganizationStatus,
    setOrganizationEditionPlan,
    toggleOrganizationModule,
    verifyProUser,
    updateServiceFee,
    togglePatrocinio,
    reviewReservationPayment,
    subscribePremiumDemo,
    cancelSubscriptionDemo,
    resetSubscriptionDemo,
    submitInstructorApplication,
    reviewInstructorApplicationDemo,
    activateInstructorAddonDemo,
    activateFacilityPlanDemo,
    activeVideoLocationId,
    openVideoLocation,
    closeVideoModal,
    toggleGlobalVideos,
    toggleVideoSimulationMode,
    toggleVideoLocation,
    updateVideoLocationUrl,
    updateDemoDefaultVideoUrl,
    toggleSplashEnabled,
    updateSplashFrequency,
    updateSplashAsset,
    resetSplashAsset,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
