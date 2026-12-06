export type Role = 'jugador' | 'admin' | 'instructor' | 'superadmin';
export type AdminSubRole = 'propietario' | 'recepcion' | 'finanzas' | 'mantenimiento';
export type RankingCategory = 'Junior' | 'Amateur' | 'Profesional';
export type SkillLevel = 'Principiante' | 'Intermedio' | 'Avanzado' | 'Pro';
export type Modality = 'Individual' | 'Dobles' | 'Dobles mixto';
export type SurfaceType = 'Dura (Hard Court)' | 'Arcilla' | 'Césped Sintético';

export type EditionPlan = 'essential' | 'plus';

export type AppModuleId =
  | 'partidos_ranking'
  | 'comunidad_basica'
  | 'clases'
  | 'mi_club'
  | 'marcador_personal'
  | 'lista_espera'
  | 'compatibilidad'
  | 'analitica'
  | 'retos'
  | 'marcador_vivo'
  | 'gamificacion'
  | 'torneos'
  | 'ligas'
  | 'academia'
  | 'tennis_coach'
  | 'actualidad'
  | 'comunidad_plus'
  | 'membresias'
  | 'monedero'
  | 'marketplace'
  | 'servicios_club'
  | 'patrocinios';

export interface DisponibilidadDeclarada {
  dias: string[]; // ['Lun', 'Mié', 'Vie', 'Sáb']
  franjas: string[]; // ['Mañana (06-11)', 'Tarde (12-17)', 'Noche (18-22)']
}

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  rol: Role;
  adminSubRol?: AdminSubRole;
  provincia: string;
  distrito: string;
  categoria: RankingCategory;
  nivel: SkillLevel;
  elo: Record<RankingCategory, number>;
  ganados: number;
  perdidos: number;
  asistenciaScore: number; // % reputación de asistencia separada del ranking
  esMenor?: boolean;
  tutorNombre?: string;
  verificadoPro?: boolean;
  favoritosSedes: string[];
  autorizadoSedes?: string[]; // para admin
  avatarSeed: string;
  avatarUrl?: string;
  pushHabilitado: boolean;
  recordatoriosFrecuencia: 'diario' | 'semanal' | 'desactivado';
  // Essential & Plus profile extensions
  disponibilidad?: DisponibilidadDeclarada;
  preferenciasModalidad?: Modality[];
  perfilPublico?: boolean;
  mostrarEnBuscador?: boolean;
  silenciarLogros?: boolean;
  amigosIds?: string[];
  seguidoresIds?: string[];
  siguiendoIds?: string[];
  bloqueadosIds?: string[];
  favoritosPro?: string[];
  membresiaActivaId?: string;
  suscripcion?: SuscripcionUsuario;
  solicitudInstructor?: SolicitudInstructorUsuario;
}

export interface SuscripcionUsuario {
  planId: 'free' | 'premium';
  estado: 'free' | 'active' | 'past_due' | 'expired' | 'canceled';
  precioMensual: number;
  complementoInstructor?: boolean;
  fechaInicio?: string;
  vigenciaHasta?: string;
  origen: 'demo' | 'woocommerce';
  ultimaTransaccionId?: string;
  ultimoPagoFecha?: string;
  metodoPagoResumen?: string;
}

export interface SolicitudInstructorUsuario {
  estado: 'ninguna' | 'enviada' | 'en_revision' | 'aprobada_pendiente_pago' | 'activa' | 'rechazada';
  experienciaAnos?: number;
  especialidad?: string;
  tarifaHora?: number;
  certificaciones?: string;
  telefonoContacto?: string;
  motivoRechazo?: string;
  actualizadaEn?: string;
}

export interface Organizacion {
  id: string;
  nombre: string;
  tipo: 'Privada' | 'Pública / Municipal';
  provincia: string;
  activa: boolean;
  planComercial: 'Básico' | 'Club Pro' | 'Institucional';
  comisionPct: number;
  planEdicion: EditionPlan;
  modulosHabilitados: Record<AppModuleId, boolean>;
  colorAcento?: string;
  esPublicaAutorizada?: boolean;
  suscripcionVigenciaHasta?: string;
  ultimaTransaccionId?: string;
  precioMensualPlan?: number;
}

