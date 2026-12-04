import type {
  AppModuleId,
  AppState,
  Equipamiento,
  LogroDesbloqueado,
  MarcadorPartido,
  Modality,
  ObjetivoDeportivo,
  PartidoResultado,
  PartidoTorneo,
  PreferenciaCompatibilidad,
  ReglaCoach,
  SkillLevel,
  SurfaceType,
  Torneo,
  Usuario,
} from '../types/tennis';
import { formatHour12 } from './tennisLogic';

// ---------- E01 & P02: Sports Analytics & Dashboard ----------

export interface PlayerAnalyticsSummary {
  partidosConfirmados: number;
  competitivosConfirmados: number;
  amistososConfirmados: number;
  victorias: number;
  derrotas: number;
  efectividadPct: number | null;
  horasRegistradas: number;
  partidosSinDuracion: number;
  rachaActual: { tipo: 'G' | 'P' | 'N/A'; cantidad: number };
  mejorRachaVictorias: number;
  tieBreaksJugados: number;
  tieBreaksGanados: number;
  ultimosCinco: {
    id: string;
    fecha: string;
    marcador: string;
    tipo: 'Amistoso' | 'Competitivo';
    modalidad: 'Individual' | 'Dobles';
    gano: boolean;
    rivalLabel: string;
  }[];
  mensualSeries: { mes: string; partidos: number; victorias: number; horas: number }[];
  porSuperficie: { superficie: string; jugados: number; victorias: number; efectividadPct: number }[];
  porModalidad: { modalidad: string; jugados: number; victorias: number; efectividadPct: number }[];
  porSede: { sedeId: string; jugados: number; victorias: number }[];
}

export function didUserWinMatch(match: PartidoResultado, userId: string): boolean | null {
  const inA = match.equipoAIds.includes(userId);
  const inB = match.equipoBIds.includes(userId);
  if (!inA && !inB) return null;
  return (inA && match.ganadorEquipo === 'A') || (inB && match.ganadorEquipo === 'B');
}

export function parseTieBreaksFromScore(marcadorSets: string): {
  totalSets: number;
  tieBreaks: number;
  teamATieBreakWins: number;
} {
  const sets = marcadorSets
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  let tieBreaks = 0;
  let teamATieBreakWins = 0;
  for (const s of sets) {
    const clean = s.replace(/\([^)]*\)/g, '').trim();
    const [aStr, bStr] = clean.split('-');
    const a = Number(aStr);
    const b = Number(bStr);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    if ((a === 7 && b === 6) || (a === 6 && b === 7)) {
      tieBreaks += 1;
      if (a > b) teamATieBreakWins += 1;
    }
  }
  return { totalSets: sets.length, tieBreaks, teamATieBreakWins };
}

