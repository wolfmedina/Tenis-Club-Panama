import React, { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck,
  FileText,
  HelpCircle,
  Hourglass,
  Layers,
  MapPin,
  MessageSquare,
  QrCode,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { DEMO_DATES } from '../../../data/seedData';
import type { DirectPaymentMethod, Modality, Reserva } from '../../../types/tennis';
import { getActiveMembershipForUser } from '../../../utils/plusLogic';
import { calculateBookingTotals, formatHour12, minutesToTime, timeToMinutes } from '../../../utils/tennisLogic';
import { HeaderBar } from '../../HeaderBar';
import { CourtScene, DemoQRCode, PlayerAvatar } from '../../VisualAssets';

interface BookingCheckoutViewProps {
  selection: {
    sedeId: string;
    canchaId: string;
    fecha: string;
    horaInicio: string;
    duracionMin: 60 | 90;
    modalidad: Modality;
  };
  onBack: () => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
  onDoneToBookings: () => void;
  onPublishOpenMatch: (reservaId: string) => void;
}

export const BookingCheckoutView: React.FC<BookingCheckoutViewProps> = ({
  selection,
  onBack,
  onOpenMenu,
  onOpenNotifications,
  onOpenChat,
  onDoneToBookings,
  onPublishOpenMatch,
}) => {
  const { state, currentUser, isModuleEnabled, createReservation, reviewReservationPayment, showToast } = useApp();
  const sede = state.sedes.find((s) => s.id === selection.sedeId)!;
  const cancha = state.canchas.find((c) => c.id === selection.canchaId)!;

  const activeMembership = isModuleEnabled('membresias', sede.id)
    ? getActiveMembershipForUser(state, currentUser.id)
    : null;
  const discountPct = activeMembership?.plan?.descuentoReservaPct || 0;

  // 0% platform commission enforced
  const rawTotals = calculateBookingTotals(
    cancha,
    selection.horaInicio,
    selection.duracionMin,
    0, // zero fee
    false,
    selection.fecha
  );
  const descuentoMembresia = Number(((rawTotals.precioCancha * discountPct) / 100).toFixed(2));
  const totalFinal = Number(Math.max(1, rawTotals.precioCancha - descuentoMembresia).toFixed(2));

  const [selectedMethod, setSelectedMethod] = useState<DirectPaymentMethod>('Transferencia bancaria');
  const [pagoReferencia, setPagoReferencia] = useState('');
  const [comprobanteFile, setComprobanteFile] = useState<string>('');
  const [notaOpcional, setNotaOpcional] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [playersText, setPlayersText] = useState(
    selection.modalidad === 'Dobles'
      ? `${currentUser.nombre}, Ana, Miguel, Sofía`
      : `${currentUser.nombre}, Diego`
  );
  const [editingPlayers, setEditingPlayers] = useState(false);

  // After submitting proof: pending screen state
  const [confirmedReserva, setConfirmedReserva] = useState<Reserva | null>(null);
  const [showAdminReviewModal, setShowAdminReviewModal] = useState(false);
  const [adminRechazoMotivo, setAdminRechazoMotivo] = useState('Comprobante no coincide con el estado de cuenta');

  const endTime = minutesToTime(timeToMinutes(selection.horaInicio) + selection.duracionMin);
  const dateLabel =
    DEMO_DATES.find((d) => d.iso === selection.fecha)?.label || selection.fecha;

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(label);
    showToast(`${label} copiado al portapapeles`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleGenerateExample = () => {
    const randomRef = `BG-TX-${Math.floor(100000 + Math.random() * 900000)}`;
    setPagoReferencia(randomRef);
    setComprobanteFile('comprobante_banco_general_demo.pdf');
    showToast('Datos de ejemplo generados automáticamente');
  };

  const handleSendProof = () => {
    setErrorMsg('');
    if (!pagoReferencia.trim()) {
      setErrorMsg('Ingresa el número de referencia del comprobante bancario o Yappy.');
      return;
    }

    const participants = playersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = createReservation({
      sedeId: sede.id,
      canchaId: cancha.id,
      fecha: selection.fecha,
      horaInicio: selection.horaInicio,
      duracionMin: selection.duracionMin,
      modalidad: selection.modalidad,
      participantes: participants,
      metodoPago: selectedMethod,
      pagoReferencia: pagoReferencia.trim(),
      comprobanteArchivo: comprobanteFile || 'comprobante_transferencia_demo.pdf',
      notas: notaOpcional.trim() || undefined,
    });

    if (!res.ok || !res.reserva) {
      setErrorMsg(res.error || 'No se pudo enviar el comprobante.');
      showToast(res.error || 'Error al enviar comprobante', 'error');
      return;
    }

    setConfirmedReserva(res.reserva);
    showToast('Comprobante enviado. Pendiente de aprobación administrativa.');
  };

  const handleAdminApprove = () => {
    if (!confirmedReserva) return;
    reviewReservationPayment(confirmedReserva.id, 'aprobar');
    setConfirmedReserva((prev) =>
      prev ? { ...prev, pagoEstado: 'Aprobado', estado: 'Confirmada' } : null
    );
    setShowAdminReviewModal(false);
  };

  const handleAdminReject = () => {
    if (!confirmedReserva) return;
    reviewReservationPayment(confirmedReserva.id, 'rechazar', adminRechazoMotivo);
    setConfirmedReserva((prev) =>
      prev
        ? {
            ...prev,
            pagoEstado: 'Rechazado',
            estado: 'Cancelada',
            notas: `Comprobante rechazado: ${adminRechazoMotivo}`,
          }
        : null
    );
    setShowAdminReviewModal(false);
  };

  const whatsappMessage = encodeURIComponent(
    `Hola ${sede.nombre}, adjunto comprobante de pago (${selectedMethod}) con Referencia ${pagoReferencia || 'PENDIENTE'} para la reserva ${confirmedReserva?.codigo || 'TCP-RESERVA'} en ${cancha.nombre} el ${dateLabel} a las ${formatHour12(selection.horaInicio)} por un total de B/. ${totalFinal.toFixed(2)}. Quedo atento a la confirmación.`
  );
  const whatsappUrl = `https://wa.me/50769001120?text=${whatsappMessage}`;

  return (
    <div className="flex flex-col min-h-full bg-[#F4F6F9]">
      <HeaderBar
        variant="lines"
        onBack={confirmedReserva ? undefined : onBack}
        onOpenMenu={onOpenMenu}
        onOpenNotifications={onOpenNotifications}
        onOpenChat={onOpenChat}
      >
        <div className="pb-2">
          <h1 className="text-2xl font-extrabold text-white">
            {confirmedReserva ? 'Estado de la reserva' : 'Pago directo a la instalación'}
          </h1>
          <p className="text-xs text-white/85 flex items-center gap-1.5 mt-0.5">
            <Calendar className="w-3.5 h-3.5 text-[#ACD638]" />
            <span>
              {confirmedReserva
                ? 'Comprobante recibido · En proceso de revisión administrativa'
                : 'Paga directo al receptor y presenta tu comprobante de abono'}
            </span>
          </p>
        </div>
      </HeaderBar>

      <div className="flex-1 p-4 space-y-4 pb-8">
        {/* Progress Step Indicator */}
        <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#273758] text-white flex items-center justify-center text-[10px] font-bold">
              ✓
            </span>
            <span className="text-slate-600 font-semibold">1. Cancha</span>
          </div>
          <div className="w-6 h-0.5 bg-[#273758]" />
          <div className="flex items-center gap-2">
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                confirmedReserva
                  ? 'bg-[#273758] text-white'
                  : 'bg-[#B6E22E] text-[#16223B]'
              }`}
            >
              2
            </span>
            <span
              className={`font-bold ${
                confirmedReserva ? 'text-slate-600' : 'text-[#1E2B45]'
              }`}
            >
              2. Comprobante
            </span>
          </div>
          <div
            className={`w-6 h-0.5 ${
              confirmedReserva ? 'bg-[#273758]' : 'bg-slate-200'
            }`}
          />
          <div className="flex items-center gap-2">
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                confirmedReserva
                  ? 'bg-amber-500 text-white animate-pulse'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              3
            </span>
            <span
              className={`font-semibold ${
                confirmedReserva ? 'text-amber-700 font-bold' : 'text-slate-400'
              }`}
            >
              3. Estado
            </span>
          </div>
        </div>

        {/* SCREEN 2: PENDING CONFIRMATION SCREEN (When proof was submitted) */}
        {confirmedReserva ? (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-100 text-center space-y-4">
              {confirmedReserva.pagoEstado === 'Aprobado' ? (
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto ring-4 ring-emerald-50">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
              ) : confirmedReserva.pagoEstado === 'Rechazado' ? (
                <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto ring-4 ring-rose-50">
                  <XCircle className="w-9 h-9" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto ring-4 ring-amber-50 animate-pulse">
                  <Hourglass className="w-8 h-8" />
                </div>
              )}

              <div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                    confirmedReserva.pagoEstado === 'Aprobado'
                      ? 'bg-emerald-100 text-emerald-800'
                      : confirmedReserva.pagoEstado === 'Rechazado'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {confirmedReserva.pagoEstado === 'Aprobado' ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Reserva confirmada
                    </>
                  ) : confirmedReserva.pagoEstado === 'Rechazado' ? (
                    <>
                      <X className="w-3.5 h-3.5" /> Comprobante rechazado
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5" /> Pendiente de aprobación
                    </>
                  )}
                </span>

                <h2 className="text-xl font-extrabold text-[#1E2B45] mt-2">
                  {confirmedReserva.pagoEstado === 'Aprobado'
                    ? '¡Pago verificado y cancha confirmada!'
                    : confirmedReserva.pagoEstado === 'Rechazado'
                    ? 'Comprobante no validado'
                    : 'Reserva pendiente de validación'}
                </h2>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  {confirmedReserva.pagoEstado === 'Aprobado'
                    ? 'La administración verificó la transferencia en su cuenta bancaria. Presenta tu código QR en recepción.'
                    : confirmedReserva.pagoEstado === 'Rechazado'
                    ? confirmedReserva.notas || 'El comprobante no pudo ser conciliado con la cuenta del club.'
                    : `El administrador de ${sede.nombre} verificará el abono en su cuenta bancaria para confirmar definitivamente tu horario.`}
                </p>
              </div>

              {/* Unique reservation tracking code */}
              <div className="rounded-2xl bg-[#F4F6F9] p-3 flex items-center justify-between border border-slate-200">
                <div className="text-left">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    Código de reserva
                  </span>
                  <p className="font-mono text-base font-extrabold text-[#1E2B45]">
                    {confirmedReserva.codigo}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    Referencia enviada
                  </span>
                  <p className="font-mono text-xs font-bold text-[#273758]">
                    {confirmedReserva.pagoReferencia || pagoReferencia || 'BG-TX-DEMO'}
                  </p>
                </div>
              </div>

              {/* Summary table */}
              <div className="rounded-2xl bg-[#F4F6F9] p-4 text-left text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Instalación deportiva</span>
                  <strong className="text-[#1E2B45]">{sede.nombre}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Cancha</span>
                  <strong className="text-[#1E2B45]">{cancha.nombre}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Fecha y horario</span>
                  <strong className="text-[#1E2B45] tabular-nums">
                    {dateLabel} · {formatHour12(confirmedReserva.horaInicio)} ({selection.duracionMin} min)
                  </strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Método de pago</span>
                  <span className="font-bold text-[#273758]">{confirmedReserva.metodoPago}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Archivo de comprobante</span>
                  <span className="font-mono text-[11px] text-slate-600 truncate max-w-[180px]">
                    {confirmedReserva.comprobanteArchivo || comprobanteFile || 'comprobante_demo.pdf'}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="font-bold text-[#1E2B45]">Importe total</span>
                  <span className="font-extrabold text-base text-[#1E2B45] tabular-nums">
                    B/. {confirmedReserva.totalPagado.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* QR Code when approved */}
              {confirmedReserva.pagoEstado === 'Aprobado' && (
                <div className="pt-2 pb-1 flex flex-col items-center">
                  <div className="p-3 bg-white border-2 border-[#ACD638] rounded-2xl shadow-sm">
                    <DemoQRCode code={confirmedReserva.codigo} />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 mt-1.5">
                    Pase digital válido para ingreso en sede
                  </span>
                </div>
              )}

              {/* 3 Action Buttons required by Essential specifications */}
              <div className="space-y-2.5 pt-2">
                {/* 1) Simular revisión como Administrador */}
                <button
                  type="button"
                  onClick={() => setShowAdminReviewModal(true)}
                  className="w-full rounded-2xl bg-[#F7FCEB] border-2 border-[#ACD638] hover:bg-[#EEF8D5] py-3 text-xs font-extrabold text-[#5E8210] flex items-center justify-center gap-2 cursor-pointer shadow-sm transition"
                >
                  <UserCheck className="w-4 h-4 text-[#5E8210]" />
                  <span>Simular revisión como Administrador (Demo)</span>
                </button>

                {/* 2) Ir a Mis Reservas */}
                <button
                  type="button"
                  onClick={onDoneToBookings}
                  className="w-full rounded-2xl bg-[#273758] hover:bg-[#1f2d48] py-3.5 text-xs font-extrabold text-white cursor-pointer shadow-sm transition"
                >
                  Ir a Mis Reservas
                </button>

                {/* 3) Avisar al club por WhatsApp (Demo) */}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full rounded-2xl bg-[#25D366] hover:bg-[#20ba5a] py-3 text-xs font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer shadow-sm transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Avisar al club por WhatsApp (Demo)</span>
                </a>
              </div>
            </div>

            {/* Modal: Simular revisión como Administrador */}
            {showAdminReviewModal && (
              <div
                role="dialog"
                aria-modal="true"
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
              >
                <div className="bg-white w-full max-w-md rounded-3xl p-5 shadow-2xl border border-slate-100 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-[#273758] text-white flex items-center justify-center font-bold text-xs">
                        AD
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-[#1E2B45]">
                          Panel de Conciliación de Pagos
                        </h3>
                        <p className="text-[10px] text-slate-400">
                          Simulación del Administrador de {sede.nombre}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAdminReviewModal(false)}
                      className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="rounded-2xl bg-[#F4F6F9] p-3.5 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Jugador:</span>
                      <strong className="text-[#1E2B45]">{currentUser.nombre}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Cancha e instalación:</span>
                      <strong className="text-[#1E2B45]">{cancha.nombre} ({sede.nombre})</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Monto reportado:</span>
                      <strong className="text-emerald-700 text-sm font-extrabold">
                        B/. {confirmedReserva.totalPagado.toFixed(2)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Método reportado:</span>
                      <span className="font-bold text-[#1E2B45]">{confirmedReserva.metodoPago}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">No. Referencia:</span>
                      <span className="font-mono font-bold text-[#273758] bg-white px-2 py-0.5 rounded border border-slate-200">
                        {confirmedReserva.pagoReferencia || pagoReferencia}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Comprobante adjunto:</span>
                      <span className="font-mono text-slate-700 text-[11px] flex items-center gap-1">
                        <FileText className="w-3 h-3 text-[#273758]" />
                        {confirmedReserva.comprobanteArchivo || comprobanteFile || 'comprobante_banco_general_demo.pdf'}
                      </span>
                    </div>
                    {confirmedReserva.notas && (
                      <div className="pt-1 border-t border-slate-200 text-slate-600">
                        <span className="font-bold text-slate-500 block">Nota del jugador:</span>
                        <p className="italic">{confirmedReserva.notas}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold text-slate-600">
                      Motivo en caso de rechazo (visible al jugador):
                    </label>
                    <input
                      type="text"
                      value={adminRechazoMotivo}
                      onChange={(e) => setAdminRechazoMotivo(e.target.value)}
                      placeholder="Ej. Comprobante ilegible o abono no recibido"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E2B45]"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={handleAdminReject}
                      className="flex-1 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 py-3 text-xs font-extrabold text-rose-700 cursor-pointer transition"
                    >
                      Rechazar comprobante
                    </button>
                    <button
                      type="button"
                      onClick={handleAdminApprove}
                      className="flex-1 rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] py-3 text-xs font-extrabold text-[#16223B] cursor-pointer shadow-sm transition"
                    >
                      Aprobar pago y confirmar
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* SCREEN 1: SUMMARY + DIRECT PAYMENT INSTRUCTIONS + PROOF FORM */
          <>
            {/* Court Summary Card */}
            <div className="rounded-3xl bg-white shadow-sm overflow-hidden flex border border-slate-100">
              <div className="w-[62%] p-4 space-y-1">
                <span className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Resumen de la reserva
                </span>
                <h2 className="text-base font-extrabold text-[#1E2B45] leading-snug">
                  {cancha.nombre}
                </h2>
                <div className="text-[11.5px] text-slate-600 space-y-1 pt-1">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate font-semibold text-[#1E2B45]">{sede.nombre}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{dateLabel}</span>
                  </p>
                  <p className="flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {formatHour12(selection.horaInicio)} – {formatHour12(endTime)} ({selection.duracionMin} min)
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selection.modalidad}</span>
                  </p>
                </div>
              </div>
              <div
                className="w-[42%] -ml-3 relative"
                style={{ clipPath: 'polygon(16% 0, 100% 0, 100% 100%, 0% 100%)' }}
              >
                <CourtScene
                  sedeId={sede.id}
                  isPublic={sede.tipo === 'Pública'}
                  variant={sede.imagenVariant}
                  clubLabel={sede.nombre}
                  eager
                />
              </div>
            </div>

            {/* Players row */}
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5 shrink-0">
                  <Users className="w-4 h-4 text-[#273758]" />
                  Jugadores convocados
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  {!editingPlayers && (
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      {playersText
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 4)
                        .map((part, idx) => {
                          const norm = part.toLowerCase();
                          const matched = state.usuarios.find(
                            (u) =>
                              u.nombre.toLowerCase() === norm ||
                              u.nombre.toLowerCase().startsWith(`${norm} `)
                          );
                          return (
                            <PlayerAvatar
                              key={`${part}-${idx}`}
                              nombre={matched?.nombre || part}
                              seed={matched?.avatarSeed || part.split(' ')[0]}
                              avatarUrl={matched?.avatarUrl}
                              size="xs"
                            />
                          );
                        })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingPlayers((v) => !v)}
                    className="text-xs font-bold text-[#273758] underline cursor-pointer truncate"
                  >
                    {editingPlayers ? 'Listo' : playersText}
                  </button>
                </div>
              </div>
              {editingPlayers && (
                <input
                  type="text"
                  value={playersText}
                  onChange={(e) => setPlayersText(e.target.value)}
                  aria-label="Nombres de participantes separados por coma"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E2B45] font-semibold"
                />
              )}
            </div>

            {/* 4 Direct Payment Method Cards (Essential Structure) */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-[#1E2B45]">
                Selecciona la forma de pago directo al club:
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                {/* 1. Transferencia bancaria */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('Transferencia bancaria')}
                  className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
                    selectedMethod === 'Transferencia bancaria'
                      ? 'border-[#273758] bg-[#273758] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">
                      Bancario
                    </span>
                    {selectedMethod === 'Transferencia bancaria' && (
                      <Check className="w-3.5 h-3.5 text-[#ACD638]" />
                    )}
                  </div>
                  <strong className="text-xs block font-extrabold">Transferencia</strong>
                  <span className="text-[10px] opacity-75">Banco General (ACH)</span>
                </button>

                {/* 2. Yappy directo al club */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('Yappy directo')}
                  className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
                    selectedMethod === 'Yappy directo'
                      ? 'border-[#0070BA] bg-[#0070BA] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">
                      Móvil
                    </span>
                    {selectedMethod === 'Yappy directo' && (
                      <Check className="w-3.5 h-3.5 text-[#ACD638]" />
                    )}
                  </div>
                  <strong className="text-xs block font-extrabold">Yappy directo</strong>
                  <span className="text-[10px] opacity-75">@tenisclubpanama</span>
                </button>

                {/* 3. Depósito bancario */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('Depósito bancario')}
                  className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
                    selectedMethod === 'Depósito bancario'
                      ? 'border-[#273758] bg-[#273758] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">
                      Sucursal / ATM
                    </span>
                    {selectedMethod === 'Depósito bancario' && (
                      <Check className="w-3.5 h-3.5 text-[#ACD638]" />
                    )}
                  </div>
                  <strong className="text-xs block font-extrabold">Depósito bancario</strong>
                  <span className="text-[10px] opacity-75">Boleta o cajero</span>
                </button>

                {/* 4. Pago en recepción */}
                <button
                  type="button"
                  onClick={() => setSelectedMethod('Pago en recepción')}
                  className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
                    selectedMethod === 'Pago en recepción'
                      ? 'border-[#273758] bg-[#273758] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">
                      Presencial
                    </span>
                    {selectedMethod === 'Pago en recepción' && (
                      <Check className="w-3.5 h-3.5 text-[#ACD638]" />
                    )}
                  </div>
                  <strong className="text-xs block font-extrabold">Pago en recepción</strong>
                  <span className="text-[10px] opacity-75">Caja de la sede</span>
                </button>
              </div>
            </div>

            {/* Direct Payment Instructions Box based on selected method */}
            <div className="rounded-3xl bg-white p-4 shadow-sm border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#5E8210]" />
                  Instrucciones de pago directo: {selectedMethod}
                </h3>
                <span className="text-[11px] font-bold text-[#5E8210] bg-[#F7FCEB] px-2.5 py-0.5 rounded-full">
                  Receptor: {sede.nombre}
                </span>
              </div>

              {selectedMethod === 'Transferencia bancaria' && (
                <div className="rounded-2xl bg-[#F4F6F9] p-3.5 text-xs space-y-2 text-slate-700">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Banco receptor:</span>
                    <strong className="text-[#1E2B45]">Banco General (Panamá)</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Titular de la cuenta:</span>
                    <strong className="text-[#1E2B45]">{sede.nombre} S.A.</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Tipo de cuenta:</span>
                    <strong className="text-[#1E2B45]">Cuenta Corriente Comercial</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Número de cuenta:</span>
                    <div className="flex items-center gap-1.5">
                      <strong className="font-mono text-[#273758] bg-white px-2 py-0.5 rounded border border-slate-200">
                        03-37-01-982341-2
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleCopy('03-37-01-982341-2', 'Cuenta corriente')}
                        className="p-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 cursor-pointer"
                        title="Copiar cuenta"
                      >
                        {copiedKey === 'Cuenta corriente' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-slate-500 pt-1 border-t border-slate-200">
                    Transfiere desde tu banca en línea por ACH o transferencia entre cuentas Banco General y copia el número de confirmación.
                  </p>
                </div>
              )}

              {selectedMethod === 'Yappy directo' && (
                <div className="rounded-2xl bg-[#F0F8FF] border border-[#BAE3FF] p-3.5 text-xs space-y-2 text-slate-700">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Beneficiario Yappy:</span>
                    <strong className="text-[#0070BA]">{sede.nombre}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Directorio / Celular:</span>
                    <div className="flex items-center gap-1.5">
                      <strong className="font-mono text-[#0070BA] bg-white px-2 py-0.5 rounded border border-blue-200">
                        +507 6900-1120
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleCopy('+507 6900-1120', 'Número Yappy')}
                        className="p-1 rounded bg-blue-100 hover:bg-blue-200 text-blue-800 cursor-pointer"
                        title="Copiar número"
                      >
                        {copiedKey === 'Número Yappy' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Alias comercial:</span>
                    <div className="flex items-center gap-1.5">
                      <strong className="font-mono text-[#0070BA] bg-white px-2 py-0.5 rounded border border-blue-200">
                        @tenisclubpanama
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleCopy('@tenisclubpanama', 'Alias Yappy')}
                        className="p-1 rounded bg-blue-100 hover:bg-blue-200 text-blue-800 cursor-pointer"
                        title="Copiar alias"
                      >
                        {copiedKey === 'Alias Yappy' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-slate-500 pt-1 border-t border-blue-200">
                    Abre tu App de Banco General, busca en el directorio comercial o envía a <strong>+507 6900-1120</strong>. Pega la referencia de pago abajo.
                  </p>
                </div>
              )}

              {selectedMethod === 'Depósito bancario' && (
                <div className="rounded-2xl bg-[#F4F6F9] p-3.5 text-xs space-y-2 text-slate-700">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Banco receptor:</span>
                    <strong className="text-[#1E2B45]">Banco General (Sucursal o ATM Depositario)</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Cuenta de depósito:</span>
                    <div className="flex items-center gap-1.5">
                      <strong className="font-mono text-[#273758] bg-white px-2 py-0.5 rounded border border-slate-200">
                        03-37-01-982341-2
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleCopy('03-37-01-982341-2', 'Cuenta depósito')}
                        className="p-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 cursor-pointer"
                        title="Copiar cuenta"
                      >
                        {copiedKey === 'Cuenta depósito' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-slate-500 pt-1 border-t border-slate-200">
                    Deposita en cualquier sucursal o cajero depositario automático. Adjunta la foto clara de la boleta de depósito.
                  </p>
                </div>
              )}

              {selectedMethod === 'Pago en recepción' && (
                <div className="rounded-2xl bg-[#F4F6F9] p-3.5 text-xs space-y-2 text-slate-700">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Punto de cobro:</span>
                    <strong className="text-[#1E2B45]">Caja central de {sede.nombre}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Horario de caja:</span>
                    <strong className="text-[#1E2B45]">Lunes a Domingo · 06:30 a 21:30</strong>
                  </div>
                  <p className="text-[10.5px] text-slate-500 pt-1 border-t border-slate-200">
                    Puedes abonar en efectivo, punto de venta o clave directamente en recepción. Presenta el número de recibo emitido en caja.
                  </p>
                </div>
              )}

              {/* Amount Breakdown */}
              <div className="rounded-2xl bg-slate-50 p-3 text-xs space-y-1.5 border border-slate-100">
                <div className="flex justify-between text-slate-600">
                  <span>Tarifa de cancha ({selection.duracionMin} min):</span>
                  <span className="font-semibold tabular-nums">B/. {rawTotals.precioCancha.toFixed(2)}</span>
                </div>
                {descuentoMembresia > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Descuento membresía ({discountPct}%):</span>
                    <span>-B/. {descuentoMembresia.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Comisión de plataforma Tennis Club:</span>
                  <span className="font-bold text-[#5E8210]">B/. 0.00 (Sin comisión)</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 text-sm">
                  <strong className="text-[#1E2B45]">Importe total a pagar:</strong>
                  <strong className="text-base text-[#1E2B45] tabular-nums">
                    B/. {totalFinal.toFixed(2)}
                  </strong>
                </div>
              </div>
            </div>

            {/* Form: Presentar comprobante demostrativo */}
            <div className="rounded-3xl bg-white p-4 shadow-sm border border-slate-100 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-extrabold text-[#1E2B45]">
                    Presentar comprobante demostrativo
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Envía los datos de tu abono para que el administrador verifique y apruebe tu turno
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateExample}
                  className="rounded-xl bg-[#F7FCEB] border border-[#ACD638] px-2.5 py-1.5 text-[11px] font-extrabold text-[#5E8210] flex items-center gap-1 hover:bg-[#EEF8D5] cursor-pointer transition shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generar ejemplo</span>
                </button>
              </div>

              {/* 1. Número de referencia */}
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">
                  Número de referencia del pago <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={pagoReferencia}
                    onChange={(e) => setPagoReferencia(e.target.value)}
                    placeholder="Ej. BG-TX-849204 o Ref Yappy 19842"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-mono font-bold text-[#1E2B45] focus:outline-none focus:border-[#273758]"
                  />
                  {pagoReferencia && (
                    <button
                      type="button"
                      onClick={() => setPagoReferencia('')}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* 2. Adjuntar comprobante (imagen o PDF) */}
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">
                  Adjuntar comprobante (imagen o PDF)
                </label>
                <div className="rounded-2xl border-2 border-dashed border-slate-200 p-3 text-center space-y-2 hover:border-slate-300 transition">
                  <UploadCloud className="w-6 h-6 text-slate-400 mx-auto" />
                  <div className="text-[11px] text-slate-600">
                    <span className="font-bold text-[#273758]">Haz clic para seleccionar</span> o usa un archivo demo
                  </div>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setComprobanteFile(file.name);
                    }}
                    className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-[#273758] file:text-white hover:file:bg-[#1D2B48] cursor-pointer"
                  />
                  <div className="flex justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setComprobanteFile('comprobante_banco_general_demo.pdf');
                        if (!pagoReferencia) setPagoReferencia('BG-TX-849204');
                        showToast('Archivo demo Banco General seleccionado');
                      }}
                      className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 cursor-pointer"
                    >
                      Elegir archivo demo (PDF)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setComprobanteFile('captura_yappy_demo.png');
                        if (!pagoReferencia) setPagoReferencia('YAP-904123');
                        showToast('Archivo demo Yappy seleccionado');
                      }}
                      className="rounded-lg bg-blue-50 hover:bg-blue-100 px-2 py-1 text-[10px] font-bold text-blue-700 cursor-pointer"
                    >
                      Elegir archivo demo (PNG)
                    </button>
                  </div>
                </div>

                {comprobanteFile && (
                  <div className="mt-2 rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 flex items-center justify-between text-xs text-emerald-800">
                    <span className="flex items-center gap-1.5 font-bold truncate">
                      <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      {comprobanteFile}
                    </span>
                    <span className="text-[10px] bg-emerald-200/60 px-2 py-0.5 rounded font-extrabold text-emerald-900 shrink-0">
                      Listo para enviar
                    </span>
                  </div>
                )}
              </div>

              {/* 3. Nota opcional */}
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">
                  Nota opcional para la administración:
                </label>
                <input
                  type="text"
                  value={notaOpcional}
                  onChange={(e) => setNotaOpcional(e.target.value)}
                  placeholder="Ej. Abono realizado por mi hermano Julio"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#1E2B45]"
                />
              </div>

              {/* Direct WhatsApp button */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full rounded-2xl bg-[#25D366] hover:bg-[#20ba5a] py-2.5 text-xs font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer shadow-sm transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Contactar por WhatsApp con comprobante</span>
              </a>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-800 flex items-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Main Submit Button: Enviar comprobante */}
            <button
              type="button"
              onClick={handleSendProof}
              className="w-full rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] py-4 text-base font-extrabold text-[#16223B] flex items-center justify-center gap-2 shadow-sm cursor-pointer transition"
            >
              <Send className="w-4 h-4" />
              <span>Enviar comprobante — B/. {totalFinal.toFixed(2)}</span>
            </button>

            <p className="text-[11px] text-slate-500 text-center px-2">
              Al enviar comprobante, tu reserva quedará registrada como <strong>Pendiente de aprobación</strong>. La administración de la sede verificará los fondos en su cuenta para confirmar tu cancha.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