export interface Sede {
  id: string;
  organizacionId: string;
  nombre: string;
  tipo: 'Pública' | 'Privada';
  provincia: string;
  distrito: string;
  direccion: string;
  rating: number;
  resenasCount: number;
  amenidades: string[];
  reglamento: string;
  horarioApertura: string; // "06:00"
  horarioCierre: string;   // "22:00"
  politicaCancelacionHoras: number;
  tarifaResidentePct?: number;
  imagenVariant: 'night-club' | 'coastal-palm' | 'balboa-park' | 'west-clay';
  activa: boolean;
}

export type DayGroup = 'Todos' | 'Lun-Vie' | 'Fines de semana';

export interface TarifaRegla {
  id: string;
  dias: DayGroup;
  horaDesde: string; // HH:MM
  horaHasta: string; // HH:MM
  duracionMin?: 60 | 90 | 120;
  precioHora: number; // Debe ser > 0
}

export interface Cancha {
  id: string;
  sedeId: string;
  nombre: string;
  superficie: SurfaceType;
  iluminacion: boolean;
  techada: boolean;
  precioHora: number; // Tarifa base obligatoria por hora (> 0)
  precioNocturno?: number;
  preciosPorDuracion?: Partial<Record<60 | 90 | 120, number>>;
  tarifasPersonalizadas?: TarifaRegla[];
  capacidadMax: number;
  estado: 'Disponible' | 'Bloqueada' | 'Mantenimiento';
  motivoBloqueo?: string;
}

export type ReservaEstado =
  | 'Temporal'
  | 'Confirmada'
  | 'En curso'
  | 'Finalizada'
  | 'Cancelada'
  | 'Vencida'
  | 'No asistió';

export type PagoEstado =
  | 'Pendiente'
  | 'Aprobado'
  | 'Rechazado'
  | 'Devolución pendiente'
  | 'Devuelto';

export type DirectPaymentMethod =
  | 'Transferencia bancaria'
  | 'Yappy directo'
  | 'Depósito bancario'
  | 'Pago en recepción';

export type PaymentMethod =
  | DirectPaymentMethod
  | 'Transferencia / Yappy manual'
  | 'Tarjeta'
  | 'Yappy'
  | 'Apple Pay'
  | 'PayPal'
  | 'Monedero Demo';

export interface Reserva {
  id: string;
  codigo: string;
  sedeId: string;
  canchaId: string;
  usuarioId: string;
  fecha: string; // YYYY-MM-DD
  horaInicio: string; // HH:MM (24h)
  duracionMin: 60 | 90 | 120;
  modalidad: Modality;
  participantes: string[];
  estado: ReservaEstado;
  asistenciaValidada: boolean;
  precioCancha: number;
  cargoServicio: number;
  descuentoMembresia?: number;
  totalPagado: number;
  metodoPago: PaymentMethod;
  pagoEstado: PagoEstado;
  pagoReferencia?: string;
  comprobanteArchivo?: string;
  creadaEn: string;
  expiraHoldEn?: string;
  tipoOrigen: 'Jugador' | 'Manual Admin' | 'Planificación' | 'Reto' | 'Torneo';
  notas?: string;
}

export interface EsperaCancha {
  id: string;
  sedeId: string;
  canchaId?: string;
  fecha: string;
  horaDesde: string;
  horaHasta: string;
  usuarioId: string;
  estado: 'Activa' | 'Turno disponible' | 'Reclamada' | 'Expirada' | 'Cancelada';
  slotDisponible?: string;
  expiraReclamoTexto?: string;
  creadaEn: string;
}

export interface BloqueoCancha {
  id: string;
  sedeId: string;
  canchaId: string;
  fecha: string;
  horaInicio: string;
  duracionMin: number;
  motivo: 'Mantenimiento' | 'Lluvia' | 'Torneo / Institucional';
  creadoPor: string;
}