export function computePlayerDashboard(
  partidos: PartidoResultado[],
  userId: string,
  options?: {
    mesFilter?: string; // 'ALL' | '2026-11' etc.
    tipoFilter?: 'Todos' | 'Competitivo' | 'Amistoso';
    superficieFilter?: 'Todas' | SurfaceType;
    usuarios?: Usuario[];
  }
): PlayerAnalyticsSummary {
  const confirmed = partidos
    .filter((p) => {
      if (p.estado !== 'Confirmado') return false;
      const inMatch = p.equipoAIds.includes(userId) || p.equipoBIds.includes(userId);
      if (!inMatch) return false;
      if (options?.mesFilter && options.mesFilter !== 'ALL' && !p.fecha.startsWith(options.mesFilter)) {
        return false;
      }
      if (options?.tipoFilter && options.tipoFilter !== 'Todos' && p.tipo !== options.tipoFilter) {
        return false;
      }
      if (
        options?.superficieFilter &&
        options.superficieFilter !== 'Todas' &&
        p.superficie !== options.superficieFilter
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  let victorias = 0;
  let derrotas = 0;
  let competitivosConfirmados = 0;
  let amistososConfirmados = 0;
  let totalMinutes = 0;
  let partidosSinDuracion = 0;
  let tieBreaksJugados = 0;
  let tieBreaksGanados = 0;

  const monthlyMap = new Map<string, { partidos: number; victorias: number; min: number }>();
  const surfMap = new Map<string, { jugados: number; victorias: number }>();
  const modMap = new Map<string, { jugados: number; victorias: number }>();
  const sedeMap = new Map<string, { jugados: number; victorias: number }>();

  for (const m of confirmed) {
    const won = didUserWinMatch(m, userId) === true;
    if (won) victorias += 1;
    else derrotas += 1;

    if (m.tipo === 'Competitivo') competitivosConfirmados += 1;
    else amistososConfirmados += 1;

    if (m.duracionMin && m.duracionMin > 0) {
      totalMinutes += m.duracionMin;
    } else {
      partidosSinDuracion += 1;
    }

    const tb = parseTieBreaksFromScore(m.marcadorSets);
    if (tb.tieBreaks > 0) {
      tieBreaksJugados += tb.tieBreaks;
      const inA = m.equipoAIds.includes(userId);
      const userTBWins = inA ? tb.teamATieBreakWins : tb.tieBreaks - tb.teamATieBreakWins;
      tieBreaksGanados += userTBWins;
    }

    const mes = m.fecha.slice(0, 7);
    const prevM = monthlyMap.get(mes) || { partidos: 0, victorias: 0, min: 0 };
    monthlyMap.set(mes, {
      partidos: prevM.partidos + 1,
      victorias: prevM.victorias + (won ? 1 : 0),
      min: prevM.min + (m.duracionMin || 0),
    });

    const surfKey = m.superficie || 'No especificada';
    const prevS = surfMap.get(surfKey) || { jugados: 0, victorias: 0 };
    surfMap.set(surfKey, { jugados: prevS.jugados + 1, victorias: prevS.victorias + (won ? 1 : 0) });

    const prevMod = modMap.get(m.modalidad) || { jugados: 0, victorias: 0 };
    modMap.set(m.modalidad, { jugados: prevMod.jugados + 1, victorias: prevMod.victorias + (won ? 1 : 0) });

    const prevSede = sedeMap.get(m.sedeId) || { jugados: 0, victorias: 0 };
    sedeMap.set(m.sedeId, { jugados: prevSede.jugados + 1, victorias: prevSede.victorias + (won ? 1 : 0) });
  }

  let streakCount = 0;
  let streakType: 'G' | 'P' | 'N/A' = 'N/A';
  for (const m of confirmed) {
    const won = didUserWinMatch(m, userId) === true;
    const t: 'G' | 'P' = won ? 'G' : 'P';
    if (streakType === 'N/A') {
      streakType = t;
      streakCount = 1;
    } else if (streakType === t) {
      streakCount += 1;
    } else {
      break;
    }
  }

  let bestWinStreak = 0;
  let runningWin = 0;
  for (const m of [...confirmed].reverse()) {
    if (didUserWinMatch(m, userId)) {
      runningWin += 1;
      if (runningWin > bestWinStreak) bestWinStreak = runningWin;
    } else {
      runningWin = 0;
    }
  }

  const ultimosCinco = confirmed.slice(0, 5).map((m) => {
    const inA = m.equipoAIds.includes(userId);
    const rivalIds = inA ? m.equipoBIds : m.equipoAIds;
    const rivalExt = inA ? m.equipoBNombresExternos : m.equipoANombresExternos;
    const rivalNames = rivalIds
      .map((id) => options?.usuarios?.find((u) => u.id === id)?.nombre || 'Rival')
      .concat(rivalExt || []);
    return {
      id: m.id,
      fecha: m.fecha,
      marcador: m.marcadorSets,
      tipo: m.tipo,
      modalidad: m.modalidad,
      gano: didUserWinMatch(m, userId) === true,
      rivalLabel: rivalNames.join(' / ') || 'Rival externo',
    };
  });

  const mensualSeries = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, v]) => ({
      mes,
      partidos: v.partidos,
      victorias: v.victorias,
      horas: Number((v.min / 60).toFixed(1)),
    }));

  const porSuperficie = Array.from(surfMap.entries()).map(([superficie, v]) => ({
    superficie,
    jugados: v.jugados,
    victorias: v.victorias,
    efectividadPct: Math.round((v.victorias / v.jugados) * 100),
  }));

  const porModalidad = Array.from(modMap.entries()).map(([modalidad, v]) => ({
    modalidad,
    jugados: v.jugados,
    victorias: v.victorias,
    efectividadPct: Math.round((v.victorias / v.jugados) * 100),
  }));

  const porSede = Array.from(sedeMap.entries()).map(([sedeId, v]) => ({
    sedeId,
    jugados: v.jugados,
    victorias: v.victorias,
  }));

  const total = confirmed.length;
  return {
    partidosConfirmados: total,
    competitivosConfirmados,
    amistososConfirmados,
    victorias,
    derrotas,
    efectividadPct: total > 0 ? Math.round((victorias / total) * 100) : null,
    horasRegistradas: Number((totalMinutes / 60).toFixed(1)),
    partidosSinDuracion,
    rachaActual: { tipo: streakType, cantidad: streakCount },
    mejorRachaVictorias: bestWinStreak,
    tieBreaksJugados,
    tieBreaksGanados,
    ultimosCinco,
    mensualSeries,
    porSuperficie,
    porModalidad,
    porSede,
  };
}

// ---------- E03: Rivals & Doubles Partners ----------

export interface RivalH2H {
  rivalId: string;
  nombre: string;
  jugados: number;
  ganados: number;
  perdidos: number;
  ultimosMarcadores: string[];
}

export interface DoublesPartnerStat {
  partnerId: string;
  nombre: string;
  jugadosJuntos: number;
  ganadosJuntos: number;
  efectividadPct: number;
}

export function computeRivalsAndDoubles(
  partidos: PartidoResultado[],
  usuarios: Usuario[],
  userId: string
): { rivales: RivalH2H[]; parejasDobles: DoublesPartnerStat[] } {
  const confirmed = partidos
    .filter((p) => p.estado === 'Confirmado' && (p.equipoAIds.includes(userId) || p.equipoBIds.includes(userId)))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  const rivalMap = new Map<string, { jugados: number; ganados: number; perdidos: number; scores: string[] }>();
  const partnerMap = new Map<string, { jugados: number; ganados: number }>();

  for (const m of confirmed) {
    const inA = m.equipoAIds.includes(userId);
    const won = didUserWinMatch(m, userId) === true;
    const myTeam = inA ? m.equipoAIds : m.equipoBIds;
    const oppTeam = inA ? m.equipoBIds : m.equipoAIds;

    if (m.modalidad === 'Individual') {
      for (const rid of oppTeam) {
        if (rid === userId) continue;
        const cur = rivalMap.get(rid) || { jugados: 0, ganados: 0, perdidos: 0, scores: [] };
        cur.jugados += 1;
        if (won) cur.ganados += 1;
        else cur.perdidos += 1;
        cur.scores.push(`${m.fecha}: ${m.marcadorSets}`);
        rivalMap.set(rid, cur);
      }
    } else {
      for (const pid of myTeam) {
        if (pid === userId) continue;
        const curP = partnerMap.get(pid) || { jugados: 0, ganados: 0 };
        curP.jugados += 1;
        if (won) curP.ganados += 1;
        partnerMap.set(pid, curP);
      }
    }
  }

  const rivales: RivalH2H[] = Array.from(rivalMap.entries())
    .map(([rivalId, v]) => ({
      rivalId,
      nombre: usuarios.find((u) => u.id === rivalId)?.nombre || 'Jugador',
      jugados: v.jugados,
      ganados: v.ganados,
      perdidos: v.perdidos,
      ultimosMarcadores: v.scores.slice(0, 3),
    }))
    .sort((a, b) => b.jugados - a.jugados);

  const parejasDobles: DoublesPartnerStat[] = Array.from(partnerMap.entries())
    .map(([partnerId, v]) => ({
      partnerId,
      nombre: usuarios.find((u) => u.id === partnerId)?.nombre || 'Compañero',
      jugadosJuntos: v.jugados,
      ganadosJuntos: v.ganados,
      efectividadPct: Math.round((v.ganados / v.jugados) * 100),
    }))
    .sort((a, b) => b.jugadosJuntos - a.jugadosJuntos);

  return { rivales, parejasDobles };
}

