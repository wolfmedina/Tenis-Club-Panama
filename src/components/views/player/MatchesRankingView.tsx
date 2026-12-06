import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Crown,
  GitBranch,
  GraduationCap,
  Info,
  Plus,
  ShieldCheck,
  Swords,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { DEMO_DATES } from '../../../data/seedData';
import type { RankingCategory } from '../../../types/tennis';
import { getLeaderboard } from '../../../utils/tennisLogic';
import { HeaderBar } from '../../HeaderBar';
import { VideoAccessButton } from '../../VideoAccessButton';
import { PlayerAvatar } from '../../VisualAssets';
import { MatchShareButton, ScoreboardPanel } from './ScoreboardModal';

type MatchesMode = 'ranking' | 'partidos' | 'retos' | 'torneos' | 'ligas' | 'marcador';

interface MatchesRankingViewProps {
  initialMode?: MatchesMode;
  modeNonce?: number;
  onBack?: () => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
}

export const MatchesRankingView: React.FC<MatchesRankingViewProps> = ({
  initialMode = 'ranking',
  modeNonce,
  onBack,
  onOpenMenu,
  onOpenNotifications,
  onOpenChat,
}) => {
  const {
    state,
    currentUser,
    isModuleEnabled,
    reportMatchResult,
    confirmMatchResult,
    disputeMatchResult,
    sendChallenge,
    respondChallenge,
    completeChallengeMatch,
    registerInTournament,
    reportTournamentResult,
    recordLeagueMatchResult,
  } = useApp();

  const [mode, setMode] = useState<MatchesMode>(initialMode);
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode, modeNonce]);
  const [category, setCategory] = useState<RankingCategory>(currentUser.categoria || 'Amateur');
  const [sedeFilter, setSedeFilter] = useState<string>('ALL');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showEloInfo, setShowEloInfo] = useState(false);

  // Report match form
  const rivals = state.usuarios.filter(
    (u) => u.rol === 'jugador' && u.id !== currentUser.id
  );
  const [rivalId, setRivalId] = useState(rivals[0]?.id || '');
  const [matchTipo, setMatchTipo] = useState<'Competitivo' | 'Amistoso'>('Competitivo');
  const [matchMod, setMatchMod] = useState<'Individual' | 'Dobles'>('Individual');
  const [marcador, setMarcador] = useState('6-4, 6-3');
  const [ganador, setGanador] = useState<'A' | 'B'>('A');
  const [sedeId, setSedeId] = useState(state.sedes[0].id);

  // Retos form
  const [retoRivalId, setRetoRivalId] = useState(rivals[0]?.id || '');
  const [retoSedeId, setRetoSedeId] = useState(state.sedes[0].id);
  const [retoFecha, setRetoFecha] = useState(DEMO_DATES[1].iso);
  const [retoHora, setRetoHora] = useState('18:00');
  const [retoScore, setRetoScore] = useState('6-4, 6-3');

  // Torneos / Ligas selection
  const [selectedTorneoId, setSelectedTorneoId] = useState(state.torneos[0]?.id || '');
  const [leagueWinnerId, setLeagueWinnerId] = useState(currentUser.id);
  const [leagueLoserId, setLeagueLoserId] = useState(rivals[0]?.id || '');
  const [leagueScore, setLeagueScore] = useState('6-4, 6-2');

  const leaderboard = useMemo(
    () => getLeaderboard(state.usuarios, category, sedeFilter, state.reservas),
    [state.usuarios, category, sedeFilter, state.reservas]
  );

  const myIndex = leaderboard.findIndex((u) => u.id === currentUser.id);
  const myRankPos = myIndex >= 0 ? myIndex + 1 : null;

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    reportMatchResult({
      sedeId,
      modalidad: matchMod,
      tipo: matchTipo,
      categoria: currentUser.categoria,
      rivalId,
      marcadorSets: marcador,
      ganadorEquipo: ganador,
    });
    setShowReportModal(false);
    setMode('partidos');
  };

  return (
    <div className="flex flex-col min-h-full bg-[#F4F6F9]">
      <HeaderBar
        variant="lines"
        onBack={onBack}
        onOpenMenu={onOpenMenu}
        onOpenNotifications={onOpenNotifications}
        onOpenChat={onOpenChat}
      >
        <div className="pb-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
                <Trophy className="w-6 h-6 text-[#ACD638]" />
                <span>
                  {mode === 'ranking'
                    ? 'Ranking'
                    : mode === 'partidos'
                      ? 'Partidos y resultados'
                      : mode === 'retos'
                        ? 'Retos competitivos'
                        : mode === 'torneos'
                          ? 'Torneos del club'
                          : mode === 'ligas'
                            ? 'Ligas, Ladder e Interclubes'
                            : 'Marcador en cancha'}
                </span>
              </h1>
              <button
                type="button"
                onClick={() => setShowEloInfo((v) => !v)}
                className="text-xs text-white/85 flex items-center gap-1 mt-0.5 cursor-pointer"
              >
                <span>Clasificación demo (Elo 1500 · no federativa)</span>
                <Info className="w-3.5 h-3.5 text-[#ACD638]" />
              </button>
            </div>
            {(mode === 'ranking' || mode === 'torneos') && (
              <VideoAccessButton
                locationId={mode === 'torneos' ? 'torneos' : 'ranking'}
                variant="dark-header"
                className="shrink-0 mt-0.5"
              />
            )}
          </div>

          <div className="mt-2.5 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'ranking', label: 'Ranking', enabled: true },
                { id: 'partidos', label: 'Partidos', enabled: true },
                { id: 'retos', label: 'Retos', enabled: isModuleEnabled('retos') },
                { id: 'torneos', label: 'Torneos', enabled: isModuleEnabled('torneos') },
                { id: 'ligas', label: 'Ligas', enabled: isModuleEnabled('ligas') },
                { id: 'marcador', label: 'Marcador', enabled: isModuleEnabled('marcador_personal') },
              ] as const
            )
              .filter((t) => t.enabled)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMode(t.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                    mode === t.id
                      ? 'bg-[#B6E22E] text-[#16223B]'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {t.label}
                </button>
              ))}
          </div>

          {showEloInfo && (
            <div className="mt-2 rounded-2xl bg-white/15 backdrop-blur-sm p-3 text-[11px] text-white">
              Reglas de demostración: categorías Junior, Amateur y Profesional independientes. Elo inicial 1500 (K=32 individual). Solo los partidos competitivos confirmados ajustan puntos una vez; amistosos y disputados no alteran la tabla.
            </div>
          )}

          {mode === 'ranking' && (
            <>
              <div className="mt-3 rounded-full bg-white p-1 grid grid-cols-3 gap-1 shadow-sm">
                {(
                  [
                    { id: 'Junior', icon: GraduationCap },
                    { id: 'Amateur', icon: Users },
                    { id: 'Profesional', icon: Crown },
                  ] as const
                ).map((cat) => {
                  const Icon = cat.icon;
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`rounded-full py-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-[#B6E22E] text-[#16223B]'
                          : 'text-[#273758] hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cat.id}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <select
                  aria-label="Filtrar ranking por club"
                  value={sedeFilter}
                  onChange={(e) => setSedeFilter(e.target.value)}
                  className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#1E2B45]"
                >
                  <option value="ALL">Todos los clubes</option>
                  {state.sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
                <div className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#1E2B45] flex items-center justify-center">
                  Temporada Nov 2026
                </div>
              </div>
            </>
          )}
        </div>
      </HeaderBar>

      <div className="flex-1 p-4 space-y-3.5 pb-8">
        {mode === 'ranking' ? (
          <>
            {/* My Position Highlight Card */}
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="text-center pr-2 border-r border-slate-100">
                  <span className="block text-[9.5px] font-bold text-slate-400">MI POSICIÓN</span>
                  <span className="block text-2xl font-extrabold text-[#1E2B45] tabular-nums">
                    {myRankPos ? `#${myRankPos}` : '—'}
                  </span>
                </div>
                <PlayerAvatar
                  nombre={currentUser.nombre}
                  seed={currentUser.avatarSeed}
                  avatarUrl={currentUser.avatarUrl}
                  size="md"
                  ringLime
                />
                <div>
                  <h2 className="text-sm font-extrabold text-[#1E2B45]">{currentUser.nombre}</h2>
                  <p className="text-[11px] text-slate-500">Categoría: {currentUser.categoria}</p>
                  <p className="text-[11px] font-bold text-[#1E2B45] tabular-nums mt-0.5">
                    {currentUser.elo[category] ?? 1500} pts ·{' '}
                    <span className="text-[#5E8210]">G {currentUser.ganados}</span>{' '}
                    <span className="text-rose-600">P {currentUser.perdidos}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="rounded-xl bg-[#B6E22E] px-3 py-2 text-[11px] font-extrabold text-[#16223B] shrink-0 cursor-pointer"
              >
                + Resultado
              </button>
            </div>

            {category === 'Junior' && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 text-[11px] text-blue-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Clasificación juvenil independiente con perfiles limitados y gestión de tutor.
              </div>
            )}
            {category === 'Profesional' && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex items-center gap-2">
                <Award className="w-4 h-4 shrink-0" />
                Acceso sujeto a verificación administrativa de la plataforma.
              </div>
            )}

            {/* Leaderboard Table */}
            <div className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#1E2B45]">
                  Ranking {category}
                </h3>
                <span className="text-[10.5px] text-slate-400">Elo simplificado</span>
              </div>

              <div className="grid grid-cols-12 px-3 py-2 bg-[#F4F6F9] text-[10.5px] font-bold text-slate-500">
                <span className="col-span-1">#</span>
                <span className="col-span-5">Jugador</span>
                <span className="col-span-2 text-center">G / P</span>
                <span className="col-span-2 text-center">Efec.</span>
                <span className="col-span-2 text-right">Puntos</span>
              </div>

              <div className="divide-y divide-slate-100">
                {leaderboard.map((u, idx) => {
                  const isMe = u.id === currentUser.id;
                  const total = u.ganados + u.perdidos;
                  const eff = total > 0 ? Math.round((u.ganados / total) * 100) : 0;
                  const pts = u.elo[category] ?? 1500;
                  return (
                    <div
                      key={u.id}
                      className={`grid grid-cols-12 items-center px-3 py-2.5 text-xs ${
                        isMe ? 'bg-[#F4FCE1]' : 'bg-white'
                      }`}
                    >
                      <span className="col-span-1 font-extrabold text-[#1E2B45] tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="col-span-5 flex items-center gap-2 min-w-0">
                        <PlayerAvatar nombre={u.nombre} seed={u.avatarSeed} avatarUrl={u.avatarUrl} size="xs" />
                        <div className="min-w-0">
                          <span className="block font-bold text-[#1E2B45] truncate">
                            {u.esMenor ? `${u.nombre.split(' ')[0]} (Jr)` : u.nombre}
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            {u.verificadoPro ? 'Verificado Pro' : `Nivel: ${u.nivel}`}
                          </span>
                        </div>
                      </div>
                      <span className="col-span-2 text-center font-semibold text-slate-600 tabular-nums">
                        {u.ganados}/{u.perdidos}
                      </span>
                      <span className="col-span-2 text-center font-semibold text-slate-600 tabular-nums">
                        {eff}%
                      </span>
                      <div className="col-span-2 text-right">
                        <span
                          className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                            isMe ? 'bg-[#B6E22E] text-[#16223B]' : 'bg-[#F4F6F9] text-[#273758]'
                          }`}
                        >
                          {pts}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : mode === 'partidos' ? (
          /* Partidos y Resultados */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#1E2B45]">Resultados registrados</h2>
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="rounded-xl bg-[#B6E22E] px-3 py-2 text-xs font-extrabold text-[#16223B] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar marcador
              </button>
            </div>

            {state.partidos.map((p) => {
              const userA = state.usuarios.find((u) => u.id === p.equipoAIds[0]);
              const userB = state.usuarios.find((u) => u.id === p.equipoBIds[0]);
              const pA = userA?.nombre || 'Equipo A';
              const pB = userB?.nombre || 'Equipo B';
              const sede = state.sedes.find((s) => s.id === p.sedeId);

              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-500">
                      {p.tipo} · {p.modalidad} · {p.categoria}
                    </span>
                    <span
                      className={`font-extrabold ${
                        p.estado === 'Confirmado'
                          ? 'text-[#4E7006]'
                          : p.estado === 'Disputado'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {p.estado}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap text-xs font-extrabold text-[#1E2B45]">
                      <PlayerAvatar
                        nombre={pA}
                        seed={userA?.avatarSeed}
                        avatarUrl={userA?.avatarUrl}
                        size="xs"
                      />
                      <span className="truncate">{pA}</span>
                      <span className="text-slate-400 font-semibold">vs</span>
                      <PlayerAvatar
                        nombre={pB}
                        seed={userB?.avatarSeed}
                        avatarUrl={userB?.avatarUrl}
                        size="xs"
                      />
                      <span className="truncate">{pB}</span>
                    </div>
                    <span className="shrink-0 rounded-xl bg-[#F4F6F9] px-2.5 py-1 text-xs font-mono font-extrabold text-[#273758]">
                      {p.marcadorSets}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-500">
                      {sede?.nombre} · {p.fecha} · Ganador: Equipo {p.ganadorEquipo}
                      {p.eloProcesado && p.deltaEloA !== undefined && (
                        <span className="text-[#4E7006] font-bold">
                          {' '}
                          (Elo +{Math.abs(p.deltaEloA)} aplicado)
                        </span>
                      )}
                    </p>
                    {p.estado === 'Confirmado' && (
                      <MatchShareButton
                        match={p}
                        usuarios={state.usuarios}
                        sedeNombre={sede?.nombre || 'Tenis Club Panamá'}
                        esMenor={currentUser.esMenor}
                      />
                    )}
                  </div>

                  {p.motivoDisputa && (
                    <p className="rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {p.motivoDisputa}
                    </p>
                  )}

                  {p.estado === 'Pendiente' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => confirmMatchResult(p.id)}
                        className="flex-1 rounded-xl bg-[#B6E22E] py-2 text-xs font-extrabold text-[#16223B] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirmar resultado
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          disputeMatchResult(p.id, 'Contraparte solicita revisión de marcador.')
                        }
                        className="flex-1 rounded-xl border border-rose-200 py-2 text-xs font-bold text-rose-700 cursor-pointer"
                      >
                        Disputar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : mode === 'retos' ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 space-y-2.5">
              <h2 className="text-sm font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-[#5E8210]" />
                Lanzar nuevo reto competitivo
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={retoRivalId}
                  onChange={(e) => setRetoRivalId(e.target.value)}
                  className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold"
                >
                  {rivals
                    .filter((r) => !currentUser.esMenor || r.esMenor)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nombre} ({r.elo[r.categoria]} Elo)
                      </option>
                    ))}
                </select>
                <select
                  value={retoSedeId}
                  onChange={(e) => setRetoSedeId(e.target.value)}
                  className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold"
                >
                  {state.sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={retoFecha}
                  onChange={(e) => setRetoFecha(e.target.value)}
                  className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                >
                  {DEMO_DATES.map((d) => (
                    <option key={d.iso} value={d.iso}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={retoHora}
                  onChange={(e) => setRetoHora(e.target.value)}
                  className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  sendChallenge({
                    retadoId: retoRivalId,
                    sedeId: retoSedeId,
                    modalidad: 'Individual',
                    tipo: 'Competitivo',
                    reglas: 'Mejor de 3 sets con tie-break',
                    fechaPropuesta: retoFecha,
                    horaPropuesta: retoHora,
                  })
                }
                className="w-full rounded-xl bg-[#B6E22E] py-2 text-xs font-extrabold text-[#16223B] cursor-pointer"
              >
                Enviar reto
              </button>
            </div>

            {state.retos.map((reto) => {
              const retador = state.usuarios.find((u) => u.id === reto.retadorId);
              const retado = state.usuarios.find((u) => u.id === reto.retadoId);
              const sede = state.sedes.find((s) => s.id === reto.sedeId);
              const amChallenged = reto.retadoId === currentUser.id;
              return (
                <div key={reto.id} className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between font-extrabold text-[#1E2B45]">
                    <span>
                      {retador?.nombre} vs {retado?.nombre}
                    </span>
                    <span className="text-[#5E8210]">{reto.estado}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {sede?.nombre} · {reto.fechaPropuesta} {reto.horaPropuesta} · {reto.reglas}
                  </p>
                  {reto.estado === 'Enviado' && amChallenged && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => respondChallenge(reto.id, true)}
                        className="flex-1 rounded-xl bg-[#B6E22E] py-1.5 font-extrabold text-[#16223B] cursor-pointer"
                      >
                        Aceptar reto
                      </button>
                      <button
                        type="button"
                        onClick={() => respondChallenge(reto.id, false)}
                        className="flex-1 rounded-xl border border-rose-200 py-1.5 font-bold text-rose-700 cursor-pointer"
                      >
                        Rechazar
                      </button>
                    </div>
                  )}
                  {reto.estado === 'Aceptado' && (
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={retoScore}
                        onChange={(e) => setRetoScore(e.target.value)}
                        className="flex-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => completeChallengeMatch(reto.id, retoScore, 'A')}
                        className="rounded-xl bg-[#273758] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Cerrar partido
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : mode === 'torneos' ? (
          <div className="space-y-3">
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {state.torneos.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTorneoId(t.id)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                    selectedTorneoId === t.id
                      ? 'bg-[#273758] text-white'
                      : 'bg-white text-[#1E2B45]'
                  }`}
                >
                  {t.nombre}
                </button>
              ))}
            </div>
            {(() => {
              const torneo =
                state.torneos.find((t) => t.id === selectedTorneoId) || state.torneos[0];
              if (!torneo) return null;
              const sede = state.sedes.find((s) => s.id === torneo.sedeId);
              const enrolled = torneo.inscritosIds.includes(currentUser.id);
              const waiting = torneo.listaEsperaIds.includes(currentUser.id);
              const rounds = Array.from(new Set(torneo.partidos.map((p) => p.ronda)));
              return (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10.5px] font-extrabold text-[#5E8210] uppercase">
                          {torneo.formato} · {torneo.categoria}
                        </span>
                        <h2 className="text-base font-extrabold text-[#1E2B45]">{torneo.nombre}</h2>
                        <p className="text-xs text-slate-500">
                          {sede?.nombre} · Inicio {torneo.fechaInicio} · Inscripción demo B/.{' '}
                          {torneo.tarifaDemo.toFixed(2)}
                        </p>
                      </div>
                      <span className="rounded-lg bg-[#F4F6F9] px-2.5 py-1 text-[10.5px] font-bold text-[#273758]">
                        {torneo.estado}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{torneo.reglas}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-[#1E2B45] tabular-nums">
                        Inscritos: {torneo.inscritosIds.length}/{torneo.cupoMax} · Espera:{' '}
                        {torneo.listaEsperaIds.length}
                      </span>
                      <button
                        type="button"
                        disabled={enrolled || waiting}
                        onClick={() => registerInTournament(torneo.id)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                          enrolled
                            ? 'bg-[#273758] text-white'
                            : waiting
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-[#B6E22E] text-[#16223B]'
                        }`}
                      >
                        {enrolled ? 'Inscrito' : waiting ? 'En espera' : 'Inscribirme'}
                      </button>
                    </div>
                  </div>

                  {rounds.map((ronda) => (
                    <div key={ronda} className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 space-y-2">
                      <h3 className="text-xs font-extrabold text-[#273758] flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5 text-[#5E8210]" />
                        {ronda}
                      </h3>
                      {torneo.partidos
                        .filter((p) => p.ronda === ronda)
                        .map((m) => {
                          const jA = state.usuarios.find((u) => u.id === m.jugadorAId);
                          const jB = state.usuarios.find((u) => u.id === m.jugadorBId);
                          return (
                            <div
                              key={m.id}
                              className="rounded-xl bg-[#F4F6F9] p-2.5 text-xs space-y-1.5"
                            >
                              <div className="flex items-center justify-between font-bold text-[#1E2B45]">
                                <span>
                                  {jA?.nombre || 'Por definir'} vs {jB?.nombre || 'Por definir'}
                                </span>
                                <span className="font-mono text-[#273758]">
                                  {m.marcadorSets || m.estado}
                                </span>
                              </div>
                              {m.estado === 'Programado' && m.jugadorAId && m.jugadorBId && (
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reportTournamentResult(torneo.id, m.id, m.jugadorAId!, '6-4, 6-3')
                                    }
                                    className="flex-1 rounded-lg bg-[#B6E22E] py-1 text-[10.5px] font-extrabold text-[#16223B] cursor-pointer"
                                  >
                                    Gana {jA?.nombre.split(' ')[0]}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      reportTournamentResult(torneo.id, m.id, m.jugadorBId!, '6-4, 6-3')
                                    }
                                    className="flex-1 rounded-lg bg-[#273758] py-1 text-[10.5px] font-bold text-white cursor-pointer"
                                  >
                                    Gana {jB?.nombre.split(' ')[0]}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        ) : mode === 'ligas' ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3 text-[11px] text-blue-900">
              Las tablas de Liga, Ladder e Interclubes usan su propia puntuación y no duplican ni alteran el ranking Elo del club.
            </div>
            {state.ligas.map((liga) => (
              <div key={liga.id} className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-[#5E8210]">
                      {liga.tipo} · {liga.temporada}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#1E2B45]">{liga.nombre}</h3>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {liga.posiciones.map((pos, idx) => {
                    const usr = state.usuarios.find((u) => u.id === pos.usuarioId);
                    return (
                      <div key={pos.usuarioId} className="py-1.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-[#273758] w-4">#{idx + 1}</span>
                          <PlayerAvatar
                            nombre={usr?.nombre || 'Jugador'}
                            seed={usr?.avatarSeed}
                            avatarUrl={usr?.avatarUrl}
                            size="xs"
                          />
                          <span className="font-bold text-[#1E2B45]">{usr?.nombre}</span>
                        </div>
                        <span className="font-extrabold tabular-nums text-[#273758]">
                          {pos.puntos} pts ({pos.ganados}G-{pos.perdidos}P)
                        </span>
                      </div>
                    );
                  })}
                </div>
                {liga.posiciones.length >= 2 && (
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5">
                    <select
                      value={leagueWinnerId}
                      onChange={(e) => setLeagueWinnerId(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 px-2 py-1.5 text-[11px]"
                    >
                      {liga.posiciones.map((p) => {
                        const u = state.usuarios.find((x) => x.id === p.usuarioId);
                        return (
                          <option key={p.usuarioId} value={p.usuarioId}>
                            Gana: {u?.nombre.split(' ')[0]}
                          </option>
                        );
                      })}
                    </select>
                    <select
                      value={leagueLoserId}
                      onChange={(e) => setLeagueLoserId(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 px-2 py-1.5 text-[11px]"
                    >
                      {liga.posiciones.map((p) => {
                        const u = state.usuarios.find((x) => x.id === p.usuarioId);
                        return (
                          <option key={p.usuarioId} value={p.usuarioId}>
                            Pierde: {u?.nombre.split(' ')[0]}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        recordLeagueMatchResult(liga.id, leagueWinnerId, leagueLoserId, leagueScore)
                      }
                      className="rounded-xl bg-[#B6E22E] px-2.5 py-1.5 text-[11px] font-extrabold text-[#16223B] cursor-pointer"
                    >
                      Registrar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 flex items-center gap-2 text-xs text-[#273758] font-bold">
              <Timer className="w-4 h-4 text-[#5E8210]" />
              Marcador oficial en cancha · Guarda directo en historial al terminar
            </div>
            <ScoreboardPanel />
          </div>
        )}
      </div>

      {/* Report Match Result Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-[390px] rounded-3xl bg-white p-5 space-y-3"
          >
            <h3 className="text-base font-extrabold text-[#1E2B45]">Registrar marcador de partido</h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">Tipo</label>
                <select
                  value={matchTipo}
                  onChange={(e) => setMatchTipo(e.target.value as 'Competitivo' | 'Amistoso')}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="Competitivo">Competitivo (Elo)</option>
                  <option value="Amistoso">Amistoso (sin puntos)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">Modalidad</label>
                <select
                  value={matchMod}
                  onChange={(e) => setMatchMod(e.target.value as 'Individual' | 'Dobles')}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="Individual">Individual</option>
                  <option value="Dobles">Dobles</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1E2B45] mb-1">Rival</label>
              <select
                value={rivalId}
                onChange={(e) => setRivalId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {rivals.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre} ({r.categoria})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1E2B45] mb-1">Sede</label>
              <select
                value={sedeId}
                onChange={(e) => setSedeId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {state.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">Marcador por sets</label>
                <input
                  type="text"
                  value={marcador}
                  onChange={(e) => setMarcador(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">Ganador</label>
                <select
                  value={ganador}
                  onChange={(e) => setGanador(e.target.value as 'A' | 'B')}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="A">Yo ({currentUser.nombre.split(' ')[0]})</option>
                  <option value="B">Rival</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#B6E22E] py-2.5 text-xs font-extrabold text-[#16223B]"
              >
                Guardar marcador
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
