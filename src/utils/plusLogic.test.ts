import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceTournamentMatch,
  applyPointToScoreboard,
  computeCompatibilityList,
  computeGoalProgress,
  computeLoyaltyPoints,
  computePlayerDashboard,
  computeRivalsAndDoubles,
  computeWalletBalance,
  createMarcadorPartido,
  evaluateUserAchievements,
  formatCurrentGamePoints,
  generateCoachRecommendations,
  generateTournamentDraw,
  getActiveMembershipForUser,
  getAvailableRentalStock,
  undoLastPointFromScoreboard,
} from './plusLogic';
import { createInitialState } from '../data/seedData';
import type { PartidoResultado, Torneo, Usuario } from '../types/tennis';

test('A03: dashboard analytics handles empty state, missing durations, streaks & tie-breaks cleanly', () => {
  const empty = computePlayerDashboard([], 'u_none');
  assert.equal(empty.partidosConfirmados, 0);
  assert.equal(empty.efectividadPct, null);
  assert.equal(empty.horasRegistradas, 0);
  assert.equal(empty.rachaActual.tipo, 'N/A');

  const partidos: PartidoResultado[] = [
    {
      id: 'pm1',
      sedeId: 's1',
      fecha: '2026-11-20',
      modalidad: 'Individual',
      tipo: 'Competitivo',
      categoria: 'Amateur',
      equipoAIds: ['u1'],
      equipoBIds: ['u2'],
      marcadorSets: '7-6(4), 6-4',
      ganadorEquipo: 'A',
      estado: 'Confirmado',
      eloProcesado: true,
      reportadoPorId: 'u1',
      superficie: 'Dura (Hard Court)',
      duracionMin: 90,
    },
    {
      id: 'pm2',
      sedeId: 's1',
      fecha: '2026-11-22',
      modalidad: 'Individual',
      tipo: 'Amistoso',
      categoria: 'Amateur',
      equipoAIds: ['u1'],
      equipoBIds: ['u2'],
      marcadorSets: '6-7(5), 6-3, 7-6(3)',
      ganadorEquipo: 'A',
      estado: 'Confirmado',
      eloProcesado: false,
      reportadoPorId: 'u1',
      superficie: 'Arcilla',
      // duracionMin intentionally omitted
    },
  ];

  const summary = computePlayerDashboard(partidos, 'u1');
  assert.equal(summary.partidosConfirmados, 2);
  assert.equal(summary.victorias, 2);
  assert.equal(summary.efectividadPct, 100);
  assert.equal(summary.horasRegistradas, 1.5);
  assert.equal(summary.partidosSinDuracion, 1);
  assert.equal(summary.tieBreaksJugados, 3);
  assert.equal(summary.tieBreaksGanados, 2);
  assert.equal(summary.mejorRachaVictorias, 2);
});

test('A04: smart compatibility excludes blocked, private, minor/adult mismatches, and flags insufficient schedule data', () => {
  const me: Usuario = {
    id: 'u_me',
    nombre: 'Julio',
    email: 'j@tcp.pa',
    telefono: '6000',
    rol: 'jugador',
    provincia: 'Panamá',
    distrito: 'Ciudad de Panamá',
    categoria: 'Amateur',
    nivel: 'Intermedio',
    elo: { Junior: 1500, Amateur: 1620, Profesional: 1500 },
    ganados: 5,
    perdidos: 2,
    asistenciaScore: 98,
    favoritosSedes: ['s1'],
    avatarSeed: 'j',
    pushHabilitado: true,
    recordatoriosFrecuencia: 'semanal',
    disponibilidad: { dias: ['Lun', 'Sáb'], franjas: ['Noche (18-22)'] },
    preferenciasModalidad: ['Dobles'],
    perfilPublico: true,
    mostrarEnBuscador: true,
    bloqueadosIds: ['u_blocked'],
  };

  const candCompatible: Usuario = {
    ...me,
    id: 'u_ok',
    nombre: 'Diego',
    bloqueadosIds: [],
  };
  const candBlocked: Usuario = {
    ...me,
    id: 'u_blocked',
    nombre: 'Bloqueado',
    bloqueadosIds: [],
  };
  const candPrivate: Usuario = {
    ...me,
    id: 'u_priv',
    nombre: 'Privado',
    mostrarEnBuscador: false,
    bloqueadosIds: [],
  };
  const candMinor: Usuario = {
    ...me,
    id: 'u_minor',
    nombre: 'Junior',
    esMenor: true,
    bloqueadosIds: [],
  };
  const candNoOverlap: Usuario = {
    ...me,
    id: 'u_no_overlap',
    nombre: 'Sin cruce',
    disponibilidad: { dias: ['Mar'], franjas: ['Mañana (06-11)'] },
    bloqueadosIds: [],
  };
  const candMissingAvail: Usuario = {
    ...me,
    id: 'u_missing',
    nombre: 'Sin horario',
    disponibilidad: { dias: [], franjas: [] },
    bloqueadosIds: [],
  };

  const results = computeCompatibilityList(me, [
    candCompatible,
    candBlocked,
    candPrivate,
    candMinor,
    candNoOverlap,
    candMissingAvail,
  ]);

  const byId = Object.fromEntries(results.map((r) => [r.candidate.id, r]));
  assert.equal(byId.u_ok.elegible, true);
  assert.equal(byId.u_ok.datosSuficientes, true);
  assert.equal(byId.u_ok.scoreTotal, 100);

  assert.equal(byId.u_blocked.elegible, false);
  assert.equal(byId.u_priv.elegible, false);
  assert.equal(byId.u_minor.elegible, false);
  assert.equal(byId.u_no_overlap.elegible, false);
  assert.equal(byId.u_missing.datosSuficientes, false);
  assert.equal(byId.u_missing.scoreTotal, null);
});

