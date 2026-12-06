import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  Flame,
  GraduationCap,
  Heart,
  Info,
  Lock,
  Newspaper,
  Ruler,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  Timer,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import type {
  EsperaCancha,
  Modality,
  ObjetivoDeportivo,
  PaymentMethod,
  RankingCategory,
  SkillLevel,
  SurfaceType,
} from '../../../types/tennis';
import {
  computeCompatibilityList,
  computeGoalProgress,
  computePlayerDashboard,
  computeRivalsAndDoubles,
  generateCoachRecommendations,
} from '../../../utils/plusLogic';
import { formatHour12, generateAgendaICS, getLeaderboard } from '../../../utils/tennisLogic';
import { HeaderBar } from '../../HeaderBar';
import { VideoAccessButton } from '../../VideoAccessButton';
import { PlayerAvatar } from '../../VisualAssets';
import { MatchShareButton, ScoreboardPanel } from './ScoreboardModal';

export type MiClubTab =
  | 'resumen'
  | 'historial'
  | 'rivales'
  | 'companeros'
  | 'agenda'
  | 'metas'
  | 'logros'
  | 'marcador'
  | 'coach'
  | 'actualidad'
  | 'privacidad';

interface MiClubViewProps {
  initialTab?: MiClubTab;
  tabNonce?: number;
  onBack?: () => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
  onOpenChallenges?: () => void;
  onOpenMatchesModule?: (mode: 'retos' | 'torneos' | 'ligas') => void;
  onOpenAcademyModule?: () => void;
  onOpenExploreCourts?: () => void;
}

const ALL_MILESTONES_CATALOG: {
  codigo: string;
  titulo: string;
  regla: string;
  categoria: 'Essential' | 'Plus';
}[] = [
  {
    codigo: 'PRIMER_TRIUNFO',
    titulo: 'Primera victoria confirmada',
    regla: '1 victoria en partido confirmado',
    categoria: 'Essential',
  },
  {
    codigo: 'CINCO_PARTIDOS',
    titulo: 'Jugador constante',
    regla: '5 partidos confirmados acumulados',
    categoria: 'Essential',
  },
  {
    codigo: 'META_CUMPLIDA',
    titulo: 'Meta alcanzada',
    regla: 'Completar un objetivo personal',
    categoria: 'Essential',
  },
  {
    codigo: 'EQUIPO_CUIDADO',
    titulo: 'Raqueta registrada',
    regla: 'Registrar 1 raqueta en equipamiento',
    categoria: 'Essential',
  },
  {
    codigo: 'DOBLES_ACTIVO',
    titulo: 'Espíritu de dobles',
    regla: '2 partidos de dobles confirmados',
    categoria: 'Plus',
  },
  {
    codigo: 'RACHA_VICTORIAS',
    titulo: 'Racha ganadora (3+)',
    regla: '3 victorias consecutivas confirmadas',
    categoria: 'Plus',
  },
];