export type ConvocatoriaEstado = 'Abierta' | 'Completa' | 'Cerrada' | 'Cancelada';

export interface MensajeChat {
  id: string;
  autorId: string;
  autorNombre: string;
  texto: string;
  hora: string;
  bloqueadoPorSeguridad?: boolean;
}

export interface Convocatoria {
  id: string;
  reservaId: string;
  sedeId: string;
  canchaId: string;
  organizadorId: string;
  titulo: string;
  modalidad: Modality;
  nivel: SkillLevel;
  fecha: string;
  horaInicio: string;
  duracionMin: number;
  cupoTotal: number;
  jugadoresIds: string[];
  listaEsperaIds: string[];
  pendientesAprobacionIds: string[];
  aprobacionAutomatica: boolean;
  visibilidad: 'Pública' | 'Privada';
  aportePorJugador: number;
  pagosCompartidosIds: string[]; // evita doble cobro
  descripcion: string;
  estado: ConvocatoriaEstado;
  destacado?: boolean;
  mensajes: MensajeChat[];
}

export interface OpcionVotacion {
  id: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  sedeId: string;
  votosIds: string[];
}

export type PlanificacionEstado =
  | 'En planificación · sin reserva'
  | 'Quórum alcanzado'
  | 'Reservada'
  | 'Vencida'
  | 'Cancelada';

export interface PlanificacionGrupo {
  id: string;
  organizadorId: string;
  titulo: string;
  subtitulo: string;
  modalidad: Modality;
  nivel: SkillLevel;
  tipo: 'Amistoso' | 'Competitivo';
  quorumMinimo: number;
  jugadoresIds: string[];
  opciones: OpcionVotacion[];
  cierraEnTexto: string;
  estado: PlanificacionEstado;
  reservaVinculadaId?: string;
  mensajes: MensajeChat[];
}

export interface Instructor {
  id: string;
  usuarioId: string;
  nombre: string;
  titulo: string;
  sedePrincipalId: string;
  sedesAutorizadas: string[];
  especialidades: string[];
  certificaciones: string[];
  tiposClase: ('Grupales' | 'Privadas' | 'Dúo' | 'Junior')[];
  precioBase: number;
  rating: number;
  resenasCount: number;
  disponibleHoy: boolean;
  proximaSlotTexto: string;
  verificado: boolean;
  avatarSeed: string;
  horariosDisponibles: string[];
}

export interface ClaseProgramada {
  id: string;
  sedeId: string;
  canchaId: string;
  instructorId: string;
  titulo: string;
  tipo: 'Individual' | 'Pareja' | 'Grupal' | 'Junior';
  fecha: string;
  horaInicio: string;
  duracionMin: 60 | 90;
  precioPorCupo: number;
  cupoMax: number;
  alumnosIds: string[];
  asistenciaIds: string[];
  estado: 'Abierta' | 'Completa' | 'Finalizada' | 'Cancelada';
  evaluacionPromedio?: number;
}

export type ResultadoEstado = 'Pendiente' | 'Confirmado' | 'Disputado';

export interface PartidoResultado {
  id: string;
  sedeId: string;
  fecha: string;
  modalidad: 'Individual' | 'Dobles';
  tipo: 'Amistoso' | 'Competitivo';
  categoria: RankingCategory;
  equipoAIds: string[]; // jugador 1 (y 2 en dobles)
  equipoBIds: string[];
  equipoANombresExternos?: string[];
  equipoBNombresExternos?: string[];
  marcadorSets: string; // ej. "6-4, 3-6, 7-5"
  ganadorEquipo: 'A' | 'B';
  estado: ResultadoEstado;
  eloProcesado: boolean; // Garantiza que solo se ajuste una vez
  deltaEloA?: number;
  reportadoPorId: string;
  motivoDisputa?: string;
  // Extended E02 / P02 / P03 / P07 / P08 fields
  superficie?: SurfaceType;
  duracionMin?: number;
  esExternoNoVerificado?: boolean;
  notaPrivada?: string;
  reservaVinculadaId?: string;
  retoId?: string;
  torneoId?: string;
  ligaId?: string;
  auditEdiciones?: string[];
}