// ---------- E06: Goals Progress ----------

export function computeGoalProgress(
  goal: ObjetivoDeportivo,
  partidos: PartidoResultado[],
  eventos: { usuarioId: string; fecha: string; duracionMin: number; tipo: string }[],
  clases: { alumnosIds: string[]; fecha: string; duracionMin: number; estado: string }[],
  userId: string
): { actual: number; porcentaje: number; cumplido: boolean } {
  const confirmed = partidos.filter(
    (p) =>
      p.estado === 'Confirmado' &&
      p.fecha >= goal.fechaInicio &&
      (p.equipoAIds.includes(userId) || p.equipoBIds.includes(userId))
  );

  let actual = 0;
  if (goal.tipo === 'partidos') {
    actual = confirmed.length;
  } else if (goal.tipo === 'horas') {
    const matchMins = confirmed.reduce((s, m) => s + (m.duracionMin || 0), 0);
    const evMins = eventos
      .filter((e) => e.usuarioId === userId && e.fecha >= goal.fechaInicio)
      .reduce((s, e) => s + e.duracionMin, 0);
    const classMins = clases
      .filter((c) => c.alumnosIds.includes(userId) && c.estado !== 'Cancelada' && c.fecha >= goal.fechaInicio)
      .reduce((s, c) => s + c.duracionMin, 0);
    actual = Number(((matchMins + evMins + classMins) / 60).toFixed(1));
  } else {
    const evCount = eventos.filter((e) => e.usuarioId === userId && e.fecha >= goal.fechaInicio).length;
    const clsCount = clases.filter(
      (c) => c.alumnosIds.includes(userId) && c.estado !== 'Cancelada' && c.fecha >= goal.fechaInicio
    ).length;
    actual = evCount + clsCount;
  }

  const porcentaje = goal.meta > 0 ? Math.min(100, Math.round((actual / goal.meta) * 100)) : 0;
  return { actual, porcentaje, cumplido: actual >= goal.meta && goal.meta > 0 };
}

// ---------- P01: Smart Compatibility (Rule-Based, No AI API) ----------

const SKILL_ORDER: Record<SkillLevel, number> = {
  Principiante: 1,
  Intermedio: 2,
  Avanzado: 3,
  Pro: 4,
};

export interface CompatibilityResult {
  candidate: Usuario;
  elegible: boolean;
  motivoExclusion?: string;
  datosSuficientes: boolean;
  scoreTotal: number | null; // null when insufficient data or excluded
  factores: {
    factor: string;
    pesoPct: number;
    obtenidoPct: number;
    detalle: string;
  }[];
}