test('A05: tennis scoreboard handles Deuce/AD, 6-6 Tie-Break 7pts, 3rd set Super Tie-Break 10pts & Undo', () => {
  let sb = createMarcadorPartido({
    creadorId: 'u1',
    sedeId: 's1',
    modalidad: 'Individual',
    equipoANombre: 'Julio',
    equipoBNombre: 'Diego',
    mejorDeSets: 3,
    conTieBreak: true,
    superTieBreakUltimoSet: true,
  });

  // Reach 40-40 Deuce (3 points each)
  for (let i = 0; i < 3; i++) {
    sb = applyPointToScoreboard(sb, 'A');
    sb = applyPointToScoreboard(sb, 'B');
  }
  assert.deepEqual(formatCurrentGamePoints(sb), { a: '40', b: '40' });

  // Advantage A
  sb = applyPointToScoreboard(sb, 'A');
  assert.deepEqual(formatCurrentGamePoints(sb), { a: 'AD', b: '40' });

  // Undo returns to 40-40
  sb = undoLastPointFromScoreboard(sb);
  assert.deepEqual(formatCurrentGamePoints(sb), { a: '40', b: '40' });

  // A wins AD then game
  sb = applyPointToScoreboard(sb, 'A');
  sb = applyPointToScoreboard(sb, 'A');
  assert.equal(sb.juegosA, 1);
  assert.equal(sb.juegosB, 0);

  // Reach 6-6 in Set 1 -> activates 7-point Tie-Break
  let tbBoard = createMarcadorPartido({
    creadorId: 'u1',
    sedeId: 's1',
    modalidad: 'Individual',
    equipoANombre: 'A',
    equipoBNombre: 'B',
    mejorDeSets: 3,
    conTieBreak: true,
    superTieBreakUltimoSet: true,
  });
  tbBoard = { ...tbBoard, juegosA: 6, juegosB: 5 };
  for (let i = 0; i < 4; i++) tbBoard = applyPointToScoreboard(tbBoard, 'B');
  assert.equal(tbBoard.juegosA, 6);
  assert.equal(tbBoard.juegosB, 6);
  assert.equal(tbBoard.tieBreakActivo, true);

  // Win tie-break 7-5 -> Set 1 closes 7-6
  for (let i = 0; i < 5; i++) {
    tbBoard = applyPointToScoreboard(tbBoard, 'A');
    tbBoard = applyPointToScoreboard(tbBoard, 'B');
  }
  tbBoard = applyPointToScoreboard(tbBoard, 'A');
  tbBoard = applyPointToScoreboard(tbBoard, 'A');
  assert.deepEqual(tbBoard.setsA, [7]);
  assert.deepEqual(tbBoard.setsB, [6]);
  assert.equal(tbBoard.tieBreakActivo, false);

  // Split sets (1-1) activates Super Tie-Break (10 pts) in 3rd set
  let superBoard = {
    ...tbBoard,
    setsA: [6],
    setsB: [4],
    juegosA: 4,
    juegosB: 5,
    tieBreakActivo: false,
  };
  for (let i = 0; i < 4; i++) superBoard = applyPointToScoreboard(superBoard, 'B');
  assert.deepEqual(superBoard.setsA, [6, 4]);
  assert.deepEqual(superBoard.setsB, [4, 6]);
  assert.equal(superBoard.tieBreakActivo, true); // Super TB active

  for (let i = 0; i < 10; i++) superBoard = applyPointToScoreboard(superBoard, 'A');
  assert.equal(superBoard.estado, 'Finalizado');
  assert.equal(superBoard.ganadorEquipo, 'A');
  assert.deepEqual(superBoard.setsA, [6, 4, 10]);
  assert.deepEqual(superBoard.setsB, [4, 6, 0]);
});