export interface EventoPersonal {
  id: string;
  usuarioId: string;
  titulo: string;
  fecha: string;
  horaInicio: string;
  duracionMin: number;
  sedeId?: string;
  tipo: 'Entrenamiento' | 'Partido externo' | 'Físico' | 'Otro';
  notas?: string;
}

export interface ObjetivoDeportivo {
  id: string;
  usuarioId: string;
  titulo: string;
  tipo: 'partidos' | 'horas' | 'entrenamientos';
  periodo: 'semanal' | 'mensual';
  meta: number;
  estado: 'Activo' | 'Pausado' | 'Completado' | 'Cerrado';
  fechaInicio: string;
}

export interface Equipamiento {
  id: string;
  usuarioId: string;
  marca: string;
  modelo: string;
  tipoCuerda: string;
  tensionValor: number;
  tensionUnidad: 'lb' | 'kg';
  fechaEncordado: string;
  intervaloRevisionHoras: number;
  horasUso: number;
  calzado?: string;
  superficiePrincipal?: SurfaceType;
  mantenimientoHistorial?: { fecha: string; detalle: string; costo?: number }[];
  archivada?: boolean;
}

export interface LogroDesbloqueado {
  id: string;
  usuarioId: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  categoria: 'Essential' | 'Plus';
  regla: string;
  fecha: string;
}

export interface EventoPunto {
  id: string;
  secuencia: number;
  equipo: 'A' | 'B';
  resumen: string;
  marcadorTexto: string;
  hora: string;
}

export interface MarcadorPartido {
  id: string;
  creadorId: string;
  sedeId: string;
  modalidad: 'Individual' | 'Dobles';
  equipoANombre: string;
  equipoBNombre: string;
  equipoAId?: string;
  equipoBId?: string;
  mejorDeSets: 1 | 3;
  conTieBreak: boolean;
  superTieBreakUltimoSet: boolean;
  estado: 'En curso' | 'Pausado' | 'Finalizado';
  setsA: number[];
  setsB: number[];
  juegosA: number;
  juegosB: number;
  puntosA: number;
  puntosB: number;
  tieBreakActivo: boolean;
  ganadorEquipo?: 'A' | 'B';
  historialPuntos: EventoPunto[];
  enVivoPublico: boolean;
  enlaceDemoToken?: string;
  restringidoMenores: boolean;
  guardadoComoResultado?: boolean;
}

// Plus Entities
export interface PreferenciaCompatibilidad {
  usuarioId: string;
  pesoNivel: number;
  pesoDisponibilidad: number;
  pesoUbicacion: number;
  pesoModalidad: number;
  pesoAsistencia: number;
}

export interface RetoCompetitivo {
  id: string;
  retadorId: string;
  retadoId: string;
  sedeId: string;
  modalidad: 'Individual' | 'Dobles';
  tipo: 'Competitivo' | 'Amistoso';
  reglas: string;
  fechaPropuesta: string;
  horaPropuesta: string;
  venceTexto: string;
  estado: 'Enviado' | 'Aceptado' | 'Rechazado' | 'Vencido' | 'Programado' | 'Finalizado' | 'Disputado';
  reservaId?: string;
  partidoId?: string;
}

export interface PartidoTorneo {
  id: string;
  ronda: 'Cuartos' | 'Semifinal' | 'Final' | 'Grupo';
  orden: number;
  jugadorAId?: string;
  jugadorBId?: string;
  ganadorId?: string;
  marcadorSets?: string;
  canchaId?: string;
  fecha?: string;
  hora?: string;
  estado: 'Pendiente' | 'Programado' | 'Finalizado' | 'Disputado';
  partidoResultadoId?: string;
}

export interface Torneo {
  id: string;
  sedeId: string;
  nombre: string;
  categoria: RankingCategory;
  modalidad: 'Individual' | 'Dobles';
  formato: 'Eliminación directa' | 'Grupos' | 'Grupos + Eliminación';
  fechaInicio: string;
  cupoMax: number;
  tarifaDemo: number;
  reglas: string;
  estado: 'Abierto' | 'En curso' | 'Finalizado';
  inscritosIds: string[];
  listaEsperaIds: string[];
  cabezasSerieIds: string[];
  partidos: PartidoTorneo[];
}