export function computeCompatibilityList(
  me: Usuario,
  candidates: Usuario[],
  weights?: PreferenciaCompatibilidad
): CompatibilityResult[] {
  const wNivel = weights?.pesoNivel ?? 40;
  const wDisp = weights?.pesoDisponibilidad ?? 25;
  const wUbic = weights?.pesoUbicacion ?? 15;
  const wMod = weights?.pesoModalidad ?? 10;
  const wAsist = weights?.pesoAsistencia ?? 10;
  const weightSum = Math.max(1, wNivel + wDisp + wUbic + wMod + wAsist);

  return candidates
    .filter((c) => c.rol === 'jugador' && c.id !== me.id)
    .map((candidate) => {
      // Mandatory filters: blocked, privacy/directory opt-out, minor safety
      if (me.bloqueadosIds?.includes(candidate.id) || candidate.bloqueadosIds?.includes(me.id)) {
        return {
          candidate,
          elegible: false,
          motivoExclusion: 'Usuario bloqueado por preferencias de seguridad.',
          datosSuficientes: false,
          scoreTotal: null,
          factores: [],
        };
      }

      if (candidate.mostrarEnBuscador === false || candidate.perfilPublico === false) {
        return {
          candidate,
          elegible: false,
          motivoExclusion: 'Perfil privado o excluido del buscador.',
          datosSuficientes: false,
          scoreTotal: null,
          factores: [],
        };
      }

      if (Boolean(me.esMenor) !== Boolean(candidate.esMenor)) {
        return {
          candidate,
          elegible: false,
          motivoExclusion: 'Protección de menores: solo emparejamiento dentro de categoría con tutor.',
          datosSuficientes: false,
          scoreTotal: null,
          factores: [],
        };
      }

      const myDays = me.disponibilidad?.dias || [];
      const myFranjas = me.disponibilidad?.franjas || [];
      const candDays = candidate.disponibilidad?.dias || [];
      const candFranjas = candidate.disponibilidad?.franjas || [];

      if (myDays.length === 0 || candDays.length === 0) {
        return {
          candidate,
          elegible: true,
          datosSuficientes: false,
          scoreTotal: null,
          factores: [
            {
              factor: 'Disponibilidad declarada',
              pesoPct: wDisp,
              obtenidoPct: 0,
              detalle: 'Datos insuficientes: falta declarar horarios en alguno de los perfiles.',
            },
          ],
        };
      }

      const sharedDays = myDays.filter((d) => candDays.includes(d));
      const sharedFranjas = myFranjas.filter((f) => candFranjas.includes(f));
      if (sharedDays.length === 0 || (myFranjas.length > 0 && candFranjas.length > 0 && sharedFranjas.length === 0)) {
        return {
          candidate,
          elegible: false,
          motivoExclusion: 'Sin horarios coincidentes declarados.',
          datosSuficientes: true,
          scoreTotal: 0,
          factores: [],
        };
      }

      // 1. Nivel (40%)
      const levelDiff = Math.abs(SKILL_ORDER[me.nivel] - SKILL_ORDER[candidate.nivel]);
      const nivelRatio = levelDiff === 0 ? 1 : levelDiff === 1 ? 0.65 : 0.25;

      // 2. Disponibilidad (25%)
      const dispRatio = Math.min(1, (sharedDays.length / Math.max(1, myDays.length)) * 0.7 + (sharedFranjas.length > 0 ? 0.3 : 0));

      // 3. Ubicación / Club (15%)
      const sharedClubs = me.favoritosSedes.filter((s) => candidate.favoritosSedes.includes(s));
      const sameProv = me.provincia === candidate.provincia;
      const ubicRatio = sharedClubs.length > 0 ? 1 : sameProv ? 0.6 : 0.2;

      // 4. Modalidad / Preferencias (10%)
      const myMods = me.preferenciasModalidad || [];
      const candMods = candidate.preferenciasModalidad || [];
      const sharedMods = myMods.filter((m) => candMods.includes(m));
      const modRatio = myMods.length === 0 || candMods.length === 0 ? 0.5 : sharedMods.length > 0 ? 1 : 0.2;

      // 5. Asistencia / Participación (10%)
      const asistRatio = Math.min(1, Math.max(0, candidate.asistenciaScore / 100));

      const raw =
        (nivelRatio * wNivel +
          dispRatio * wDisp +
          ubicRatio * wUbic +
          modRatio * wMod +
          asistRatio * wAsist) /
        weightSum;
      const scoreTotal = Math.round(raw * 100);

      return {
        candidate,
        elegible: true,
        datosSuficientes: true,
        scoreTotal,
        factores: [
          {
            factor: 'Nivel deportivo',
            pesoPct: wNivel,
            obtenidoPct: Math.round(nivelRatio * 100),
            detalle: `${candidate.nivel} (tú: ${me.nivel})`,
          },
          {
            factor: 'Disponibilidad coincidente',
            pesoPct: wDisp,
            obtenidoPct: Math.round(dispRatio * 100),
            detalle: `${sharedDays.join(', ')} · ${sharedFranjas.join(', ') || 'Franja abierta'}`,
          },
          {
            factor: 'Club y ubicación',
            pesoPct: wUbic,
            obtenidoPct: Math.round(ubicRatio * 100),
            detalle: sharedClubs.length > 0 ? 'Comparten club favorito' : `${candidate.distrito}, ${candidate.provincia}`,
          },
          {
            factor: 'Modalidad',
            pesoPct: wMod,
            obtenidoPct: Math.round(modRatio * 100),
            detalle: sharedMods.length > 0 ? sharedMods.join(', ') : 'Sin preferencia común explícita',
          },
          {
            factor: 'Asistencia',
            pesoPct: wAsist,
            obtenidoPct: Math.round(asistRatio * 100),
            detalle: `${candidate.asistenciaScore}% asistencia verificada`,
          },
        ],
      };
    });
}

// ---------- E09 & P04: Tennis Scoreboard State Machine ----------

const POINT_LABELS = ['0', '15', '30', '40'] as const;

export function formatCurrentGamePoints(m: Pick<MarcadorPartido, 'puntosA' | 'puntosB' | 'tieBreakActivo'>): {
  a: string;
  b: string;
} {
  if (m.tieBreakActivo) {
    return { a: String(m.puntosA), b: String(m.puntosB) };
  }
  const a = m.puntosA;
  const b = m.puntosB;
  if (a >= 3 && b >= 3) {
    if (a === b) return { a: '40', b: '40' };
    return a > b ? { a: 'AD', b: '40' } : { a: '40', b: 'AD' };
  }
  return {
    a: POINT_LABELS[Math.min(3, a)] || '0',
    b: POINT_LABELS[Math.min(3, b)] || '0',
  };
}

export function formatMarcadorSetsString(m: Pick<MarcadorPartido, 'setsA' | 'setsB' | 'juegosA' | 'juegosB' | 'estado'>): string {
  const parts: string[] = [];
  for (let i = 0; i < m.setsA.length; i++) {
    parts.push(`${m.setsA[i]}-${m.setsB[i]}`);
  }
  if (m.estado !== 'Finalizado' && (m.juegosA > 0 || m.juegosB > 0)) {
    parts.push(`${m.juegosA}-${m.juegosB}`);
  }
  return parts.join(', ') || '0-0';
}

