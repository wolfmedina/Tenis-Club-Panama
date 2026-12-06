import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import type { MarcadorPartido, PartidoResultado } from '../../../types/tennis';
import { formatCurrentGamePoints, formatMarcadorSetsString } from '../../../utils/plusLogic';
import { VideoAccessButton } from '../../VideoAccessButton';
import { BrandLogo } from '../../VisualAssets';

interface ScoreboardViewProps {
  onBack?: () => void;
}

export const ScoreboardPanel: React.FC<ScoreboardViewProps> = ({ onBack }) => {
  const {
    state,
    currentUser,
    activeSede,
    isModuleEnabled,
    startScoreboard,
    scorePoint,
    undoScorePoint,
    togglePauseScoreboard,
    toggleLiveShareScoreboard,
    saveScoreboardAsMatch,
    showToast,
  } = useApp();

  const marcadorEnabled = isModuleEnabled('marcador_personal');
  const liveEnabled = isModuleEnabled('marcador_vivo');

  const [selectedId, setSelectedId] = useState<string>(state.marcadores[0]?.id || '');
  const [showNewForm, setShowNewForm] = useState(state.marcadores.length === 0);
  const [modalidad, setModalidad] = useState<'Individual' | 'Dobles'>('Individual');
  const [rivalId, setRivalId] = useState<string>('u_diego');
  const [rivalCustom, setRivalCustom] = useState('');
  const [mejorDeSets, setMejorDeSets] = useState<1 | 3>(3);
  const [conTieBreak, setConTieBreak] = useState(true);
  const [superTB, setSuperTB] = useState(false);
  const [saveType, setSaveType] = useState<'Amistoso' | 'Competitivo'>('Amistoso');
  const [shareCardMatch, setShareCardMatch] = useState<MarcadorPartido | null>(null);

  const activeMarcador = useMemo(
    () => state.marcadores.find((m) => m.id === selectedId) || state.marcadores[0],
    [state.marcadores, selectedId]
  );

  const rivals = state.usuarios.filter(
    (u) => u.rol === 'jugador' && u.id !== currentUser.id && Boolean(u.esMenor) === Boolean(currentUser.esMenor)
  );

  if (!marcadorEnabled) {
    return (
      <div className="rounded-3xl bg-white p-5 border border-slate-100 text-center space-y-2">
        <p className="text-sm font-extrabold text-[#1E2B45]">Marcador deshabilitado</p>
        <p className="text-xs text-slate-500">
          El módulo de Marcador Personal no está activo para la organización actual.
        </p>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl bg-[#273758] px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Volver
          </button>
        )}
      </div>
    );
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const rivalUser = rivals.find((u) => u.id === rivalId);
    const equipoBNombre = rivalCustom.trim() || rivalUser?.nombre || 'Rival';
    const res = startScoreboard({
      sedeId: activeSede.id,
      modalidad,
      equipoANombre: currentUser.nombre,
      equipoBNombre,
      equipoAId: currentUser.id,
      equipoBId: rivalCustom.trim() ? undefined : rivalUser?.id,
      mejorDeSets,
      conTieBreak,
      superTieBreakUltimoSet: superTB,
    });
    if (res.ok && res.marcador) {
      setSelectedId(res.marcador.id);
      setShowNewForm(false);
      setRivalCustom('');
    }
  };

  const pts = activeMarcador
    ? formatCurrentGamePoints(activeMarcador)
    : { a: '0', b: '0' };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-[#1E2B45]">Marcador de Partido en Cancha</h2>
          <p className="text-[11px] text-slate-500">
            Conteo reglamentario punto a punto, tie-break y tarjeta compartible.
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <VideoAccessButton locationId="marcador" variant="light-card" />
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="rounded-xl bg-[#B6E22E] px-3 py-2 text-xs font-extrabold text-[#16223B] cursor-pointer shrink-0"
          >
            {showNewForm ? 'Ver activo' : '+ Nuevo'}
          </button>
        </div>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-3"
        >
          <h3 className="text-xs font-extrabold text-[#1E2B45]">Configurar nuevo marcador</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Modalidad</label>
              <select
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value as 'Individual' | 'Dobles')}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
              >
                <option value="Individual">Individual</option>
                <option value="Dobles">Dobles</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Formato</label>
              <select
                value={mejorDeSets}
                onChange={(e) => setMejorDeSets(Number(e.target.value) as 1 | 3)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
              >
                <option value={3}>Mejor de 3 sets</option>
                <option value={1}>1 set rápido</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Rival del club</label>
            <select
              value={rivalId}
              onChange={(e) => setRivalId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            >
              {rivals.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre} ({u.nivel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              O nombre de rival externo (opcional)
            </label>
            <input
              type="text"
              value={rivalCustom}
              onChange={(e) => setRivalCustom(e.target.value)}
              placeholder="Ej. Invitado Externo"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#1E2B45]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={conTieBreak}
                onChange={(e) => setConTieBreak(e.target.checked)}
              />
              Tie-break 6-6 (7 pts)
            </label>
            {mejorDeSets === 3 && (
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={superTB}
                  onChange={(e) => setSuperTB(e.target.checked)}
                />
                Super tie-break 3er set (10 pts)
              </label>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#273758] py-2.5 text-xs font-extrabold text-white cursor-pointer"
          >
            Iniciar marcador
          </button>
        </form>
      )}

      {state.marcadores.length > 1 && !showNewForm && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {state.marcadores.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold border cursor-pointer ${
                activeMarcador?.id === m.id
                  ? 'bg-[#273758] text-white border-[#273758]'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {m.equipoANombre.split(' ')[0]} vs {m.equipoBNombre.split(' ')[0]} · {m.estado}
            </button>
          ))}
        </div>
      )}

      {activeMarcador && !showNewForm && (
        <div className="rounded-3xl bg-[#16223B] text-white p-4 shadow-lg space-y-3.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[#ACD638]">
              {activeMarcador.modalidad} ·{' '}
              {activeMarcador.tieBreakActivo ? 'TIE-BREAK ACTIVO' : activeMarcador.estado.toUpperCase()}
            </span>
            {liveEnabled && (
              <button
                type="button"
                onClick={() => toggleLiveShareScoreboard(activeMarcador.id)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                  activeMarcador.enVivoPublico
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white/10 text-white/80'
                }`}
              >
                <Radio className="w-3 h-3" />
                {activeMarcador.enVivoPublico ? `En vivo · ${activeMarcador.enlaceDemoToken}` : 'Transmitir Demo'}
              </button>
            )}
          </div>

          {currentUser.esMenor && (
            <p className="text-[10px] bg-white/10 rounded-xl px-2.5 py-1.5 text-amber-200 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              Modo Junior protegido: enlace público en vivo deshabilitado.
            </p>
          )}

          {/* Score table */}
          <div className="rounded-2xl bg-white/8 p-3 space-y-2.5">
            <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-extrabold text-sm block truncate">
                  {activeMarcador.equipoANombre}
                </span>
                {activeMarcador.ganadorEquipo === 'A' && (
                  <span className="text-[10px] font-bold text-[#B6E22E]">GANADOR</span>
                )}
              </div>
              <div className="flex gap-1.5 font-mono text-xs text-white/75">
                {activeMarcador.setsA.map((s, idx) => (
                  <span key={idx} className="w-6 text-center rounded bg-white/10 py-1 font-bold text-white">
                    {s}
                  </span>
                ))}
              </div>
              <div className="w-9 text-center">
                <span className="block text-[9px] text-white/50">JUE</span>
                <span className="text-lg font-extrabold tabular-nums">{activeMarcador.juegosA}</span>
              </div>
              <div className="w-12 rounded-xl bg-[#B6E22E] text-[#16223B] py-1.5 text-center font-extrabold text-lg tabular-nums">
                {pts.a}
              </div>
            </div>

            <div className="border-t border-white/10 pt-2.5 grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 text-xs">
              <div className="min-w-0">
                <span className="font-extrabold text-sm block truncate">
                  {activeMarcador.equipoBNombre}
                </span>
                {activeMarcador.ganadorEquipo === 'B' && (
                  <span className="text-[10px] font-bold text-[#B6E22E]">GANADOR</span>
                )}
              </div>
              <div className="flex gap-1.5 font-mono text-xs text-white/75">
                {activeMarcador.setsB.map((s, idx) => (
                  <span key={idx} className="w-6 text-center rounded bg-white/10 py-1 font-bold text-white">
                    {s}
                  </span>
                ))}
              </div>
              <div className="w-9 text-center">
                <span className="block text-[9px] text-white/50">JUE</span>
                <span className="text-lg font-extrabold tabular-nums">{activeMarcador.juegosB}</span>
              </div>
              <div className="w-12 rounded-xl bg-white text-[#16223B] py-1.5 text-center font-extrabold text-lg tabular-nums">
                {pts.b}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={activeMarcador.estado !== 'En curso'}
              onClick={() => scorePoint(activeMarcador.id, 'A')}
              className="rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] disabled:opacity-40 py-3 px-2 text-xs font-extrabold text-[#16223B] cursor-pointer"
            >
              + Punto {activeMarcador.equipoANombre.split(' ')[0]}
            </button>
            <button
              type="button"
              disabled={activeMarcador.estado !== 'En curso'}
              onClick={() => scorePoint(activeMarcador.id, 'B')}
              className="rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-40 py-3 px-2 text-xs font-extrabold text-[#16223B] cursor-pointer"
            >
              + Punto {activeMarcador.equipoBNombre.split(' ')[0]}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => undoScorePoint(activeMarcador.id)}
              disabled={activeMarcador.historialPuntos.length === 0}
              className="flex-1 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 py-2 px-2.5 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Deshacer
            </button>
            <button
              type="button"
              onClick={() => togglePauseScoreboard(activeMarcador.id)}
              disabled={activeMarcador.estado === 'Finalizado'}
              className="flex-1 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 py-2 px-2.5 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              {activeMarcador.estado === 'Pausado' ? (
                <>
                  <Play className="w-3.5 h-3.5" /> Reanudar
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pausar
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShareCardMatch(activeMarcador)}
              className="flex-1 rounded-xl bg-white/10 hover:bg-white/15 py-2 px-2.5 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Tarjeta
            </button>
          </div>

          {/* Save as Match Result */}
          {!activeMarcador.guardadoComoResultado ? (
            <div className="rounded-2xl bg-white/10 p-3 flex items-center justify-between gap-2">
              <select
                value={saveType}
                onChange={(e) => setSaveType(e.target.value as 'Amistoso' | 'Competitivo')}
                disabled={!activeMarcador.equipoBId}
                className="rounded-xl bg-[#273758] border border-white/20 px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                <option value="Amistoso">Amistoso</option>
                {activeMarcador.equipoBId && <option value="Competitivo">Competitivo (Elo)</option>}
              </select>
              <button
                type="button"
                onClick={() => {
                  const res = saveScoreboardAsMatch(activeMarcador.id, saveType);
                  if (!res.ok && res.error) showToast(res.error, 'error');
                }}
                className="rounded-xl bg-[#ACD638] px-3 py-1.5 text-[11px] font-extrabold text-[#16223B] cursor-pointer"
              >
                Guardar en historial
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#B6E22E] font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Marcador guardado en tu historial de partidos.
            </p>
          )}

          {/* Point-by-point feed */}
          {activeMarcador.historialPuntos.length > 0 && (
            <div className="rounded-2xl bg-black/25 p-3 space-y-1.5 max-h-36 overflow-y-auto">
              <p className="text-[10px] font-bold uppercase text-white/50">Secuencia reciente</p>
              {[...activeMarcador.historialPuntos].reverse().slice(0, 8).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between text-[11px] text-white/85">
                  <span className="truncate">{ev.resumen}</span>
                  <span className="font-mono text-[10px] text-[#ACD638] shrink-0 ml-2">
                    {ev.marcadorTexto}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {shareCardMatch && (
        <ShareResultCardModal
          titulo={`${shareCardMatch.equipoANombre} vs ${shareCardMatch.equipoBNombre}`}
          marcador={formatMarcadorSetsString(shareCardMatch)}
          subtitulo={`${shareCardMatch.modalidad} · ${activeSede.nombre}`}
          fecha="2026-11-26"
          esMenor={Boolean(currentUser.esMenor)}
          onClose={() => setShareCardMatch(null)}
        />
      )}
    </div>
  );
};

interface ShareResultCardModalProps {
  titulo: string;
  marcador: string;
  subtitulo: string;
  fecha: string;
  esMenor?: boolean;
  onClose: () => void;
}

export const ShareResultCardModal: React.FC<ShareResultCardModalProps> = ({
  titulo,
  marcador,
  subtitulo,
  fecha,
  esMenor = false,
  onClose,
}) => {
  const { showToast } = useApp();

  const summaryText = esMenor
    ? `Tenis Club Panamá (Categoría Junior) · Marcador ${marcador} · ${fecha}`
    : `Tenis Club Panamá 🎾\n${titulo}\nMarcador: ${marcador}\n${subtitulo} · ${fecha}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      showToast('Resumen copiado al portapapeles');
    } catch {
      showToast('Resumen listo para compartir', 'info');
    }
  };

  const handleDownloadSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340" viewBox="0 0 600 340">
      <rect width="600" height="340" rx="24" fill="#16223B"/>
      <rect x="24" y="24" width="552" height="292" rx="18" fill="#273758" stroke="#B6E22E" stroke-width="2"/>
      <text x="48" y="68" fill="#B6E22E" font-family="sans-serif" font-size="18" font-weight="bold">TENIS CLUB PANAMÁ · RESULTADO</text>
      <text x="48" y="130" fill="#FFFFFF" font-family="sans-serif" font-size="24" font-weight="bold">${titulo.replace(/&/g, '&amp;')}</text>
      <text x="48" y="195" fill="#B6E22E" font-family="monospace" font-size="42" font-weight="bold">${marcador}</text>
      <text x="48" y="260" fill="#CBD5E1" font-family="sans-serif" font-size="16">${subtitulo.replace(/&/g, '&amp;')}</text>
      <text x="48" y="288" fill="#94A3B8" font-family="sans-serif" font-size="14">${fecha} · Documento informativo demo</text>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resultado-tcp-${fecha}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Tarjeta deportiva descargada');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-[400px] rounded-3xl bg-white p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#1E2B45]">Tarjeta de Resultado</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tarjeta"
            className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Sports Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#16223B] to-[#273758] text-white p-4 border-2 border-[#B6E22E]/60 space-y-3">
          <div className="flex items-center justify-between">
            <BrandLogo size="sm" className="h-7 w-auto" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B6E22E]">
              {fecha}
            </span>
          </div>
          <div>
            <p className="text-sm font-extrabold">{esMenor ? 'Encuentro Categoría Junior' : titulo}</p>
            <p className="text-[11px] text-white/75">{subtitulo}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-3 py-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-white/80 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#B6E22E]" />
              Marcador
            </span>
            <span className="font-mono text-lg font-extrabold text-[#B6E22E]">{marcador}</span>
          </div>
          {esMenor && (
            <p className="text-[10px] text-amber-200">
              Privacidad Junior activa: se omite nombre completo y ubicación detallada.
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-xl bg-[#F4F6F9] py-2.5 px-2 text-[11px] font-bold text-[#1E2B45] flex flex-col items-center gap-1 cursor-pointer"
          >
            <Copy className="w-4 h-4 text-[#273758]" />
            Copiar texto
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="rounded-xl bg-[#F4F6F9] py-2.5 px-2 text-[11px] font-bold text-[#1E2B45] flex flex-col items-center gap-1 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#273758]" />
            Descargar
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(summaryText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-[#B6E22E] py-2.5 px-2 text-[11px] font-extrabold text-[#16223B] flex flex-col items-center gap-1 text-center"
          >
            <Share2 className="w-4 h-4" />
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};

export const MatchShareButton: React.FC<{ match: PartidoResultado; usuarios: { id: string; nombre: string }[]; sedeNombre: string; esMenor?: boolean }> = ({
  match,
  usuarios,
  sedeNombre,
  esMenor,
}) => {
  const [open, setOpen] = useState(false);
  const teamA = match.equipoAIds
    .map((id) => usuarios.find((u) => u.id === id)?.nombre || 'Jugador')
    .concat(match.equipoANombresExternos || [])
    .join(' / ');
  const teamB = match.equipoBIds
    .map((id) => usuarios.find((u) => u.id === id)?.nombre || 'Rival')
    .concat(match.equipoBNombresExternos || [])
    .join(' / ');

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2F6] px-2.5 py-1 text-[10.5px] font-bold text-[#273758] cursor-pointer"
      >
        <Share2 className="w-3 h-3" />
        Tarjeta
      </button>
      {open && (
        <ShareResultCardModal
          titulo={`${teamA} vs ${teamB}`}
          marcador={match.marcadorSets}
          subtitulo={`${match.modalidad} · ${sedeNombre}`}
          fecha={match.fecha}
          esMenor={esMenor}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
};