test('A06: 8-player tournament draw avoids duplicates and advances winners through final', () => {
  const torneo: Torneo = {
    id: 'tor_test',
    sedeId: 's1',
    nombre: 'Copa Test',
    categoria: 'Amateur',
    modalidad: 'Individual',
    formato: 'Eliminación directa',
    fechaInicio: '2026-12-05',
    cupoMax: 8,
    tarifaDemo: 25,
    reglas: '3 sets',
    estado: 'Abierto',
    inscritosIds: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p1'], // intentional dup
    listaEsperaIds: [],
    cabezasSerieIds: ['p1', 'p2'],
    partidos: [],
  };

  const draw = generateTournamentDraw(torneo, ['c1', 'c2']);
  assert.equal(draw.ok, true);
  assert.ok(draw.partidos);
  const qf = draw.partidos!.filter((p) => p.ronda === 'Cuartos');
  assert.equal(qf.length, 4);
  const assignedPlayers = qf.flatMap((p) => [p.jugadorAId, p.jugadorBId]);
  assert.equal(new Set(assignedPlayers).size, 8);

  let running: Torneo = { ...torneo, estado: 'En curso', partidos: draw.partidos! };
  // Advance all 4 quarterfinals
  running = advanceTournamentMatch(running, 'tor_test_q1', qf[0].jugadorAId!, '6-3, 6-2');
  running = advanceTournamentMatch(running, 'tor_test_q2', qf[1].jugadorAId!, '6-4, 6-4');
  running = advanceTournamentMatch(running, 'tor_test_q3', qf[2].jugadorAId!, '7-5, 6-3');
  running = advanceTournamentMatch(running, 'tor_test_q4', qf[3].jugadorAId!, '6-1, 6-2');

  const s1 = running.partidos.find((p) => p.id === 'tor_test_s1')!;
  const s2 = running.partidos.find((p) => p.id === 'tor_test_s2')!;
  assert.equal(s1.estado, 'Programado');
  assert.equal(s2.estado, 'Programado');

  running = advanceTournamentMatch(running, 'tor_test_s1', s1.jugadorAId!, '6-4, 7-5');
  running = advanceTournamentMatch(running, 'tor_test_s2', s2.jugadorAId!, '6-2, 6-3');
  const fin = running.partidos.find((p) => p.id === 'tor_test_f1')!;
  assert.equal(fin.estado, 'Programado');

  running = advanceTournamentMatch(running, 'tor_test_f1', fin.jugadorAId!, '6-3, 6-4');
  assert.equal(running.estado, 'Finalizado');
});

test('A07: rule-based Tennis Coach flags insufficient data for new player and produces grounded tips for Julio', () => {
  const state = createInitialState();
  const julioRecs = generateCoachRecommendations(state, 'u_carlos');
  assert.ok(julioRecs.length >= 3);
  assert.ok(julioRecs.some((r) => r.datosSuficientes));

  const rookie: Usuario = {
    ...state.usuarios[0],
    id: 'u_rookie',
    nombre: 'Nuevo Jugador',
    disponibilidad: { dias: [], franjas: [] },
  };
  const rookieState = { ...state, usuarios: [...state.usuarios, rookie] };
  const rookieRecs = generateCoachRecommendations(rookieState, 'u_rookie');
  assert.ok(rookieRecs.every((r) => !r.datosSuficientes));
});

test('A08: wallet balance, loyalty points, membership discount & rental stock boundaries', () => {
  const state = createInitialState();

  const bal = computeWalletBalance(
    [
      { usuarioId: 'u1', monto: 50 },
      { usuarioId: 'u1', monto: -18.5 },
      { usuarioId: 'u2', monto: 100 },
    ],
    'u1'
  );
  assert.equal(bal, 31.5);

  const pts = computeLoyaltyPoints(
    [
      { usuarioId: 'u1', puntos: 120 },
      { usuarioId: 'u1', puntos: -40 },
    ],
    'u1'
  );
  assert.equal(pts, 80);

  const mem = getActiveMembershipForUser(state, 'u_carlos', 'sede_tcp');
  assert.equal(mem.descuentoPct > 0, true);

  const rec = state.recursosAlquiler[0];
  const initialStock = getAvailableRentalStock(state, rec.id, '2026-12-01', '10:00');
  assert.equal(initialStock, rec.stockTotal);

  const exhaustedState = {
    ...state,
    reservasAlquiler: [
      {
        id: 'ra_test',
        recursoId: rec.id,
        sedeId: rec.sedeId,
        usuarioId: 'u_carlos',
        fecha: '2026-12-01',
        horaInicio: '10:00',
        cantidad: rec.stockTotal,
        total: rec.precioHora * rec.stockTotal,
        estado: 'Reservado' as const,
      },
    ],
  };
  assert.equal(getAvailableRentalStock(exhaustedState, rec.id, '2026-12-01', '10:00'), 0);

  // Rivals, goals & achievements deduplication sanity checks
  const { rivales, parejasDobles } = computeRivalsAndDoubles(state.partidos, state.usuarios, 'u_carlos');
  assert.ok(rivales.length >= 1 || parejasDobles.length >= 1);

  const goal = state.objetivos.find((o) => o.usuarioId === 'u_carlos')!;
  const progress = computeGoalProgress(goal, state.partidos, state.eventosPersonales, state.clases, 'u_carlos');
  assert.ok(progress.porcentaje >= 0 && progress.porcentaje <= 100);

  const newAchievements = evaluateUserAchievements(
    state.logros,
    state.usuarios[0],
    state.partidos,
    state.objetivos,
    state.equipamiento,
    state.clases
  );
  const existingCodes = new Set(state.logros.filter((l) => l.usuarioId === 'u_carlos').map((l) => l.codigo));
  assert.equal(newAchievements.some((l) => existingCodes.has(l.codigo)), false);
});