export function createMarcadorPartido(input: {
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
  restringidoMenores?: boolean;
}): MarcadorPartido {
  return {
    id: `marc_${Date.now()}`,
    creadorId: input.creadorId,
    sedeId: input.sedeId,
    modalidad: input.modalidad,
    equipoANombre: input.equipoANombre,
    equipoBNombre: input.equipoBNombre,
    equipoAId: input.equipoAId,
    equipoBId: input.equipoBId,
    mejorDeSets: input.mejorDeSets,
    conTieBreak: input.conTieBreak,
    superTieBreakUltimoSet: input.superTieBreakUltimoSet,
    estado: 'En curso',
    setsA: [],
    setsB: [],
    juegosA: 0,
    juegosB: 0,
    puntosA: 0,
    puntosB: 0,
    tieBreakActivo: false,
    historialPuntos: [],
    enVivoPublico: false,
    restringidoMenores: Boolean(input.restringidoMenores),
  };
}

export function applyPointToScoreboard(marcador: MarcadorPartido, equipo: 'A' | 'B'): MarcadorPartido {
  if (marcador.estado !== 'En curso') return marcador;

  let setsA = [...marcador.setsA];
  let setsB = [...marcador.setsB];
  let juegosA = marcador.juegosA;
  let juegosB = marcador.juegosB;
  let puntosA = marcador.puntosA + (equipo === 'A' ? 1 : 0);
  let puntosB = marcador.puntosB + (equipo === 'B' ? 1 : 0);
  let tieBreakActivo = marcador.tieBreakActivo;
  let estado: MarcadorPartido['estado'] = marcador.estado;
  let ganadorEquipo = marcador.ganadorEquipo;

  const isDecidingSet = marcador.mejorDeSets === 3 && setsA.length === 2;
  const isSuperTB = tieBreakActivo && isDecidingSet && marcador.superTieBreakUltimoSet;

  const commitSetWinner = (winner: 'A' | 'B', finalJA: number, finalJB: number) => {
    setsA = [...setsA, finalJA];
    setsB = [...setsB, finalJB];
    juegosA = 0;
    juegosB = 0;
    puntosA = 0;
    puntosB = 0;
    tieBreakActivo = false;

    const neededSets = marcador.mejorDeSets === 1 ? 1 : 2;
    const winsA = setsA.filter((a, i) => a > setsB[i]).length;
    const winsB = setsB.filter((b, i) => b > setsA[i]).length;
    if (winsA >= neededSets) {
      estado = 'Finalizado';
      ganadorEquipo = 'A';
    } else if (winsB >= neededSets) {
      estado = 'Finalizado';
      ganadorEquipo = 'B';
    } else if (marcador.mejorDeSets === 3 && setsA.length === 2 && marcador.superTieBreakUltimoSet) {
      tieBreakActivo = true;
    }
    void winner;
  };

  if (tieBreakActivo) {
    const target = isSuperTB ? 10 : 7;
    if ((puntosA >= target || puntosB >= target) && Math.abs(puntosA - puntosB) >= 2) {
      const winner: 'A' | 'B' = puntosA > puntosB ? 'A' : 'B';
      if (isSuperTB) {
        commitSetWinner(winner, puntosA, puntosB);
      } else {
        const finalJA = winner === 'A' ? juegosA + 1 : juegosA;
        const finalJB = winner === 'B' ? juegosB + 1 : juegosB;
        commitSetWinner(winner, finalJA, finalJB);
      }
    }
  } else {
    // Normal game
    const gameWonA = puntosA >= 4 && puntosA - puntosB >= 2;
    const gameWonB = puntosB >= 4 && puntosB - puntosA >= 2;
    if (gameWonA || gameWonB) {
      const gWinner: 'A' | 'B' = gameWonA ? 'A' : 'B';
      if (gWinner === 'A') juegosA += 1;
      else juegosB += 1;
      puntosA = 0;
      puntosB = 0;

      if (marcador.conTieBreak && juegosA === 6 && juegosB === 6) {
        tieBreakActivo = true;
      } else if ((juegosA >= 6 || juegosB >= 6) && Math.abs(juegosA - juegosB) >= 2) {
        commitSetWinner(gWinner, juegosA, juegosB);
      }
    }
  }

  const ptsFmt = formatCurrentGamePoints({ puntosA, puntosB, tieBreakActivo });
  const scoreLine = `${formatMarcadorSetsString({ setsA, setsB, juegosA, juegosB, estado })} · ${ptsFmt.a}-${ptsFmt.b}`;
  const who = equipo === 'A' ? marcador.equipoANombre : marcador.equipoBNombre;
  const ev = {
    id: `ep_${Date.now()}_${marcador.historialPuntos.length + 1}`,
    secuencia: marcador.historialPuntos.length + 1,
    equipo,
    resumen: `Punto para ${who}`,
    marcadorTexto: scoreLine,
    hora: formatHour12('18:00'),
  };

  return {
    ...marcador,
    setsA,
    setsB,
    juegosA,
    juegosB,
    puntosA,
    puntosB,
    tieBreakActivo,
    estado,
    ganadorEquipo,
    historialPuntos: [...marcador.historialPuntos, ev],
  };
}

export function undoLastPointFromScoreboard(marcador: MarcadorPartido): MarcadorPartido {
  if (marcador.historialPuntos.length === 0) return marcador;
  const remainingEvents = marcador.historialPuntos.slice(0, -1);
  let rebuilt: MarcadorPartido = {
    ...marcador,
    estado: 'En curso',
    setsA: [],
    setsB: [],
    juegosA: 0,
    juegosB: 0,
    puntosA: 0,
    puntosB: 0,
    tieBreakActivo: false,
    ganadorEquipo: undefined,
    historialPuntos: [],
  };
  for (const ev of remainingEvents) {
    rebuilt = applyPointToScoreboard(rebuilt, ev.equipo);
  }
  return rebuilt;
}