export const MiClubView: React.FC<MiClubViewProps> = ({
  initialTab = 'resumen',
  tabNonce,
  onBack,
  onOpenMenu,
  onOpenNotifications,
  onOpenChat,
  onOpenChallenges,
  onOpenMatchesModule,
  onOpenAcademyModule,
  onOpenExploreCourts,
}) => {
  const {
    state,
    currentUser,
    activeSede,
    isModuleEnabled,
    reportMatchResult,
    editMatchResult,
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
    updateCompatibilityWeights,
    sendChallenge,
    toggleCoachRule,
    toggleFavoritePro,
    updateUserPreferences,
    cancelWaitlistEntry,
    claimWaitlistSlot,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<MiClubTab>(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, tabNonce]);

  // Filters E01/P02/E02
  const [mesFilter, setMesFilter] = useState<string>('ALL');
  const [tipoFilter, setTipoFilter] = useState<'Todos' | 'Competitivo' | 'Amistoso'>('Todos');
  const [superficieFilter, setSuperficieFilter] = useState<'Todas' | SurfaceType>('Todas');

  // Manual match form E02
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [mSource, setMSource] = useState<'externo' | 'club'>('externo');
  const [mRivalId, setMRivalId] = useState<string>('');
  const [mTipoManual, setMTipoManual] = useState<'Amistoso' | 'Competitivo'>('Amistoso');
  const [mRivalName, setMRivalName] = useState('');
  const [mScore, setMScore] = useState('6-4, 6-3');
  const [mWon, setMWon] = useState<'A' | 'B'>('A');
  const [mSurf, setMSurf] = useState<SurfaceType>('Dura (Hard Court)');
  const [mDur, setMDur] = useState(90);
  const [mNota, setMNota] = useState('');

  // Match detail & edit note modal E04
  const [detailMatchId, setDetailMatchId] = useState<string | null>(null);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');

  // Find partners Essential filters + invite
  const [partnerQuery, setPartnerQuery] = useState('');
  const [partnerNivel, setPartnerNivel] = useState<'Todos' | SkillLevel>('Todos');
  const [partnerSede, setPartnerSede] = useState<string>('Todas');
  const [partnerMod, setPartnerMod] = useState<'Todas' | Modality>('Todas');
  const [partnerFranja, setPartnerFranja] = useState<'Todas' | 'Mañana' | 'Tarde' | 'Noche'>('Todas');

  // Personal Event form E05 + waitlist claim modal
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState('2026-11-29');
  const [evHora, setEvHora] = useState('07:30');
  const [evDur, setEvDur] = useState(60);
  const [evTipo, setEvTipo] = useState<'Entrenamiento' | 'Partido externo' | 'Físico'>('Entrenamiento');
  const [claimTarget, setClaimTarget] = useState<EsperaCancha | null>(null);
  const [claimCanchaId, setClaimCanchaId] = useState('');
  const [claimHora, setClaimHora] = useState('18:00');
  const [claimMetodo, setClaimMetodo] = useState<PaymentMethod>('Yappy');
  const [claimError, setClaimError] = useState('');

  // Goal form + edit E06
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTipo, setGoalTipo] = useState<'partidos' | 'horas' | 'entrenamientos'>('partidos');
  const [goalPeriodo, setGoalPeriodo] = useState<'semanal' | 'mensual'>('mensual');
  const [goalMeta, setGoalMeta] = useState(5);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editGoalTitle, setEditGoalTitle] = useState('');
  const [editGoalTipo, setEditGoalTipo] = useState<ObjetivoDeportivo['tipo']>('partidos');
  const [editGoalPeriodo, setEditGoalPeriodo] = useState<ObjetivoDeportivo['periodo']>('mensual');
  const [editGoalMeta, setEditGoalMeta] = useState(5);

  // Equipment form E07
  const [showAddEquip, setShowAddEquip] = useState(false);
  const [eqMarca, setEqMarca] = useState('Head');
  const [eqModelo, setEqModelo] = useState('Radical MP');
  const [eqCuerda, setEqCuerda] = useState('Hawk Touch 1.25');
  const [eqTension, setEqTension] = useState(52);
  const [eqIntervalo, setEqIntervalo] = useState(20);
  const [eqCalzado, setEqCalzado] = useState('Asics Gel Resolution');

  // Compatibility weights P01
  const userWeights = state.preferenciasCompatibilidad.find((p) => p.usuarioId === currentUser.id) || {
    usuarioId: currentUser.id,
    pesoNivel: 40,
    pesoDisponibilidad: 25,
    pesoUbicacion: 15,
    pesoModalidad: 10,
    pesoAsistencia: 10,
  };
  const [wNivel, setWNivel] = useState(userWeights.pesoNivel);
  const [wDisp, setWDisp] = useState(userWeights.pesoDisponibilidad);
  const [showWeights, setShowWeights] = useState(false);

  // Actualidad filter P11
  const [newsCat, setNewsCat] = useState<string>('Todas');

  // Module flags (mi_club is permanent Essential core and never hidden)
  const analiticaEnabled = isModuleEnabled('analitica');
  const compatEnabled = isModuleEnabled('compatibilidad');
  const retosEnabled = isModuleEnabled('retos');
  const torneosEnabled = isModuleEnabled('torneos');
  const ligasEnabled = isModuleEnabled('ligas');
  const academiaEnabled = isModuleEnabled('academia');
  const gamifEnabled = isModuleEnabled('gamificacion');
  const coachEnabled = isModuleEnabled('tennis_coach');
  const actualidadEnabled = isModuleEnabled('actualidad');
  const marcadorEnabled = isModuleEnabled('marcador_personal');
  const waitlistEnabled = isModuleEnabled('lista_espera');

  const availableMonths = useMemo(() => {
    const months = new Set<string>(['2026-11', '2026-10']);
    for (const p of state.partidos) {
      if (p.equipoAIds.includes(currentUser.id) || p.equipoBIds.includes(currentUser.id)) {
        months.add(p.fecha.slice(0, 7));
      }
    }
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [state.partidos, currentUser.id]);

  const dashboard = useMemo(
    () =>
      computePlayerDashboard(state.partidos, currentUser.id, {
        mesFilter,
        tipoFilter,
        superficieFilter,
        usuarios: state.usuarios,
      }),
    [state.partidos, state.usuarios, currentUser.id, mesFilter, tipoFilter, superficieFilter]
  );

  const myRankPos = useMemo(() => {
    const board = getLeaderboard(state.usuarios, currentUser.categoria, 'ALL');
    const idx = board.findIndex((u) => u.id === currentUser.id);
    return idx >= 0 ? idx + 1 : null;
  }, [state.usuarios, currentUser.categoria, currentUser.id]);

  const { rivales, parejasDobles } = useMemo(
    () => computeRivalsAndDoubles(state.partidos, state.usuarios, currentUser.id),
    [state.partidos, state.usuarios, currentUser.id]
  );

  const myMatches = useMemo(() => {
    return state.partidos
      .filter((p) => {
        const mine = p.equipoAIds.includes(currentUser.id) || p.equipoBIds.includes(currentUser.id);
        if (!mine) return false;
        if (mesFilter !== 'ALL' && !p.fecha.startsWith(mesFilter)) return false;
        if (tipoFilter !== 'Todos' && p.tipo !== tipoFilter) return false;
        if (superficieFilter !== 'Todas' && p.superficie !== superficieFilter) return false;
        return true;
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [state.partidos, currentUser.id, mesFilter, tipoFilter, superficieFilter]);

  const myGoals = state.objetivos.filter((o) => o.usuarioId === currentUser.id);
  const myEquipment = state.equipamiento.filter((e) => e.usuarioId === currentUser.id);
  const myAchievements = state.logros.filter((l) => l.usuarioId === currentUser.id);
  const myPersonalEvents = state.eventosPersonales.filter((e) => e.usuarioId === currentUser.id);

  const clubRivals = useMemo(
    () =>
      state.usuarios.filter(
        (u) =>
          u.rol === 'jugador' &&
          u.id !== currentUser.id &&
          Boolean(u.esMenor) === Boolean(currentUser.esMenor)
      ),
    [state.usuarios, currentUser.id, currentUser.esMenor]
  );

  const myWaitlist = useMemo(
    () =>
      waitlistEnabled
        ? state.esperasCancha.filter(
            (e) =>
              e.usuarioId === currentUser.id &&
              (e.estado === 'Activa' || e.estado === 'Turno disponible')
          )
        : [],
    [waitlistEnabled, state.esperasCancha, currentUser.id]
  );

  const myConvWaitlists = useMemo(
    () =>
      state.convocatorias.filter((c) => c.listaEsperaIds.includes(currentUser.id)),
    [state.convocatorias, currentUser.id]
  );

  const unifiedAgenda = useMemo(() => {
    const items: {
      id: string;
      fecha: string;
      horaInicio: string;
      duracionMin: number;
      titulo: string;
      origen: 'Reserva' | 'Clase' | 'Partido' | 'Convocatoria' | 'Personal';
      ubicacion: string;
      eventId?: string;
    }[] = [];

    for (const r of state.reservas) {
      if (r.usuarioId === currentUser.id && r.estado !== 'Cancelada') {
        const sede = state.sedes.find((s) => s.id === r.sedeId);
        const cancha = state.canchas.find((c) => c.id === r.canchaId);
        items.push({
          id: r.id,
          fecha: r.fecha,
          horaInicio: r.horaInicio,
          duracionMin: r.duracionMin,
          titulo: `${cancha?.nombre || 'Cancha'} · ${r.modalidad} (${r.codigo})`,
          origen: 'Reserva',
          ubicacion: sede?.nombre || 'Sede',
        });
      }
    }

    for (const c of state.clases) {
      if (c.alumnosIds.includes(currentUser.id) && c.estado !== 'Cancelada') {
        const sede = state.sedes.find((s) => s.id === c.sedeId);
        items.push({
          id: c.id,
          fecha: c.fecha,
          horaInicio: c.horaInicio,
          duracionMin: c.duracionMin,
          titulo: c.titulo,
          origen: 'Clase',
          ubicacion: sede?.nombre || 'Sede',
        });
      }
    }

    for (const conv of state.convocatorias) {
      if (conv.jugadoresIds.includes(currentUser.id) && conv.estado !== 'Cancelada') {
        const sede = state.sedes.find((s) => s.id === conv.sedeId);
        items.push({
          id: `conv_${conv.id}`,
          fecha: conv.fecha,
          horaInicio: conv.horaInicio,
          duracionMin: conv.duracionMin,
          titulo: conv.titulo,
          origen: 'Convocatoria',
          ubicacion: sede?.nombre || 'Sede',
        });
      }
    }

    for (const reto of state.retos) {
      if (
        reto.estado === 'Aceptado' &&
        (reto.retadorId === currentUser.id || reto.retadoId === currentUser.id)
      ) {
        const otherId = reto.retadorId === currentUser.id ? reto.retadoId : reto.retadorId;
        const otherName = state.usuarios.find((u) => u.id === otherId)?.nombre || 'Rival';
        const sede = state.sedes.find((s) => s.id === reto.sedeId);
        items.push({
          id: `reto_${reto.id}`,
          fecha: reto.fechaPropuesta,
          horaInicio: reto.horaPropuesta,
          duracionMin: 90,
          titulo: `Reto ${reto.modalidad} vs ${otherName}`,
          origen: 'Partido',
          ubicacion: sede?.nombre || 'Sede',
        });
      }
    }

    for (const ev of myPersonalEvents) {
      const sede = state.sedes.find((s) => s.id === ev.sedeId);
      items.push({
        id: ev.id,
        fecha: ev.fecha,
        horaInicio: ev.horaInicio,
        duracionMin: ev.duracionMin,
        titulo: `${ev.titulo} (${ev.tipo})`,
        origen: 'Personal',
        ubicacion: sede?.nombre || 'Actividad personal',
        eventId: ev.id,
      });
    }

    return items.sort((a, b) => `${a.fecha}${a.horaInicio}`.localeCompare(`${b.fecha}${b.horaInicio}`));
  }, [
    state.reservas,
    state.clases,
    state.convocatorias,
    state.retos,
    state.sedes,
    state.canchas,
    state.usuarios,
    myPersonalEvents,
    currentUser.id,
  ]);

  const compatMap = useMemo(() => {
    if (!compatEnabled) return new Map<string, ReturnType<typeof computeCompatibilityList>[number]>();
    const list = computeCompatibilityList(currentUser, state.usuarios, {
      ...userWeights,
      pesoNivel: wNivel,
      pesoDisponibilidad: wDisp,
    });
    return new Map(list.map((item) => [item.candidate.id, item]));
  }, [compatEnabled, currentUser, state.usuarios, userWeights, wNivel, wDisp]);

  const filteredPartners = useMemo(() => {
    return state.usuarios
      .filter((cand) => {
        if (cand.rol !== 'jugador' || cand.id === currentUser.id) return false;
        if (cand.perfilPublico === false || cand.mostrarEnBuscador === false) return false;
        if (
          currentUser.bloqueadosIds?.includes(cand.id) ||
          cand.bloqueadosIds?.includes(currentUser.id)
        ) {
          return false;
        }
        if (Boolean(currentUser.esMenor) !== Boolean(cand.esMenor)) return false;
        if (partnerNivel !== 'Todos' && cand.nivel !== partnerNivel) return false;
        if (partnerSede !== 'Todas' && !cand.favoritosSedes.includes(partnerSede)) return false;
        if (
          partnerMod !== 'Todas' &&
          !(cand.preferenciasModalidad || []).includes(partnerMod)
        ) {
          return false;
        }
        if (
          partnerFranja !== 'Todas' &&
          !(cand.disponibilidad?.franjas || []).some((f) => f.includes(partnerFranja))
        ) {
          return false;
        }
        if (partnerQuery.trim()) {
          const q = partnerQuery.toLowerCase();
          return (
            cand.nombre.toLowerCase().includes(q) ||
            cand.distrito.toLowerCase().includes(q) ||
            cand.nivel.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (compatEnabled) {
          const sa = compatMap.get(a.id)?.scoreTotal ?? -1;
          const sb = compatMap.get(b.id)?.scoreTotal ?? -1;
          if (sb !== sa) return sb - sa;
        }
        return (b.elo[b.categoria] ?? 1500) - (a.elo[a.categoria] ?? 1500);
      });
  }, [
    state.usuarios,
    currentUser,
    partnerNivel,
    partnerSede,
    partnerMod,
    partnerFranja,
    partnerQuery,
    compatEnabled,
    compatMap,
  ]);

  const coachRecs = useMemo(() => {
    if (!coachEnabled) return [];
    return generateCoachRecommendations(state, currentUser.id);
  }, [coachEnabled, state, currentUser.id]);

  const handleDownloadICS = () => {
    const ics = generateAgendaICS(unifiedAgenda);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agenda-tenis-club-${currentUser.nombre.toLowerCase().replace(/\s+/g, '-')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Agenda exportada en formato .ics');
  };

  const tabsList: { id: MiClubTab; label: string; plus?: boolean }[] = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'historial', label: 'Historial' },
    { id: 'rivales', label: 'Rivales y Dobles' },
    { id: 'companeros', label: 'Compañeros' },
    { id: 'agenda', label: 'Agenda' },
    { id: 'metas', label: 'Metas y Equipo' },
    { id: 'logros', label: 'Logros' },
    ...(marcadorEnabled ? [{ id: 'marcador' as const, label: 'Marcador' }] : []),
    ...(coachEnabled ? [{ id: 'coach' as const, label: 'Coach', plus: true }] : []),
    ...(actualidadEnabled ? [{ id: 'actualidad' as const, label: 'Actualidad', plus: true }] : []),
    { id: 'privacidad', label: 'Privacidad' },
  ];

  const hasAnyPlusModule =
    retosEnabled || torneosEnabled || ligasEnabled || academiaEnabled || coachEnabled;

  const detailMatch = detailMatchId
    ? state.partidos.find((m) => m.id === detailMatchId)
    : undefined;

  return (
    <div className="flex flex-col min-h-full bg-[#F4F6F9]">
      <HeaderBar
        variant="net"
        onBack={onBack}
        onOpenMenu={onOpenMenu}
        onOpenNotifications={onOpenNotifications}
        onOpenChat={onOpenChat}
      >
        <div className="pb-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-extrabold text-white leading-tight flex items-center gap-1.5">
                <Activity className="w-5 h-5 text-[#B6E22E]" />
                <span>Mi Club</span>
              </h1>
              <p className="text-xs text-white/80">
                Panel deportivo personal · {currentUser.categoria} · Nivel {currentUser.nivel}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <VideoAccessButton locationId="mi_club" variant="dark-header" />
              {currentUser.esMenor && (
                <span className="shrink-0 rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                  Modo Junior
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 pt-1" role="tablist" aria-label="Secciones de Mi Club">
          {tabsList.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
                tab === t.id
                  ? 'bg-[#B6E22E] text-[#16223B]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {t.label}
              {t.plus ? ' +' : ''}
            </button>
          ))}
        </div>
      </HeaderBar>

      <div className="flex-1 p-4 space-y-4 pb-8">
        {/* TAB 1: RESUMEN DEPORTIVO */}
        {tab === 'resumen' && (
          <div className="space-y-3.5">
            {currentUser.esMenor && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Cuenta Junior protegida: tus datos públicos y visibilidad de emparejamiento se limitan a categoría Junior con tutor.
                </span>
              </div>
            )}

            <div className="rounded-2xl bg-white p-3 border border-slate-100 flex flex-wrap gap-2">
              <select
                aria-label="Filtrar por mes"
                value={mesFilter}
                onChange={(e) => setMesFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
              >
                <option value="ALL">Todos los meses</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filtrar por tipo"
                value={tipoFilter}
                onChange={(e) => setTipoFilter(e.target.value as 'Todos' | 'Competitivo' | 'Amistoso')}
                className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
              >
                <option value="Todos">Todos</option>
                <option value="Competitivo">Competitivos</option>
                <option value="Amistoso">Amistosos</option>
              </select>
              <select
                aria-label="Filtrar por superficie"
                value={superficieFilter}
                onChange={(e) => setSuperficieFilter(e.target.value as 'Todas' | SurfaceType)}
                className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
              >
                <option value="Todas">Todas las superficies</option>
                <option value="Dura (Hard Court)">Dura</option>
                <option value="Arcilla">Arcilla</option>
                <option value="Césped Sintético">Césped Sintético</option>
              </select>
            </div>

            {/* Essential KPI Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-white p-3 border border-slate-100 shadow-sm text-center">
                <span className="block text-[10px] font-bold text-slate-400">PARTIDOS</span>
                <span className="block text-xl font-extrabold text-[#1E2B45] tabular-nums">
                  {dashboard.partidosConfirmados}
                </span>
                <span className="text-[10px] text-[#5E8210] font-bold">
                  {dashboard.victorias}V – {dashboard.derrotas}D
                </span>
              </div>
              <div className="rounded-2xl bg-white p-3 border border-slate-100 shadow-sm text-center">
                <span className="block text-[10px] font-bold text-slate-400">EFECTIVIDAD</span>
                <span className="block text-xl font-extrabold text-[#1E2B45] tabular-nums">
                  {dashboard.efectividadPct !== null ? `${dashboard.efectividadPct}%` : '—'}
                </span>
                <span className="text-[10px] text-slate-500 font-semibold">
                  Racha: {dashboard.rachaActual.tipo === 'N/A' ? 'N/A' : `${dashboard.rachaActual.tipo}${dashboard.rachaActual.cantidad}`}
                </span>
              </div>
              <div className="rounded-2xl bg-white p-3 border border-slate-100 shadow-sm text-center">
                <span className="block text-[10px] font-bold text-slate-400">HORAS / ELO</span>
                <span className="block text-xl font-extrabold text-[#1E2B45] tabular-nums">
                  {dashboard.horasRegistradas}h
                </span>
                <span className="text-[10px] text-slate-500 font-semibold">
                  {myRankPos ? `#${myRankPos}` : '—'} · Elo {currentUser.elo[currentUser.categoria] ?? 1500}
                </span>
              </div>
            </div>

            {dashboard.partidosSinDuracion > 0 && (
              <p className="text-[10.5px] text-slate-500 px-1">
                Nota: {dashboard.partidosSinDuracion} partido(s) antiguo(s) sin duración explícita no suman horas artificiales.
              </p>
            )}

            {/* Essential Monthly Evolution */}
            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-[#6E9214]" />
                  Evolución de partidos por período
                </h3>
                <div className="flex items-center gap-2">
                  <VideoAccessButton locationId="estadisticas_deportivas" variant="light-card" />
                  <span className="text-[10px] font-bold text-slate-500">
                    Mejor racha: {dashboard.mejorRachaVictorias}V
                  </span>
                </div>
              </div>

              {dashboard.mensualSeries.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aún no hay partidos confirmados en el filtro seleccionado.
                </p>
              ) : (
                <div className="space-y-2">
                  {dashboard.mensualSeries.map((m) => (
                    <div key={m.mes} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span>{m.mes}</span>
                        <span className="tabular-nums">
                          {m.victorias}/{m.partidos} ganados ({m.horas}h)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-[#B6E22E]"
                          style={{
                            width: `${Math.round((m.victorias / Math.max(1, m.partidos)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Plus Analítica P02 */}
              {analiticaEnabled ? (
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-extrabold text-[#273758]">Analítica Avanzada (Plus)</span>
                    <span className="font-bold text-[#5E8210] tabular-nums">
                      Tie-breaks: {dashboard.tieBreaksGanados}/{dashboard.tieBreaksJugados}
                    </span>
                  </div>
                  {dashboard.porSuperficie.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {dashboard.porSuperficie.map((s) => (
                        <div key={s.superficie} className="rounded-xl bg-[#F4F6F9] p-2.5 text-[11px]">
                          <span className="block font-bold text-[#1E2B45] truncate">{s.superficie}</span>
                          <span className="text-slate-600 tabular-nums">
                            {s.victorias}/{s.jugados} · {s.efectividadPct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[10.5px] text-slate-400 pt-1 border-t border-slate-100">
                  Resumen esencial activo · Desglose Plus por superficie y tie-breaks desactivado en esta sede.
                </p>
              )}
            </div>

            {/* Ultimos resultados */}
            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#1E2B45]">Últimos resultados confirmados</h3>
                <button
                  type="button"
                  onClick={() => setTab('historial')}
                  className="text-[11px] font-bold text-[#5E8210] cursor-pointer"
                >
                  Ver historial →
                </button>
              </div>
              {dashboard.ultimosCinco.length === 0 ? (
                <p className="text-xs text-slate-500">Sin partidos confirmados aún en este filtro.</p>
              ) : (
                dashboard.ultimosCinco.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDetailMatchId(m.id)}
                    className="w-full text-left flex items-center justify-between text-xs border-b last:border-0 border-slate-100 pb-2 last:pb-0 cursor-pointer hover:bg-slate-50 rounded-lg px-1 transition"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#1E2B45] block truncate">vs {m.rivalLabel}</span>
                      <span className="text-[10.5px] text-slate-500">
                        {m.fecha} · {m.modalidad} · {m.tipo}
                      </span>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <span className="font-mono font-extrabold text-[#1E2B45] block">{m.marcador}</span>
                      <span className={`text-[10px] font-extrabold ${m.gano ? 'text-[#5E8210]' : 'text-rose-600'}`}>
                        {m.gano ? 'Victoria' : 'Derrota'}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Item #11: Direct Links to Enabled Plus Modules (no duplicate records) */}
            {hasAnyPlusModule && (
              <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#6E9214]" />
                    Accesos Plus vinculados
                  </h3>
                  <span className="text-[10px] font-semibold text-slate-400">
                    Mismos registros del club
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {retosEnabled && onOpenMatchesModule && (
                    <button
                      type="button"
                      onClick={() => onOpenMatchesModule('retos')}
                      className="rounded-xl bg-[#F4F6F9] hover:bg-slate-200/70 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Swords className="w-4 h-4 text-[#273758] shrink-0" />
                        <span className="text-xs font-bold text-[#1E2B45] truncate">Retos</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  )}
                  {torneosEnabled && onOpenMatchesModule && (
                    <button
                      type="button"
                      onClick={() => onOpenMatchesModule('torneos')}
                      className="rounded-xl bg-[#F4F6F9] hover:bg-slate-200/70 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Trophy className="w-4 h-4 text-[#6E9214] shrink-0" />
                        <span className="text-xs font-bold text-[#1E2B45] truncate">Torneos</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  )}
                  {ligasEnabled && onOpenMatchesModule && (
                    <button
                      type="button"
                      onClick={() => onOpenMatchesModule('ligas')}
                      className="rounded-xl bg-[#F4F6F9] hover:bg-slate-200/70 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Award className="w-4 h-4 text-[#273758] shrink-0" />
                        <span className="text-xs font-bold text-[#1E2B45] truncate">Ligas y Ladder</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  )}
                  {academiaEnabled && onOpenAcademyModule && (
                    <button
                      type="button"
                      onClick={onOpenAcademyModule}
                      className="rounded-xl bg-[#F4F6F9] hover:bg-slate-200/70 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GraduationCap className="w-4 h-4 text-[#273758] shrink-0" />
                        <span className="text-xs font-bold text-[#1E2B45] truncate">Academia</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  )}
                  {coachEnabled && (
                    <button
                      type="button"
                      onClick={() => setTab('coach')}
                      className="rounded-xl bg-[#16223B] text-white p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer col-span-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="w-4 h-4 text-[#B6E22E] shrink-0" />
                        <span className="text-xs font-extrabold truncate">
                          Tennis Coach · Recomendaciones basadas en tus datos
                        </span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#B6E22E] shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Quick shortcuts for Essential modules */}
            <div className="grid grid-cols-2 gap-2.5">
              {marcadorEnabled && (
                <button
                  type="button"
                  onClick={() => setTab('marcador')}
                  className="rounded-2xl bg-white border border-slate-100 p-3 text-left flex items-center justify-between gap-2 shadow-sm cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Timer className="w-4 h-4 text-[#5E8210] shrink-0" />
                    <span className="text-xs font-extrabold text-[#1E2B45] truncate">Marcador</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setTab('privacidad')}
                className="rounded-2xl bg-white border border-slate-100 p-3 text-left flex items-center justify-between gap-2 shadow-sm cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="w-4 h-4 text-[#273758] shrink-0" />
                  <span className="text-xs font-extrabold text-[#1E2B45] truncate">Privacidad</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: HISTORIAL DE PARTIDOS */}
        {tab === 'historial' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#1E2B45]">Historial completo</h3>
                <p className="text-[11px] text-slate-500">
                  Amistosos, competitivos y externos ({myMatches.length})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!mRivalId && clubRivals[0]) setMRivalId(clubRivals[0].id);
                  setShowAddMatch((v) => !v);
                }}
                className="rounded-xl bg-[#B6E22E] px-3 py-2 text-xs font-extrabold text-[#16223B] cursor-pointer"
              >
                + Registrar partido
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(['Todos', 'Competitivo', 'Amistoso'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTipoFilter(t)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer ${
                    tipoFilter === t
                      ? 'bg-[#273758] text-white border-[#273758]'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {showAddMatch && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const isExt = mSource === 'externo';
                  const res = reportMatchResult({
                    sedeId: activeSede.id,
                    modalidad: 'Individual',
                    tipo: isExt ? 'Amistoso' : mTipoManual,
                    categoria: currentUser.categoria as RankingCategory,
                    rivalId: isExt ? undefined : mRivalId || clubRivals[0]?.id,
                    rivalExternalName: isExt ? mRivalName || 'Jugador externo' : undefined,
                    marcadorSets: mScore,
                    ganadorEquipo: mWon,
                    superficie: mSurf,
                    duracionMin: mDur,
                    esExternoNoVerificado: isExt,
                    notaPrivada: mNota,
                  });
                  if (res.ok) {
                    setShowAddMatch(false);
                    setMRivalName('');
                    setMNota('');
                  }
                }}
                className="rounded-2xl bg-white p-4 border border-slate-100 space-y-2.5"
              >
                <p className="text-xs font-extrabold text-[#1E2B45]">
                  Registro manual de partido
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMSource('externo')}
                    className={`rounded-xl py-1.5 text-[11px] font-bold border cursor-pointer ${
                      mSource === 'externo'
                        ? 'bg-[#273758] text-white border-[#273758]'
                        : 'bg-[#F4F6F9] text-slate-600 border-slate-200'
                    }`}
                  >
                    Rival externo (Amistoso)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMSource('club')}
                    className={`rounded-xl py-1.5 text-[11px] font-bold border cursor-pointer ${
                      mSource === 'club'
                        ? 'bg-[#273758] text-white border-[#273758]'
                        : 'bg-[#F4F6F9] text-slate-600 border-slate-200'
                    }`}
                  >
                    Jugador del club
                  </button>
                </div>

                {mSource === 'externo' ? (
                  <input
                    type="text"
                    value={mRivalName}
                    onChange={(e) => setMRivalName(e.target.value)}
                    placeholder="Nombre del rival externo"
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={mRivalId || clubRivals[0]?.id || ''}
                      onChange={(e) => setMRivalId(e.target.value)}
                      className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold"
                    >
                      {clubRivals.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.nombre}
                        </option>
                      ))}
                    </select>
                    <select
                      value={mTipoManual}
                      onChange={(e) => setMTipoManual(e.target.value as 'Amistoso' | 'Competitivo')}
                      className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold"
                    >
                      <option value="Amistoso">Amistoso</option>
                      <option value="Competitivo">Competitivo (Elo)</option>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={mScore}
                    onChange={(e) => setMScore(e.target.value)}
                    placeholder="6-4, 6-3"
                    required
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                  />
                  <select
                    value={mWon}
                    onChange={(e) => setMWon(e.target.value as 'A' | 'B')}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
                  >
                    <option value="A">Gané el partido</option>
                    <option value="B">Perdí el partido</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={mSurf}
                    onChange={(e) => setMSurf(e.target.value as SurfaceType)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option value="Dura (Hard Court)">Dura (Hard Court)</option>
                    <option value="Arcilla">Arcilla</option>
                    <option value="Césped Sintético">Césped Sintético</option>
                  </select>
                  <input
                    type="number"
                    min={15}
                    value={mDur}
                    onChange={(e) => setMDur(Number(e.target.value))}
                    placeholder="Minutos"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={mNota}
                  onChange={(e) => setMNota(e.target.value)}
                  placeholder="Nota privada táctica (opcional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#273758] py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  Guardar en historial personal
                </button>
              </form>
            )}

            {myMatches.length === 0 ? (
              <div className="rounded-2xl bg-white p-6 text-center text-xs text-slate-500 border border-slate-100">
                No tienes partidos registrados con los filtros actuales.
              </div>
            ) : (
              myMatches.map((m) => {
                const sede = state.sedes.find((s) => s.id === m.sedeId);
                const teamA = m.equipoAIds
                  .map((id) => state.usuarios.find((u) => u.id === id)?.nombre || 'Jugador')
                  .concat(m.equipoANombresExternos || [])
                  .join(' / ');
                const teamB = m.equipoBIds
                  .map((id) => state.usuarios.find((u) => u.id === id)?.nombre || 'Rival')
                  .concat(m.equipoBNombresExternos || [])
                  .join(' / ');
                return (
                  <div key={m.id} className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-slate-400 block truncate">
                          {m.fecha} · {sede?.nombre || 'Sede'} · {m.modalidad} · {m.superficie || 'Dura'}
                        </span>
                        <p className="text-xs font-extrabold text-[#1E2B45]">
                          {teamA} vs {teamB}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-extrabold text-[#273758] shrink-0">
                        {m.marcadorSets}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`rounded-md px-2 py-0.5 font-extrabold ${
                            m.estado === 'Confirmado'
                              ? 'bg-[#ECFCCB] text-[#4E7006]'
                              : m.estado === 'Disputado'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {m.esExternoNoVerificado ? 'Externo' : m.estado}
                        </span>
                        <span className="text-slate-500">
                          {m.tipo}
                          {m.duracionMin ? ` · ${m.duracionMin} min` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailMatchId(m.id)}
                          className="rounded-lg bg-[#F4F6F9] px-2 py-1 text-[10.5px] font-bold text-[#273758] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          Detalle
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMatchId(m.id);
                            setEditNoteText(m.notaPrivada || '');
                          }}
                          className="rounded-lg bg-slate-100 px-2 py-1 text-[10.5px] font-bold text-[#1E2B45] cursor-pointer"
                        >
                          Nota
                        </button>
                        <MatchShareButton
                          match={m}
                          usuarios={state.usuarios}
                          sedeNombre={sede?.nombre || 'Sede'}
                          esMenor={Boolean(currentUser.esMenor)}
                        />
                      </div>
                    </div>
                    {m.notaPrivada && (
                      <p className="rounded-xl bg-[#F4F6F9] px-2.5 py-1.5 text-[11px] text-slate-600">
                        Nota privada: {m.notaPrivada}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3 & 4: MIS RIVALES Y PAREJAS DE DOBLES */}
        {tab === 'rivales' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center justify-between">
                <span>Mis rivales (Historial H2H)</span>
                {analiticaEnabled && (
                  <span className="text-[10px] font-bold text-[#5E8210]">Comparativa Plus activa</span>
                )}
              </h3>
              {rivales.length === 0 ? (
                <p className="text-xs text-slate-500">Sin enfrentamientos individuales confirmados aún.</p>
              ) : (
                rivales.map((r) => {
                  const rivalUser = state.usuarios.find((u) => u.id === r.rivalId);
                  const rivalElo = rivalUser ? rivalUser.elo[currentUser.categoria] ?? 1500 : null;
                  const myElo = currentUser.elo[currentUser.categoria] ?? 1500;
                  const winPct = Math.round((r.ganados / Math.max(1, r.jugados)) * 100);
                  const safeToChallenge =
                    retosEnabled &&
                    rivalUser &&
                    Boolean(rivalUser.esMenor) === Boolean(currentUser.esMenor);
                  return (
                    <div key={r.rivalId} className="rounded-xl bg-[#F4F6F9] p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PlayerAvatar
                            nombre={r.nombre}
                            seed={rivalUser?.avatarSeed}
                            avatarUrl={rivalUser?.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <span className="font-extrabold text-[#1E2B45] block truncate">{r.nombre}</span>
                            <span className="text-[10.5px] text-slate-500 block truncate">
                              {r.ultimosMarcadores.join(' · ')}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-extrabold text-[#5E8210] tabular-nums">
                            {r.ganados}V – {r.perdidos}D
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {r.jugados} partidos ({winPct}%)
                          </span>
                        </div>
                      </div>
                      {analiticaEnabled && rivalElo !== null && (
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70 text-[10.5px]">
                          <span className="text-slate-600">
                            Comparativa Elo: Tú <strong>{myElo}</strong> vs {rivalElo} (
                            {myElo >= rivalElo ? `+${myElo - rivalElo}` : `${myElo - rivalElo}`})
                          </span>
                          {safeToChallenge && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = sendChallenge({
                                  retadoId: r.rivalId,
                                  sedeId: activeSede.id,
                                  modalidad: 'Individual',
                                  tipo: 'Competitivo',
                                  reglas: 'Mejor de 3 sets con tie-break',
                                  fechaPropuesta: '2026-12-01',
                                  horaPropuesta: '18:00',
                                });
                                if (res.ok && onOpenChallenges) onOpenChallenges();
                              }}
                              className="rounded-lg bg-[#273758] px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                            >
                              Retar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center justify-between">
                <span>Parejas de dobles</span>
                {analiticaEnabled && (
                  <span className="text-[10px] font-bold text-[#5E8210]">Rendimiento en pareja (Plus)</span>
                )}
              </h3>
              {parejasDobles.length === 0 ? (
                <p className="text-xs text-slate-500">Sin partidos de dobles confirmados aún.</p>
              ) : (
                parejasDobles.map((p) => {
                  const partnerUser = state.usuarios.find((u) => u.id === p.partnerId);
                  const diffVsAvg =
                    dashboard.efectividadPct !== null
                      ? p.efectividadPct - dashboard.efectividadPct
                      : 0;
                  return (
                    <div key={p.partnerId} className="rounded-xl bg-[#F4F6F9] p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PlayerAvatar
                            nombre={p.nombre}
                            seed={partnerUser?.avatarSeed}
                            avatarUrl={partnerUser?.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <span className="font-extrabold text-[#1E2B45] block truncate">
                              {p.nombre}
                            </span>
                            <span className="text-[10.5px] text-slate-500">
                              {p.jugadosJuntos} partido(s) juntos · {p.ganadosJuntos} victoria(s)
                            </span>
                          </div>
                        </div>
                        <span className="font-extrabold text-[#273758] tabular-nums shrink-0">
                          {p.efectividadPct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-[#B6E22E]" style={{ width: `${p.efectividadPct}%` }} />
                      </div>
                      {analiticaEnabled && (
                        <div className="flex items-center justify-between text-[10.5px] text-slate-600 pt-0.5">
                          <span>
                            Sinergia vs tu promedio: {diffVsAvg >= 0 ? `+${diffVsAvg}%` : `${diffVsAvg}%`}
                          </span>
                          {partnerUser &&
                            Boolean(partnerUser.esMenor) === Boolean(currentUser.esMenor) &&
                            partnerUser.mostrarEnBuscador !== false && (
                              <button
                                type="button"
                                onClick={() => invitePartner(p.partnerId, 'Dobles')}
                                className="rounded-lg bg-[#B6E22E] px-2.5 py-1 text-[10px] font-extrabold text-[#16223B] cursor-pointer"
                              >
                                Invitar dobles
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 5: BUSCAR COMPAÑEROS (Essential filtros + Plus compatibilidad + invitaciones) */}
        {tab === 'companeros' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-white p-3.5 border border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#6E9214]" />
                  {compatEnabled ? 'Buscar compañeros · Compatibilidad Plus' : 'Buscar compañeros (Filtros Essential)'}
                </span>
                {compatEnabled && (
                  <button
                    type="button"
                    onClick={() => setShowWeights((v) => !v)}
                    className="text-[11px] font-bold text-[#273758] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Pesos
                  </button>
                )}
              </div>

              <div className="flex items-center rounded-xl bg-[#F4F6F9] px-3 py-2">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="search"
                  value={partnerQuery}
                  onChange={(e) => setPartnerQuery(e.target.value)}
                  placeholder="Buscar por nombre o distrito..."
                  className="ml-2 w-full bg-transparent text-xs text-[#1E2B45] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="Filtrar por nivel"
                  value={partnerNivel}
                  onChange={(e) => setPartnerNivel(e.target.value as 'Todos' | SkillLevel)}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
                >
                  <option value="Todos">Nivel: Todos</option>
                  <option value="Principiante">Principiante</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                  <option value="Pro">Pro</option>
                </select>
                <select
                  aria-label="Filtrar por club"
                  value={partnerSede}
                  onChange={(e) => setPartnerSede(e.target.value)}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
                >
                  <option value="Todas">Club: Todos</option>
                  {state.sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filtrar por modalidad"
                  value={partnerMod}
                  onChange={(e) => setPartnerMod(e.target.value as 'Todas' | Modality)}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
                >
                  <option value="Todas">Modalidad: Todas</option>
                  <option value="Individual">Individual</option>
                  <option value="Dobles">Dobles</option>
                  <option value="Dobles mixto">Dobles mixto</option>
                </select>
                <select
                  aria-label="Filtrar por franja"
                  value={partnerFranja}
                  onChange={(e) =>
                    setPartnerFranja(e.target.value as 'Todas' | 'Mañana' | 'Tarde' | 'Noche')
                  }
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
                >
                  <option value="Todas">Horario: Cualquiera</option>
                  <option value="Mañana">Mañana</option>
                  <option value="Tarde">Tarde</option>
                  <option value="Noche">Noche</option>
                </select>
              </div>

              {compatEnabled && showWeights && (
                <div className="rounded-xl bg-[#F4F6F9] p-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span>Peso Nivel: {wNivel}%</span>
                    <input type="range" min={10} max={70} value={wNivel} onChange={(e) => setWNivel(Number(e.target.value))} />
                  </div>
                  <div className="flex justify-between">
                    <span>Peso Horarios: {wDisp}%</span>
                    <input type="range" min={10} max={50} value={wDisp} onChange={(e) => setWDisp(Number(e.target.value))} />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateCompatibilityWeights({
                        pesoNivel: wNivel,
                        pesoDisponibilidad: wDisp,
                        pesoUbicacion: 15,
                        pesoModalidad: 10,
                        pesoAsistencia: 10,
                      });
                      setShowWeights(false);
                    }}
                    className="w-full rounded-xl bg-[#273758] py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Aplicar ponderación
                  </button>
                </div>
              )}
            </div>

            {filteredPartners.length === 0 ? (
              <div className="rounded-2xl bg-white p-5 text-center space-y-1.5 border border-slate-100">
                <Users className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs font-extrabold text-[#1E2B45]">
                  Sin jugadores elegibles con estos filtros
                </p>
                <p className="text-[11px] text-slate-500">
                  Ajusta los filtros de nivel, sede o modalidad. Se respeta siempre la privacidad y protección Junior.
                </p>
              </div>
            ) : (
              filteredPartners.map((cand) => {
                const compat = compatMap.get(cand.id);
                return (
                  <div key={cand.id} className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar
                          nombre={cand.nombre}
                          seed={cand.avatarSeed}
                          avatarUrl={cand.avatarUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#1E2B45] truncate">
                            {cand.nombre}
                          </p>
                          <p className="text-[10.5px] text-slate-500">
                            {cand.nivel} · {cand.distrito} · {(cand.preferenciasModalidad || ['Individual']).join(', ')}
                          </p>
                        </div>
                      </div>
                      {compatEnabled && compat && (
                        compat.elegible && compat.scoreTotal !== null ? (
                          <span className="rounded-xl bg-[#B6E22E] px-2.5 py-1 text-xs font-extrabold text-[#16223B] tabular-nums shrink-0">
                            {compat.scoreTotal}%
                          </span>
                        ) : (
                          <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 shrink-0">
                            {compat.datosSuficientes ? 'Horario distinto' : 'Datos incompletos'}
                          </span>
                        )
                      )}
                    </div>

                    {compatEnabled && compat && !compat.motivoExclusion && compat.factores.length > 0 && (
                      <div className="space-y-1 text-[10.5px] text-slate-600">
                        {compat.factores.slice(0, 3).map((f) => (
                          <div key={f.factor} className="flex justify-between gap-2">
                            <span>{f.factor} ({f.pesoPct}%)</span>
                            <span className="font-semibold text-[#1E2B45] text-right">{f.detalle}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          invitePartner(
                            cand.id,
                            partnerMod === 'Todas' ? 'Individual' : partnerMod
                          )
                        }
                        className="flex-1 rounded-xl bg-[#B6E22E] py-2 text-[11px] font-extrabold text-[#16223B] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Invitar a jugar
                      </button>
                      {retosEnabled && (!compatEnabled || (compat?.elegible && compat?.scoreTotal !== null)) && (
                        <button
                          type="button"
                          onClick={() => {
                            const r = sendChallenge({
                              retadoId: cand.id,
                              sedeId: activeSede.id,
                              modalidad: 'Individual',
                              tipo: 'Competitivo',
                              reglas: 'Mejor de 3 sets con tie-break',
                              fechaPropuesta: '2026-12-01',
                              horaPropuesta: '18:00',
                            });
                            if (r.ok && onOpenChallenges) onOpenChallenges();
                          }}
                          className="flex-1 rounded-xl bg-[#273758] py-2 text-[11px] font-extrabold text-white cursor-pointer"
                        >
                          Enviar reto
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 6: AGENDA PERSONAL (Reservas, Clases, Partidos, Eventos, Recordatorios, Lista de Espera) */}
        {tab === 'agenda' && (
          <div className="space-y-3">
            {/* Reminders summary */}
            <div className="rounded-2xl bg-white p-3.5 border border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-4 h-4 text-[#5E8210] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-extrabold text-[#1E2B45]">Recordatorios activos</span>
                  <span className="block text-[10.5px] text-slate-500 truncate">
                    Push PWA: {currentUser.pushHabilitado ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>
              <select
                aria-label="Frecuencia de recordatorios"
                value={currentUser.recordatoriosFrecuencia}
                onChange={(e) =>
                  updateUserPreferences({
                    recordatoriosFrecuencia: e.target.value as 'diario' | 'semanal' | 'desactivado',
                  })
                }
                className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-[#1E2B45]"
              >
                <option value="diario">Diario</option>
                <option value="semanal">Semanal</option>
                <option value="desactivado">Desactivado</option>
              </select>
            </div>

            {/* Waitlist access inside Agenda */}
            {waitlistEnabled && (myWaitlist.length > 0 || myConvWaitlists.length > 0 || onOpenExploreCourts) && (
              <div className="rounded-2xl bg-white p-3.5 border border-[#ACD638] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-[#5E8210]" />
                    Lista de espera ({myWaitlist.length + myConvWaitlists.length})
                  </h3>
                  {onOpenExploreCourts && (
                    <button
                      type="button"
                      onClick={onOpenExploreCourts}
                      className="text-[11px] font-extrabold text-[#5E8210] cursor-pointer"
                    >
                      Explorar horarios →
                    </button>
                  )}
                </div>
                {myWaitlist.length === 0 && myConvWaitlists.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No estás en listas de espera activas. Puedes anotarte desde un horario ocupado al reservar.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {myWaitlist.map((w) => {
                      const sede = state.sedes.find((s) => s.id === w.sedeId);
                      const released = w.estado === 'Turno disponible';
                      return (
                        <div
                          key={w.id}
                          className="rounded-xl bg-[#F4F6F9] p-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-[#1E2B45] block truncate">
                              {sede?.nombre || 'Club'} · {w.fecha}
                            </span>
                            <span className="text-[10.5px] text-slate-600">
                              {formatHour12(w.horaDesde)}–{formatHour12(w.horaHasta)} ·{' '}
                              <strong className={released ? 'text-[#5E8210]' : 'text-slate-700'}>
                                {w.estado}
                              </strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {released && (
                              <button
                                type="button"
                                onClick={() => {
                                  const firstCourt = state.canchas.find((c) => c.sedeId === w.sedeId);
                                  setClaimTarget(w);
                                  setClaimCanchaId(w.canchaId || firstCourt?.id || '');
                                  setClaimHora(w.slotDisponible || w.horaDesde);
                                  setClaimError('');
                                }}
                                className="rounded-lg bg-[#B6E22E] px-2.5 py-1 text-[10.5px] font-extrabold text-[#16223B] cursor-pointer"
                              >
                                Reclamar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => cancelWaitlistEntry(w.id)}
                              className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-[10.5px] font-bold text-slate-600 cursor-pointer"
                            >
                              Salir
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {myConvWaitlists.map((c) => (
                      <div key={c.id} className="rounded-xl bg-[#F4F6F9] p-2.5 text-xs">
                        <span className="font-bold text-[#1E2B45] block truncate">
                          Partido abierto (lista de espera): {c.titulo}
                        </span>
                        <span className="text-[10.5px] text-slate-500">
                          {c.fecha} · {formatHour12(c.horaInicio)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowAddEvent((v) => !v)}
                className="rounded-xl bg-[#B6E22E] px-3 py-2 text-xs font-extrabold text-[#16223B] cursor-pointer"
              >
                + Actividad personal
              </button>
              <button
                type="button"
                onClick={handleDownloadICS}
                className="rounded-xl bg-[#273758] px-3 py-2 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar .ics
              </button>
            </div>

            {showAddEvent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addPersonalEvent({
                    titulo: evTitle,
                    fecha: evDate,
                    horaInicio: evHora,
                    duracionMin: evDur,
                    tipo: evTipo,
                    sedeId: activeSede.id,
                  });
                  setEvTitle('');
                  setShowAddEvent(false);
                }}
                className="rounded-2xl bg-white p-4 border border-slate-100 space-y-2.5"
              >
                <p className="text-xs font-extrabold text-[#1E2B45]">
                  Evento personal (no bloquea canchas del club)
                </p>
                <input
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Ej. Entrenamiento de servicio o físico"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="date"
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <input
                    type="time"
                    value={evHora}
                    onChange={(e) => setEvHora(e.target.value)}
                    className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs"
                  />
                  <select
                    value={evDur}
                    onChange={(e) => setEvDur(Number(e.target.value))}
                    className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs"
                  >
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                </div>
                <select
                  value={evTipo}
                  onChange={(e) => setEvTipo(e.target.value as 'Entrenamiento' | 'Partido externo' | 'Físico')}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="Entrenamiento">Entrenamiento</option>
                  <option value="Físico">Físico</option>
                  <option value="Partido externo">Partido externo</option>
                </select>
                <button type="submit" className="w-full rounded-xl bg-[#273758] py-2 text-xs font-extrabold text-white cursor-pointer">
                  Guardar en agenda
                </button>
              </form>
            )}

            <div className="space-y-2">
              {unifiedAgenda.length === 0 ? (
                <div className="rounded-2xl bg-white p-5 text-center text-xs text-slate-500 border border-slate-100">
                  No tienes reservas, clases, partidos ni eventos programados aún.
                </div>
              ) : (
                unifiedAgenda.map((item) => (
                  <div key={item.id} className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold">
                        <span className="rounded-md bg-[#EEF2F6] px-2 py-0.5 text-[#273758]">
                          {item.origen}
                        </span>
                        <span className="text-slate-400">
                          {item.fecha} · {formatHour12(item.horaInicio)} ({item.duracionMin}m)
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-extrabold text-[#1E2B45] truncate">{item.titulo}</p>
                      <p className="text-[11px] text-slate-500">{item.ubicacion}</p>
                    </div>
                    {item.eventId && (
                      <button
                        type="button"
                        onClick={() => deletePersonalEvent(item.eventId!)}
                        aria-label="Eliminar evento"
                        className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 7 & 8: OBJETIVOS (con edición y cierre) Y EQUIPAMIENTO */}
        {tab === 'metas' && (
          <div className="space-y-4">
            {/* Goals */}
            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-[#6E9214]" />
                  Objetivos Deportivos
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddGoal((v) => !v)}
                  className="text-xs font-extrabold text-[#5E8210] cursor-pointer"
                >
                  + Nuevo objetivo
                </button>
              </div>

              {showAddGoal && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = createGoal({
                      titulo: goalTitle,
                      tipo: goalTipo,
                      periodo: goalPeriodo,
                      meta: goalMeta,
                    });
                    if (res.ok) {
                      setGoalTitle('');
                      setShowAddGoal(false);
                    }
                  }}
                  className="rounded-xl bg-[#F4F6F9] p-3 space-y-2"
                >
                  <input
                    type="text"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="Ej. Entrenar 6 horas al mes"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={goalTipo}
                      onChange={(e) => setGoalTipo(e.target.value as 'partidos' | 'horas' | 'entrenamientos')}
                      className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="partidos">Partidos</option>
                      <option value="horas">Horas</option>
                      <option value="entrenamientos">Entrenamientos</option>
                    </select>
                    <select
                      value={goalPeriodo}
                      onChange={(e) => setGoalPeriodo(e.target.value as 'semanal' | 'mensual')}
                      className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="mensual">Mensual</option>
                      <option value="semanal">Semanal</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={goalMeta}
                      onChange={(e) => setGoalMeta(Number(e.target.value))}
                      className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    />
                  </div>
                  <button type="submit" className="w-full rounded-xl bg-[#B6E22E] py-2 text-xs font-extrabold text-[#16223B] cursor-pointer">
                    Guardar meta
                  </button>
                </form>
              )}

              {myGoals.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aún no has definido objetivos. Crea una meta semanal o mensual para hacer seguimiento.
                </p>
              ) : (
                myGoals.map((g) => {
                  const prog = computeGoalProgress(
                    g,
                    state.partidos,
                    myPersonalEvents,
                    state.clases,
                    currentUser.id
                  );
                  const isEditingThis = editingGoalId === g.id;
                  return (
                    <div key={g.id} className="rounded-xl bg-[#F4F6F9] p-3 space-y-2">
                      {isEditingThis ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const res = updateGoal(g.id, {
                              titulo: editGoalTitle,
                              tipo: editGoalTipo,
                              periodo: editGoalPeriodo,
                              meta: editGoalMeta,
                            });
                            if (res.ok) setEditingGoalId(null);
                          }}
                          className="space-y-2"
                        >
                          <input
                            type="text"
                            value={editGoalTitle}
                            onChange={(e) => setEditGoalTitle(e.target.value)}
                            required
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                          />
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              value={editGoalTipo}
                              onChange={(e) => setEditGoalTipo(e.target.value as ObjetivoDeportivo['tipo'])}
                              className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                            >
                              <option value="partidos">Partidos</option>
                              <option value="horas">Horas</option>
                              <option value="entrenamientos">Entrenamientos</option>
                            </select>
                            <select
                              value={editGoalPeriodo}
                              onChange={(e) => setEditGoalPeriodo(e.target.value as ObjetivoDeportivo['periodo'])}
                              className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                            >
                              <option value="mensual">Mensual</option>
                              <option value="semanal">Semanal</option>
                            </select>
                            <input
                              type="number"
                              min={1}
                              value={editGoalMeta}
                              onChange={(e) => setEditGoalMeta(Number(e.target.value))}
                              className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingGoalId(null)}
                              className="flex-1 rounded-lg bg-slate-200 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="flex-1 rounded-lg bg-[#273758] py-1.5 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Guardar cambios
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-extrabold text-[#1E2B45]">{g.titulo}</span>
                            <span className="font-bold text-[#5E8210] tabular-nums shrink-0">
                              {prog.actual}/{g.meta} ({prog.porcentaje}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div className="h-full bg-[#B6E22E]" style={{ width: `${prog.porcentaje}%` }} />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                            <span className="text-slate-500">
                              {g.periodo} · {g.tipo} ·{' '}
                              <strong className={g.estado === 'Completado' ? 'text-[#5E8210]' : 'text-[#1E2B45]'}>
                                {g.estado}
                              </strong>
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingGoalId(g.id);
                                  setEditGoalTitle(g.titulo);
                                  setEditGoalTipo(g.tipo);
                                  setEditGoalPeriodo(g.periodo);
                                  setEditGoalMeta(g.meta);
                                }}
                                className="inline-flex items-center gap-0.5 font-bold text-[#273758] cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                Editar
                              </button>
                              {g.estado !== 'Completado' && (
                                <button
                                  type="button"
                                  onClick={() => toggleGoalStatus(g.id, 'Completado')}
                                  className="inline-flex items-center gap-0.5 font-extrabold text-[#5E8210] cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  Cerrar
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  toggleGoalStatus(g.id, g.estado === 'Activo' ? 'Pausado' : 'Activo')
                                }
                                className="font-bold text-slate-600 underline cursor-pointer"
                              >
                                {g.estado === 'Activo' ? 'Pausar' : 'Reanudar'}
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Equipment E07 */}
            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-[#273758]" />
                  Mi Equipamiento y Cuerdas
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddEquip((v) => !v)}
                  className="text-xs font-extrabold text-[#5E8210] cursor-pointer"
                >
                  + Agregar raqueta
                </button>
              </div>

              {showAddEquip && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addEquipment({
                      marca: eqMarca,
                      modelo: eqModelo,
                      tipoCuerda: eqCuerda,
                      tensionValor: eqTension,
                      tensionUnidad: 'lb',
                      fechaEncordado: '2026-11-26',
                      intervaloRevisionHoras: eqIntervalo,
                      horasUso: 0,
                      calzado: eqCalzado,
                      superficiePrincipal: 'Dura (Hard Court)',
                    });
                    setShowAddEquip(false);
                  }}
                  className="rounded-xl bg-[#F4F6F9] p-3 space-y-2"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={eqMarca}
                      onChange={(e) => setEqMarca(e.target.value)}
                      placeholder="Marca"
                      required
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={eqModelo}
                      onChange={(e) => setEqModelo(e.target.value)}
                      placeholder="Modelo"
                      required
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={eqCuerda}
                    onChange={(e) => setEqCuerda(e.target.value)}
                    placeholder="Tipo de cuerda"
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={eqTension}
                      onChange={(e) => setEqTension(Number(e.target.value))}
                      placeholder="Tensión (lb)"
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={eqIntervalo}
                      onChange={(e) => setEqIntervalo(Number(e.target.value))}
                      placeholder="Alerta horas"
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={eqCalzado}
                    onChange={(e) => setEqCalzado(e.target.value)}
                    placeholder="Calzado"
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button type="submit" className="w-full rounded-xl bg-[#273758] py-2 text-xs font-extrabold text-white cursor-pointer">
                    Guardar equipamiento
                  </button>
                </form>
              )}

              {myEquipment.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No tienes raquetas registradas aún. Agrega tu raqueta para controlar encordado y horas de uso.
                </p>
              ) : (
                myEquipment.map((eq) => {
                  const needsAlert = !eq.archivada && eq.horasUso >= eq.intervaloRevisionHoras;
                  return (
                    <div
                      key={eq.id}
                      className={`rounded-xl p-3 border space-y-2 ${
                        eq.archivada
                          ? 'bg-slate-50 border-slate-200 opacity-70'
                          : needsAlert
                            ? 'bg-amber-50/70 border-amber-200'
                            : 'bg-[#F4F6F9] border-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#1E2B45]">
                            {eq.marca} {eq.modelo}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {eq.tipoCuerda} · {eq.tensionValor} {eq.tensionUnidad} · Encordado {eq.fechaEncordado}
                          </p>
                          {eq.calzado && (
                            <p className="text-[10.5px] text-slate-500">
                              Calzado: {eq.calzado} · {eq.superficiePrincipal}
                            </p>
                          )}
                        </div>
                        <span className="text-xs font-extrabold text-[#273758] tabular-nums shrink-0">
                          {eq.horasUso}/{eq.intervaloRevisionHoras}h
                        </span>
                      </div>

                      {needsAlert && (
                        <p className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Revisión sugerida de tensión/encordado alcanzada.
                        </p>
                      )}

                      {eq.mantenimientoHistorial && eq.mantenimientoHistorial.length > 0 && (
                        <div className="text-[10px] text-slate-500 bg-white/70 rounded-lg px-2 py-1 space-y-0.5">
                          {eq.mantenimientoHistorial.slice(0, 2).map((h, i) => (
                            <p key={i} className="truncate">
                              {h.fecha}: {h.detalle}
                              {h.costo ? ` (B/. ${h.costo})` : ''}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => logEquipmentHours(eq.id, 2)}
                          className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[10.5px] font-bold text-[#1E2B45] cursor-pointer"
                        >
                          +2h uso
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            addEquipmentMaintenance(eq.id, 'Reencordado + overgrip nuevo', 28)
                          }
                          className="rounded-lg bg-[#B6E22E] px-2.5 py-1 text-[10.5px] font-extrabold text-[#16223B] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Wrench className="w-3 h-3" />
                          Registrar encordado
                        </button>
                        <button
                          type="button"
                          onClick={() => archiveEquipment(eq.id)}
                          className="rounded-lg bg-slate-200 px-2.5 py-1 text-[10.5px] font-bold text-slate-700 cursor-pointer"
                        >
                          {eq.archivada ? 'Restaurar' : 'Archivar'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 9: LOGROS, RACHAS Y GAMIFICACIÓN */}
        {tab === 'logros' && (
          <div className="space-y-3.5">
            {/* Personal streaks */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm">
                <span className="text-[10.5px] font-bold text-slate-400 block">RACHA ACTUAL</span>
                <span className="text-lg font-extrabold text-[#1E2B45] tabular-nums">
                  {dashboard.rachaActual.tipo === 'N/A'
                    ? 'Sin racha'
                    : `${dashboard.rachaActual.cantidad} ${dashboard.rachaActual.tipo === 'G' ? 'Victoria(s)' : 'Derrota(s)'}`}
                </span>
              </div>
              <div className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm">
                <span className="text-[10.5px] font-bold text-slate-400 block">MEJOR RACHA</span>
                <span className="text-lg font-extrabold text-[#5E8210] tabular-nums">
                  {dashboard.mejorRachaVictorias} Victoria(s)
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#6E9214]" />
                Hitos e insignias ({myAchievements.length}/{ALL_MILESTONES_CATALOG.length})
              </h3>
              {ALL_MILESTONES_CATALOG.filter(
                (m) => m.categoria === 'Essential' || gamifEnabled
              ).map((item) => {
                const unlocked = myAchievements.find((l) => l.codigo === item.codigo);
                return (
                  <div
                    key={item.codigo}
                    className={`rounded-xl p-3 flex items-start justify-between gap-2 ${
                      unlocked ? 'bg-[#F7FCEB] border border-[#ACD638]' : 'bg-[#F4F6F9] opacity-75'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-extrabold text-[#1E2B45]">{item.titulo}</p>
                      <p className="text-[11px] text-slate-600">
                        {unlocked ? unlocked.descripcion : `Por desbloquear: ${item.regla}`}
                      </p>
                      {unlocked && (
                        <p className="text-[10px] text-slate-400 mt-0.5">Desbloqueado: {unlocked.fecha}</p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        unlocked ? 'bg-[#B6E22E] text-[#16223B]' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {unlocked ? item.categoria : 'Pendiente'}
                    </span>
                  </div>
                );
              })}
            </div>

            {gamifEnabled && (
              <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
                <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" />
                  Tabla de constancia mensual del club (Plus)
                </h3>
                {state.usuarios
                  .filter((u) => u.rol === 'jugador' && !u.esMenor && u.perfilPublico !== false)
                  .sort((a, b) => b.ganados - a.ganados)
                  .slice(0, 5)
                  .map((u, idx) => (
                    <div key={u.id} className="flex items-center justify-between text-xs py-1 border-b last:border-0 border-slate-100">
                      <span className="font-bold text-[#1E2B45]">
                        #{idx + 1} {u.nombre}
                      </span>
                      <span className="font-bold text-[#5E8210] tabular-nums">
                        {u.ganados} victorias · {u.asistenciaScore}% asist.
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 10: MARCADOR INTEGRADO EN MI CLUB (Essential + Plus vivo) */}
        {tab === 'marcador' && <ScoreboardPanel />}

        {/* TAB 11: TENNIS COACH (P10) */}
        {tab === 'coach' && (
          <div className="space-y-3">
            {!coachEnabled ? (
              <div className="rounded-2xl bg-white p-5 text-center space-y-1.5 border border-slate-100">
                <Lock className="w-6 h-6 text-[#273758] mx-auto" />
                <p className="text-xs font-extrabold text-[#1E2B45]">Tennis Coach desactivado</p>
              </div>
            ) : (
              <>
                <div className="rounded-2xl bg-[#16223B] text-white p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-sm font-extrabold flex items-center gap-1.5 text-[#B6E22E]">
                      <Sparkles className="w-4 h-4" />
                      Tennis Coach (Motor de Reglas Local)
                    </h3>
                    <VideoAccessButton locationId="tennis_coach" variant="soft-dark" />
                  </div>
                  <p className="text-[11px] text-white/80">
                    Recomendaciones generadas únicamente con tus datos reales registrados en el club.
                  </p>
                </div>

                {coachRecs.map((rec) => (
                  <div key={rec.id} className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#1E2B45]">{rec.titulo}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          rec.datosSuficientes
                            ? 'bg-[#F7FCEB] text-[#5E8210]'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {rec.datosSuficientes ? 'Basado en datos' : 'Datos insuficientes'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{rec.mensaje}</p>
                    <p className="text-[10.5px] text-slate-400 flex items-center gap-1">
                      <Info className="w-3 h-3 shrink-0" />
                      {rec.razonamiento}
                    </p>
                  </div>
                ))}

                <div className="rounded-2xl bg-white p-4 border border-slate-100 space-y-2">
                  <p className="text-xs font-extrabold text-[#1E2B45]">Reglas activas</p>
                  {state.reglasCoach.map((r) => (
                    <div key={r.id} className="flex items-center justify-between text-xs py-1 border-b last:border-0 border-slate-100">
                      <span className="font-semibold text-[#1E2B45]">{r.titulo}</span>
                      <button
                        type="button"
                        onClick={() => toggleCoachRule(r.id)}
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold cursor-pointer ${
                          r.activa ? 'bg-[#B6E22E] text-[#16223B]' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {r.activa ? 'Activa' : 'Inactiva'}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB: ACTUALIDAD (P11) */}
        {tab === 'actualidad' && (
          <div className="space-y-3">
            {!actualidadEnabled ? (
              <div className="rounded-2xl bg-white p-5 text-center space-y-1.5 border border-slate-100">
                <Lock className="w-6 h-6 text-[#273758] mx-auto" />
                <p className="text-xs font-extrabold text-[#1E2B45]">Actualidad desactivada</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {['Todas', 'Nacional', 'ATP / WTA', 'Grand Slam', 'Reglas'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewsCat(cat)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                          newsCat === cat
                            ? 'bg-[#273758] text-white border-[#273758]'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <VideoAccessButton locationId="actualidad_pro" variant="light-card" className="shrink-0" />
                </div>

                <div className="rounded-2xl bg-white p-3.5 border border-slate-100 space-y-2">
                  <p className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    Jugadores seguidos (Referencia Demo)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {['Carlos Alcaraz (Demo)', 'Iga Swiatek (Demo)', 'Jannik Sinner (Demo)'].map((pro) => {
                      const fav = currentUser.favoritosPro?.includes(pro);
                      return (
                        <button
                          key={pro}
                          type="button"
                          onClick={() => toggleFavoritePro(pro)}
                          className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold border cursor-pointer ${
                            fav ? 'bg-[#B6E22E] border-[#ACD638] text-[#16223B]' : 'bg-[#F4F6F9] border-slate-200 text-slate-600'
                          }`}
                        >
                          {fav ? '★ ' : '+ '}
                          {pro}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {state.contenidosActualidad
                  .filter((c) => newsCat === 'Todas' || c.categoria === newsCat)
                  .map((c) => (
                    <article key={c.id} className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span className="font-bold text-[#5E8210] uppercase flex items-center gap-1">
                          <Newspaper className="w-3 h-3" />
                          {c.categoria}
                        </span>
                        <span className="text-slate-400">{c.fecha}</span>
                      </div>
                      <h4 className="text-xs font-extrabold text-[#1E2B45]">{c.titulo}</h4>
                      <p className="text-[11px] text-slate-600">{c.resumen}</p>
                      <div className="pt-1 flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">{c.fuente}</span>
                        {c.esDatoDemoFicticio && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 font-bold text-amber-700">
                            Dato demo ficticio
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
              </>
            )}
          </div>
        )}

        {/* TAB 12: PREFERENCIAS Y PRIVACIDAD */}
        {tab === 'privacidad' && (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2">
              <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#5E8210]" />
                Privacidad y autorización de datos
              </h3>
              <p className="text-[11px] text-slate-600">
                Solo se muestra información autorizada de acuerdo con tus preferencias y las políticas de protección del club.
              </p>
              {currentUser.esMenor && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900">
                  <strong>Protección Junior activa:</strong> las transmisiones en vivo públicas, publicaciones abiertas y emparejamiento con adultos están deshabilitados automáticamente.
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="mc-pref-rem" className="font-semibold text-slate-700">
                  Recordatorios voluntarios
                </label>
                <select
                  id="mc-pref-rem"
                  value={currentUser.recordatoriosFrecuencia}
                  onChange={(e) =>
                    updateUserPreferences({
                      recordatoriosFrecuencia: e.target.value as 'diario' | 'semanal' | 'desactivado',
                    })
                  }
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#1E2B45]"
                >
                  <option value="diario">Diario</option>
                  <option value="semanal">Semanal</option>
                  <option value="desactivado">Desactivado</option>
                </select>
              </div>

              <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-slate-100">
                <span className="font-semibold text-slate-700">Perfil público visible en comunidad</span>
                <input
                  type="checkbox"
                  checked={currentUser.perfilPublico !== false}
                  onChange={(e) => updateUserPreferences({ perfilPublico: e.target.checked })}
                  className="accent-[#6E9214]"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-slate-700">Mostrarme en buscador de compañeros</span>
                <input
                  type="checkbox"
                  checked={currentUser.mostrarEnBuscador !== false}
                  onChange={(e) => updateUserPreferences({ mostrarEnBuscador: e.target.checked })}
                  className="accent-[#6E9214]"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-slate-700">Silenciar avisos automáticos de logros</span>
                <input
                  type="checkbox"
                  checked={Boolean(currentUser.silenciarLogros)}
                  onChange={(e) => updateUserPreferences({ silenciarLogros: e.target.checked })}
                  className="accent-[#6E9214]"
                />
              </label>
            </div>

            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
              <span className="block text-xs font-extrabold text-[#1E2B45]">
                Disponibilidad para partidos y compañeros
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const).map((day) => {
                  const dias = currentUser.disponibilidad?.dias || [];
                  const active = dias.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const nextDias = active ? dias.filter((d) => d !== day) : [...dias, day];
                        updateUserPreferences({
                          disponibilidad: {
                            dias: nextDias,
                            franjas: currentUser.disponibilidad?.franjas || ['Noche'],
                          },
                        });
                      }}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        active ? 'bg-[#B6E22E] text-[#16223B]' : 'bg-[#F4F6F9] text-slate-500'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Match Detail (Historial / Resumen) */}
      {detailMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[400px] rounded-3xl bg-white p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1E2B45]">Detalle del partido</h3>
              <button
                type="button"
                onClick={() => setDetailMatchId(null)}
                aria-label="Cerrar detalle"
                className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-[#F4F6F9] p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-bold text-[#1E2B45]">
                <span>{detailMatch.fecha} · {detailMatch.modalidad}</span>
                <span className="font-mono text-sm text-[#273758]">{detailMatch.marcadorSets}</span>
              </div>
              <p className="text-slate-600">
                Sede: {state.sedes.find((s) => s.id === detailMatch.sedeId)?.nombre || 'Sede'} ·{' '}
                {detailMatch.superficie || 'Dura'}
              </p>
              <p className="text-slate-600">
                Tipo: {detailMatch.tipo} · Estado: <strong>{detailMatch.estado}</strong>
                {detailMatch.duracionMin ? ` · ${detailMatch.duracionMin} min` : ''}
              </p>
              {detailMatch.deltaEloA !== undefined && detailMatch.tipo === 'Competitivo' && (
                <p className="text-[#5E8210] font-bold">
                  Ajuste Elo registrado: {detailMatch.deltaEloA >= 0 ? `+${detailMatch.deltaEloA}` : detailMatch.deltaEloA} pts
                </p>
              )}
              {detailMatch.notaPrivada && (
                <p className="text-slate-700 pt-1 border-t border-slate-200">
                  Nota privada: {detailMatch.notaPrivada}
                </p>
              )}
              {detailMatch.auditEdiciones && detailMatch.auditEdiciones.length > 0 && (
                <p className="text-[10.5px] text-slate-400">
                  Última edición: {detailMatch.auditEdiciones[0]}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingMatchId(detailMatch.id);
                  setEditNoteText(detailMatch.notaPrivada || '');
                  setDetailMatchId(null);
                }}
                className="flex-1 rounded-xl bg-[#273758] py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Editar nota privada
              </button>
              <MatchShareButton
                match={detailMatch}
                usuarios={state.usuarios}
                sedeNombre={state.sedes.find((s) => s.id === detailMatch.sedeId)?.nombre || 'Sede'}
                esMenor={Boolean(currentUser.esMenor)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Private Match Note (E04) */}
      {editingMatchId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[#1E2B45]">Nota privada del partido</h3>
            <textarea
              rows={3}
              value={editNoteText}
              onChange={(e) => setEditNoteText(e.target.value)}
              placeholder="Sensaciones, táctica, devolución o cuerda usada..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingMatchId(null)}
                className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  editMatchResult(editingMatchId, { notaPrivada: editNoteText });
                  setEditingMatchId(null);
                }}
                className="flex-1 rounded-xl bg-[#B6E22E] py-2.5 text-xs font-extrabold text-[#16223B] cursor-pointer"
              >
                Guardar nota
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Claim released waitlist slot from Agenda */}
      {claimTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 space-y-3">
            <h3 className="text-base font-extrabold text-[#1E2B45]">Reclamar turno liberado</h3>
            <p className="text-xs text-slate-600">
              Selecciona cancha y método de pago para confirmar tu reserva de {claimTarget.fecha}.
            </p>
            <select
              value={claimCanchaId}
              onChange={(e) => setClaimCanchaId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
            >
              {state.canchas
                .filter((c) => c.sedeId === claimTarget.sedeId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} (B/. {c.precioHora}/h)
                  </option>
                ))}
            </select>
            <input
              type="time"
              value={claimHora}
              onChange={(e) => setClaimHora(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
            />
            <select
              value={claimMetodo}
              onChange={(e) => setClaimMetodo(e.target.value as PaymentMethod)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
            >
              <option value="Yappy">Yappy</option>
              <option value="Tarjeta">Tarjeta</option>
              <option value="Transferencia">Transferencia</option>
            </select>
            {claimError && <p className="text-xs font-bold text-rose-600">{claimError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setClaimTarget(null)}
                className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = claimWaitlistSlot(claimTarget.id, claimCanchaId, claimHora, 60, claimMetodo);
                  if (!res.ok) {
                    setClaimError(res.error || 'No se pudo reclamar el turno');
                  } else {
                    setClaimTarget(null);
                  }
                }}
                className="flex-1 rounded-xl bg-[#B6E22E] py-2.5 text-xs font-extrabold text-[#16223B] cursor-pointer"
              >
                Pagar y confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