export interface LigaPosicion {
  usuarioId: string;
  puntos: number;
  jugados: number;
  ganados: number;
  perdidos: number;
  posicion: number;
}

export interface Liga {
  id: string;
  organizacionId: string;
  nombre: string;
  temporada: string;
  tipo: 'Liga' | 'Ladder' | 'Interclubes';
  categoria: RankingCategory;
  division: string;
  reglasReto: string;
  ventanaRespuestaHoras: number;
  posiciones: LigaPosicion[];
  equiposInterclub?: {
    id: string;
    nombre: string;
    sedeId: string;
    jugadoresIds: string[];
    puntos: number;
  }[];
  partidosProcesadosIds: string[];
}

export interface EjercicioAcademia {
  id: string;
  nombre: string;
  foco: string;
  duracionMin: number;
  videoDemoUrl?: string;
  completado: boolean;
}

export interface PlanEntrenamiento {
  id: string;
  instructorId: string;
  alumnoId: string;
  titulo: string;
  nivel: SkillLevel;
  objetivo: string;
  ejercicios: EjercicioAcademia[];
  asistenciaCount: number;
  retroalimentacion: string;
  actualizadoEn: string;
}

export interface ReglaCoach {
  id: string;
  codigo: string;
  titulo: string;
  descripcionRegla: string;
  activa: boolean;
}

export interface ContenidoEditorial {
  id: string;
  titulo: string;
  categoria: 'ATP / WTA' | 'Grand Slam' | 'Nacional' | 'Local' | 'Reglas';
  fecha: string;
  fuente: string;
  resumen: string;
  enlaceOficial: string;
  esDatoDemoFicticio: boolean;
}

export interface PublicacionFeed {
  id: string;
  autorId: string;
  sedeId?: string;
  texto: string;
  fotoUrl?: string;
  partidoVinculadoId?: string;
  visibilidad: 'Pública' | 'Club' | 'Solo amigos';
  reaccionesIds: string[];
  comentarios: { id: string; autorId: string; texto: string; fechaTexto: string }[];
  reportadaPorIds: string[];
  ocultaPorModeracion?: boolean;
  fechaTexto: string;
}

export interface MembresiaPlan {
  id: string;
  organizacionId: string;
  nombre: string;
  tipo: 'Individual' | 'Familiar';
  precioMensual: number;
  descuentoReservaPct: number;
  pasesInvitadoMes: number;
  descripcion: string;
}

export interface MembresiaUsuario {
  id: string;
  usuarioId: string;
  planId: string;
  estado: 'Activa' | 'Vencida' | 'Suspendida';
  vigenciaHasta: string;
  invitadosRestantes: number;
  dependientesNombres: string[];
}

export interface BonoClase {
  id: string;
  usuarioId: string;
  paquete: 5 | 10 | 20;
  sesionesTotales: number;
  sesionesUsadas: number;
  estado: 'Activo' | 'Agotado' | 'Reembolsado';
  fechaCompra: string;
}

export interface MovimientoCredito {
  id: string;
  usuarioId: string;
  tipo: 'Recarga demo' | 'Consumo' | 'Reverso' | 'Ajuste';
  monto: number;
  concepto: string;
  fecha: string;
}

export interface MovimientoPuntos {
  id: string;
  usuarioId: string;
  puntos: number;
  concepto: string;
  fecha: string;
  expira: string;
}

export interface CanjeBeneficio {
  id: string;
  usuarioId: string;
  beneficioId: string;
  titulo: string;
  costoPuntos: number;
  codigo: string;
  canjeadoEn: string;
  usado: boolean;
}