// ---------- E08 & P05: Deduplicated Achievements ----------

export function evaluateUserAchievements(
  existing: LogroDesbloqueado[],
  user: Usuario,
  partidos: PartidoResultado[],
  objetivos: ObjetivoDeportivo[],
  equipamiento: Equipamiento[],
  clases: { alumnosIds: string[]; fecha: string; duracionMin: number; estado: string }[]
): LogroDesbloqueado[] {
  const userExisting = new Set(existing.filter((l) => l.usuarioId === user.id).map((l) => l.codigo));
  const stats = computePlayerDashboard(partidos, user.id);
  const newUnlocked: LogroDesbloqueado[] = [];
  const today = '2026-11-26';

  const candidates: {
    codigo: string;
    titulo: string;
    descripcion: string;
    categoria: 'Essential' | 'Plus';
    regla: string;
    met: boolean;
  }[] = [
    {
      codigo: 'PRIMER_TRIUNFO',
      titulo: 'Primera victoria confirmada',
      descripcion: 'Ganaste un partido confirmado en el club.',
      categoria: 'Essential',
      regla: 'Al menos 1 victoria en partido confirmado.',
      met: stats.victorias >= 1,
    },
    {
      codigo: 'CINCO_PARTIDOS',
      titulo: 'Jugador constante',
      descripcion: 'Completaste 5 o más partidos confirmados.',
      categoria: 'Essential',
      regla: '5 partidos confirmados acumulados.',
      met: stats.partidosConfirmados >= 5,
    },
    {
      codigo: 'DOBLES_ACTIVO',
      titulo: 'Espíritu de dobles',
      descripcion: 'Participaste en 2 o más partidos de dobles confirmados.',
      categoria: 'Plus',
      regla: '2 partidos confirmados en modalidad Dobles.',
      met: (stats.porModalidad.find((m) => m.modalidad === 'Dobles')?.jugados || 0) >= 2,
    },
    {
      codigo: 'META_CUMPLIDA',
      titulo: 'Meta alcanzada',
      descripcion: 'Completaste un objetivo deportivo personal.',
      categoria: 'Essential',
      regla: 'Completar cualquier objetivo semanal o mensual.',
      met: objetivos.some(
        (o) =>
          o.usuarioId === user.id &&
          (o.estado === 'Completado' || computeGoalProgress(o, partidos, [], clases, user.id).cumplido)
      ),
    },
    {
      codigo: 'EQUIPO_CUIDADO',
      titulo: 'Raqueta registrada',
      descripcion: 'Llevas control técnico de tu equipamiento y tensión.',
      categoria: 'Essential',
      regla: 'Registrar al menos 1 raqueta en Mi Equipamiento.',
      met: equipamiento.some((e) => e.usuarioId === user.id && !e.archivada),
    },
    {
      codigo: 'RACHA_VICTORIAS',
      titulo: 'Racha ganadora (3+)',
      descripcion: 'Encadenaste 3 o más victorias consecutivas.',
      categoria: 'Plus',
      regla: 'Mejor racha de victorias >= 3 (solo competitivos/amistosos confirmados).',
      met: stats.mejorRachaVictorias >= 3,
    },
  ];

  for (const c of candidates) {
    if (c.met && !userExisting.has(c.codigo)) {
      newUnlocked.push({
        id: `log_${user.id}_${c.codigo}`,
        usuarioId: user.id,
        codigo: c.codigo,
        titulo: c.titulo,
        descripcion: c.descripcion,
        categoria: c.categoria,
        regla: c.regla,
        fecha: today,
      });
    }
  }

  return newUnlocked;
}

// ---------- P07: Tournament Bracket Generator & Auto-Advance ----------

export function generateTournamentDraw(
  torneo: Torneo,
  canchasIds: string[]
): { ok: boolean; partidos?: PartidoTorneo[]; error?: string } {
  const uniquePlayers = Array.from(new Set(torneo.inscritosIds));
  if (uniquePlayers.length < 4) {
    return { ok: false, error: 'Se necesitan al menos 4 participantes inscritos para generar el cuadro.' };
  }

  // Place seeded players first, then remaining without duplicates
  const seeds = torneo.cabezasSerieIds.filter((id) => uniquePlayers.includes(id));
  const rest = uniquePlayers.filter((id) => !seeds.includes(id));
  const ordered = [...seeds, ...rest].slice(0, torneo.cupoMax);

  const partidos: PartidoTorneo[] = [];
  if (ordered.length >= 8) {
    // 4 quarters -> 2 semis -> 1 final
    const pairs = [
      [ordered[0], ordered[7]],
      [ordered[3], ordered[4]],
      [ordered[2], ordered[5]],
      [ordered[1], ordered[6]],
    ];
    pairs.forEach(([a, b], idx) => {
      partidos.push({
        id: `${torneo.id}_q${idx + 1}`,
        ronda: 'Cuartos',
        orden: idx + 1,
        jugadorAId: a,
        jugadorBId: b,
        canchaId: canchasIds[idx % Math.max(1, canchasIds.length)],
        fecha: torneo.fechaInicio,
        hora: idx < 2 ? '09:00' : '10:30',
        estado: 'Programado',
      });
    });
    partidos.push(
      { id: `${torneo.id}_s1`, ronda: 'Semifinal', orden: 1, estado: 'Pendiente' },
      { id: `${torneo.id}_s2`, ronda: 'Semifinal', orden: 2, estado: 'Pendiente' },
      { id: `${torneo.id}_f1`, ronda: 'Final', orden: 1, estado: 'Pendiente' }
    );
  } else {
    // 4-player Semifinals -> Final
    partidos.push(
      {
        id: `${torneo.id}_s1`,
        ronda: 'Semifinal',
        orden: 1,
        jugadorAId: ordered[0],
        jugadorBId: ordered[3],
        canchaId: canchasIds[0],
        fecha: torneo.fechaInicio,
        hora: '09:00',
        estado: 'Programado',
      },
      {
        id: `${torneo.id}_s2`,
        ronda: 'Semifinal',
        orden: 2,
        jugadorAId: ordered[1],
        jugadorBId: ordered[2],
        canchaId: canchasIds[1] || canchasIds[0],
        fecha: torneo.fechaInicio,
        hora: '09:00',
        estado: 'Programado',
      },
      { id: `${torneo.id}_f1`, ronda: 'Final', orden: 1, estado: 'Pendiente' }
    );
  }

  return { ok: true, partidos };
}

export function advanceTournamentMatch(
  torneo: Torneo,
  partidoTorneoId: string,
  ganadorId: string,
  marcadorSets: string
): Torneo {
  const target = torneo.partidos.find((p) => p.id === partidoTorneoId);
  if (!target || target.estado === 'Finalizado') return torneo;
  if (ganadorId !== target.jugadorAId && ganadorId !== target.jugadorBId) return torneo;

  const nextPartidos = torneo.partidos.map((p) =>
    p.id === partidoTorneoId
      ? { ...p, ganadorId, marcadorSets, estado: 'Finalizado' as const }
      : { ...p }
  );

  // Propagate winner into next round
  if (target.ronda === 'Cuartos') {
    const semiOrden = target.orden <= 2 ? 1 : 2;
    const isSlotA = target.orden % 2 === 1;
    const semi = nextPartidos.find((p) => p.ronda === 'Semifinal' && p.orden === semiOrden);
    if (semi) {
      if (isSlotA) semi.jugadorAId = ganadorId;
      else semi.jugadorBId = ganadorId;
      if (semi.jugadorAId && semi.jugadorBId && semi.estado === 'Pendiente') {
        semi.estado = 'Programado';
      }
    }
  } else if (target.ronda === 'Semifinal') {
    const fin = nextPartidos.find((p) => p.ronda === 'Final');
    if (fin) {
      if (target.orden === 1) fin.jugadorAId = ganadorId;
      else fin.jugadorBId = ganadorId;
      if (fin.jugadorAId && fin.jugadorBId && fin.estado === 'Pendiente') {
        fin.estado = 'Programado';
      }
    }
  }

  const finalMatch = nextPartidos.find((p) => p.ronda === 'Final');
  const isFinished = finalMatch?.estado === 'Finalizado';

  return {
    ...torneo,
    estado: isFinished ? 'Finalizado' : 'En curso',
    partidos: nextPartidos,
  };
}

// ---------- P10: Rule-Based Tennis Coach (Deterministic, No Paid Generative AI) ----------

export interface CoachRecommendation {
  id: string;
  titulo: string;
  mensaje: string;
  razonamiento: string;
  datosSuficientes: boolean;
}