export interface AnuncioMarketplace {
  id: string;
  vendedorId: string;
  sedeId: string;
  titulo: string;
  categoria: 'Raquetas' | 'Calzado' | 'Accesorios';
  modalidad: 'Venta' | 'Intercambio';
  precio: number;
  estadoArticulo: string;
  descripcion: string;
  fotoUrl: string;
  favoritosIds: string[];
  estadoPublicacion: 'Activo' | 'Moderado' | 'Cerrado';
  reportadoPorIds: string[];
  mensajesContacto: { id: string; autorId: string; texto: string; hora: string }[];
}

export interface ProductoTienda {
  id: string;
  sedeId: string;
  nombre: string;
  categoria: string;
  precio: number;
  variantes: string[];
  stock: number;
  fotoUrl: string;
}

export interface PedidoTienda {
  id: string;
  usuarioId: string;
  sedeId: string;
  items: { productoId: string; nombre: string; variante: string; cantidad: number; subtotal: number }[];
  total: number;
  estado: 'Confirmado (Demo)' | 'Entregado' | 'Cancelado';
  fecha: string;
}

export interface RecursoAlquiler {
  id: string;
  sedeId: string;
  nombre: string;
  tipo: 'Raqueta' | 'Máquina lanzapelotas' | 'Accesorios';
  precioHora: number;
  stockTotal: number;
}

export interface ReservaAlquiler {
  id: string;
  recursoId: string;
  sedeId: string;
  usuarioId: string;
  fecha: string;
  horaInicio: string;
  cantidad: number;
  total: number;
  estado: 'Reservado' | 'Entregado' | 'Devuelto';
}

export interface ItemCafeteria {
  id: string;
  sedeId: string;
  nombre: string;
  categoria: string;
  precio: number;
  disponible: boolean;
}

export interface PedidoCafeteria {
  id: string;
  sedeId: string;
  usuarioId: string;
  items: { itemId: string; nombre: string; cantidad: number; subtotal: number }[];
  total: number;
  estado: 'En preparación (Demo)' | 'Entregado';
  fecha: string;
}

export interface ConvenioComercial {
  id: string;
  marca: string;
  beneficio: string;
  vigencia: string;
  codigoDemo: string;
  activo: boolean;
}

export type SponsorArtDirection =
  | 'SPORT_PERFORMANCE'
  | 'PREMIUM_GOLD'
  | 'COURT_LIFESTYLE'
  | 'SPORT_TECHNOLOGY'
  | 'COMPETITION_NIGHT'
  | 'MINIMAL_LUXURY';

export type SponsorImageKey =
  | 'ace_point'
  | 'tennis_performance'
  | 'court_style'
  | 'sport_recovery'
  | 'match_point'
  | 'tennis_travel';

export interface CampanaPatrocinio {
  id: string;
  marca: string;
  titulo: string;
  titular?: string;
  descripcion?: string;
  ctaTexto?: string;
  estilo?: SponsorArtDirection;
  imagenKey?: SponsorImageKey;
  imagenUrl?: string;
  ubicacion: 'Home' | 'Canchas' | 'Reservas' | 'Ranking' | 'Torneos' | 'Tienda';
  sedeObjetivoId?: string;
  categoriaObjetivo?: RankingCategory;
  vigencia: string;
  fechaFin?: string;
  enlaceDemo: string;
  impresiones: number;
  clics: number;
  cierres?: number;
  activa: boolean;
  excluyeMenores: boolean;
}

export interface IncidenciaMantenimiento {
  id: string;
  sedeId: string;
  canchaId: string;
  titulo: string;
  detalle: string;
  prioridad: 'Alta' | 'Media' | 'Baja';
  estado: 'Abierta' | 'Resuelta';
  creadaEn: string;
}

export interface Notificacion {
  id: string;
  usuarioId: string; // 'ALL' o id específico
  titulo: string;
  mensaje: string;
  categoria:
    | 'Reserva'
    | 'Clima'
    | 'Comunidad'
    | 'Clase'
    | 'Ranking'
    | 'Sistema'
    | 'Espera'
    | 'Equipamiento'
    | 'Logro'
    | 'Reto';
  leida: boolean;
  fechaTexto: string;
}

export interface AuditoriaEntry {
  id: string;
  fecha: string;
  actor: string;
  rol: Role;
  accion: string;
  detalle: string;
  sedeId?: string;
}

export type VideoLocationId =
  | 'inicio'
  | 'bienvenida'
  | 'suscripcion_premium'
  | 'canchas'
  | 'clases'
  | 'mi_club'
  | 'academia_digital'
  | 'ranking'
  | 'tennis_coach'
  | 'marcador'
  | 'estadisticas_deportivas'
  | 'marketplace'
  | 'torneos'
  | 'actualidad_pro'
  | 'pro_shop'
  | 'afiliacion_instructores'
  | 'afiliacion_instalaciones'
  | 'centro_ayuda';

export interface VideoLocationConfig {
  id: VideoLocationId;
  titulo: string;
  textoAcceso: string;
  modulo: string;
  appModuleId?: AppModuleId;
  youtubeUrl: string;
  perfilesAutorizados: Role[];
  activo: boolean;
  descripcionDemo: string;
}

export interface VideoSystemConfig {
  habilitadoGlobal: boolean;
  modoSimulacionDemo: boolean;
  demoDefaultUrl?: string;
  ubicaciones: VideoLocationConfig[];
}

export type SplashFrequency = 'siempre_inicio' | 'una_vez_sesion' | 'una_vez_dia';

export interface SplashScreenConfig {
  activo: boolean;
  frecuencia: SplashFrequency;
  recursoPersonalizadoUrl: string;
  recursoTipo: 'video_optimizado' | 'gif';
  duracionMs: number;
}

export interface AppState {
  currentUserId: string;
  activeSedeId: string;
  isAuthenticated: boolean;
  serviceFeePct: number;
  usuarios: Usuario[];
  organizaciones: Organizacion[];
  sedes: Sede[];
  canchas: Cancha[];
  reservas: Reserva[];
  esperasCancha: EsperaCancha[];
  bloqueos: BloqueoCancha[];
  convocatorias: Convocatoria[];
  planificaciones: PlanificacionGrupo[];
  instructores: Instructor[];
  clases: ClaseProgramada[];
  partidos: PartidoResultado[];
  eventosPersonales: EventoPersonal[];
  objetivos: ObjetivoDeportivo[];
  equipamiento: Equipamiento[];
  logros: LogroDesbloqueado[];
  marcadores: MarcadorPartido[];
  preferenciasCompatibilidad: PreferenciaCompatibilidad[];
  retos: RetoCompetitivo[];
  torneos: Torneo[];
  ligas: Liga[];
  planesAcademia: PlanEntrenamiento[];
  reglasCoach: ReglaCoach[];
  contenidosActualidad: ContenidoEditorial[];
  publicacionesFeed: PublicacionFeed[];
  membresiaPlanes: MembresiaPlan[];
  membresiasUsuario: MembresiaUsuario[];
  bonosClase: BonoClase[];
  movimientosCredito: MovimientoCredito[];
  movimientosPuntos: MovimientoPuntos[];
  canjesBeneficio: CanjeBeneficio[];
  anunciosMarketplace: AnuncioMarketplace[];
  productosTienda: ProductoTienda[];
  pedidosTienda: PedidoTienda[];
  recursosAlquiler: RecursoAlquiler[];
  reservasAlquiler: ReservaAlquiler[];
  itemsCafeteria: ItemCafeteria[];
  pedidosCafeteria: PedidoCafeteria[];
  conveniosComerciales: ConvenioComercial[];
  campanasPatrocinio: CampanaPatrocinio[];
  incidencias: IncidenciaMantenimiento[];
  notificaciones: Notificacion[];
  auditoria: AuditoriaEntry[];
  patrociniosActivos: { id: string; marca: string; ubicacion: string; activo: boolean }[];
  videoConfig: VideoSystemConfig;
  splashConfig: SplashScreenConfig;
}

export interface IntegracionEstado {
  id: string;
  nombre: string;
  categoria: string;
  estado: 'No conectado · Adaptador demo' | 'Activo (Demo)';
  contrato: string;
  descripcion: string;
}