export function generateCoachRecommendations(
  state: Pick<
    AppState,
    'partidos' | 'usuarios' | 'objetivos' | 'equipamiento' | 'planesAcademia' | 'reglasCoach' | 'preferenciasCompatibilidad'
  >,
  userId: string
): CoachRecommendation[] {
  const user = state.usuarios.find((u) => u.id === userId);
  if (!user) return [];

  const recs: CoachRecommendation[] = [];
  const activeRules = new Set(state.reglasCoach.filter((r) => r.activa).map((r) => r.codigo));
  const stats = computePlayerDashboard(state.partidos, userId, { usuarios: state.usuarios });

  if (activeRules.has('RESUMEN_MENSUAL')) {
    if (stats.partidosConfirmados === 0) {
      recs.push({
        id: 'coach_resumen',
        titulo: 'Resumen del mes',
        mensaje: 'Aún no registras partidos confirmados en el sistema.',
        razonamiento: 'Datos insuficientes: se requiere al menos 1 partido confirmado para analizar tu rendimiento.',
        datosSuficientes: false,
      });
    } else {
      recs.push({
        id: 'coach_resumen',
        titulo: 'Resumen de actividad real',
        mensaje: `Llevas ${stats.partidosConfirmados} partidos confirmados (${stats.victorias}V–${stats.derrotas}D, ${stats.efectividadPct}% efectividad) y ${stats.horasRegistradas} h registradas.`,
        razonamiento: `Regla RESUMEN_MENSUAL: calculado sobre ${stats.partidosConfirmados} resultados con estado Confirmado.`,
        datosSuficientes: true,
      });
    }
  }

  if (activeRules.has('PATRON_TIEBREAK')) {
    if (stats.tieBreaksJugados < 2) {
      recs.push({
        id: 'coach_tb',
        titulo: 'Análisis de sets ajustados y tie-breaks',
        mensaje: 'Muestra insuficiente de tie-breaks registrados para detectar un patrón fiable.',
        razonamiento: `Regla PATRON_TIEBREAK requiere >= 2 tie-breaks; actualmente tienes ${stats.tieBreaksJugados} registrado(s).`,
        datosSuficientes: false,
      });
    } else {
      const tbPct = Math.round((stats.tieBreaksGanados / stats.tieBreaksJugados) * 100);
      recs.push({
        id: 'coach_tb',
        titulo: 'Desempeño en tie-breaks',
        mensaje:
          tbPct >= 50
            ? `Sólido en cierres: ganaste ${stats.tieBreaksGanados} de ${stats.tieBreaksJugados} tie-breaks (${tbPct}%). Mantén tu patrón de primer saque al cuerpo.`
            : `Oportunidad en puntos de presión: ganaste ${stats.tieBreaksGanados} de ${stats.tieBreaksJugados} tie-breaks (${tbPct}%). Practica secuencias de 2 primeros saques seguros antes de subir a la red.`,
        razonamiento: `Regla PATRON_TIEBREAK: detectados ${stats.tieBreaksJugados} tie-breaks en tus marcadores confirmados.`,
        datosSuficientes: true,
      });
    }
  }

  if (activeRules.has('COMPANERO_COMPATIBLE')) {
    const prefs = state.preferenciasCompatibilidad.find((p) => p.usuarioId === userId);
    const matches = computeCompatibilityList(user, state.usuarios, prefs)
      .filter((r) => r.elegible && r.datosSuficientes && r.scoreTotal !== null)
      .sort((a, b) => (b.scoreTotal || 0) - (a.scoreTotal || 0));

    if (matches.length === 0) {
      recs.push({
        id: 'coach_comp',
        titulo: 'Sugerencia de compañero',
        mensaje: 'No hay candidatos elegibles con horarios declarados coincidentes en este momento.',
        razonamiento: 'Regla COMPANERO_COMPATIBLE: revisa tu disponibilidad declarada o filtros de buscador.',
        datosSuficientes: false,
      });
    } else {
      const best = matches[0];
      recs.push({
        id: 'coach_comp',
        titulo: `Compañero sugerido: ${best.candidate.nombre} (${best.scoreTotal}% coincidencia)`,
        mensaje: `Nivel ${best.candidate.nivel} · ${best.factores.find((f) => f.factor.includes('Disponibilidad'))?.detalle || ''}.`,
        razonamiento: 'Regla COMPANERO_COMPATIBLE: mayor puntaje ponderado cumpliendo elegibilidad, privacidad y cruce horario.',
        datosSuficientes: true,
      });
    }
  }

  if (activeRules.has('RUTINA_SAQUE')) {
    const myPlan = state.planesAcademia.find((p) => p.alumnoId === userId);
    const pendingDrills = myPlan?.ejercicios.filter((e) => !e.completado) || [];
    if (!myPlan || pendingDrills.length === 0) {
      recs.push({
        id: 'coach_rutina',
        titulo: 'Práctica técnica asignada',
        mensaje: myPlan
          ? 'Completaste todos los ejercicios actuales de tu plan en Academia Digital.'
          : 'Aún no tienes un plan de academia asignado por un instructor.',
        razonamiento: 'Regla RUTINA_SAQUE: revisa estado de ejercicios en Academia Digital.',
        datosSuficientes: Boolean(myPlan),
      });
    } else {
      recs.push({
        id: 'coach_rutina',
        titulo: `Siguiente ejercicio: ${pendingDrills[0].nombre}`,
        mensaje: `Tienes ${pendingDrills.length} ejercicio(s) pendiente(s) en "${myPlan.titulo}" (${pendingDrills[0].duracionMin} min).`,
        razonamiento: `Regla RUTINA_SAQUE: primer ejercicio pendiente de tu instructor.`,
        datosSuficientes: true,
      });
    }
  }

  return recs;
}

// ---------- P13–P16: Memberships, Wallet, Loyalty & Inventory Helpers ----------

export function computeWalletBalance(
  movimientos: { usuarioId: string; monto: number }[],
  userId: string
): number {
  const sum = movimientos
    .filter((m) => m.usuarioId === userId)
    .reduce((acc, m) => acc + m.monto, 0);
  return Number(Math.max(0, sum).toFixed(2));
}

export function computeLoyaltyPoints(
  movimientos: { usuarioId: string; puntos: number }[],
  userId: string
): number {
  return Math.max(
    0,
    movimientos.filter((m) => m.usuarioId === userId).reduce((acc, m) => acc + m.puntos, 0)
  );
}

export function getActiveMembershipForUser(
  state: Pick<AppState, 'membresiasUsuario' | 'membresiaPlanes' | 'organizaciones' | 'sedes'>,
  userId: string,
  sedeId?: string
): { plan?: AppState['membresiaPlanes'][number]; descuentoPct: number; pasesRestantes: number } {
  const mem = state.membresiasUsuario.find((m) => m.usuarioId === userId && m.estado === 'Activa');
  if (!mem) return { descuentoPct: 0, pasesRestantes: 0 };
  const plan = state.membresiaPlanes.find((p) => p.id === mem.planId);
  if (!plan) return { descuentoPct: 0, pasesRestantes: 0 };

  if (sedeId) {
    const sede = state.sedes.find((s) => s.id === sedeId);
    if (sede && sede.organizacionId !== plan.organizacionId) {
      return { plan, descuentoPct: 0, pasesRestantes: mem.invitadosRestantes };
    }
  }

  return {
    plan,
    descuentoPct: plan.descuentoReservaPct,
    pasesRestantes: mem.invitadosRestantes,
  };
}

export function getAvailableRentalStock(
  state: Pick<AppState, 'recursosAlquiler' | 'reservasAlquiler'>,
  recursoId: string,
  fecha: string,
  horaInicio: string
): number {
  const recurso = state.recursosAlquiler.find((r) => r.id === recursoId);
  if (!recurso) return 0;
  const booked = state.reservasAlquiler
    .filter(
      (r) =>
        r.recursoId === recursoId &&
        r.fecha === fecha &&
        r.horaInicio === horaInicio &&
        r.estado !== 'Devuelto'
    )
    .reduce((sum, r) => sum + r.cantidad, 0);
  return Math.max(0, recurso.stockTotal - booked);
}

// Re-export convenience for Modality type usage
export type { Modality };
