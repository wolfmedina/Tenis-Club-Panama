import React, { useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  GraduationCap,
  HelpCircle,
  Mail,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SubscriptionCheckoutModal,
  type SubscriptionCheckoutPlanType,
} from './SubscriptionCheckoutModal';
import { VideoAccessButton } from './VideoAccessButton';

interface InstructorApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstructorApplicationModal: React.FC<InstructorApplicationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    currentUser,
    submitInstructorApplication,
    reviewInstructorApplicationDemo,
    switchRole,
  } = useApp();

  const [experienciaAnos, setExperienciaAnos] = useState<number>(
    currentUser.solicitudInstructor?.experienciaAnos || 5
  );
  const [especialidad, setEspecialidad] = useState<string>(
    currentUser.solicitudInstructor?.especialidad || 'Técnica avanzada y Alto Rendimiento'
  );
  const [tarifaHora, setTarifaHora] = useState<number>(
    currentUser.solicitudInstructor?.tarifaHora || 35
  );
  const [certificaciones, setCertificaciones] = useState<string>(
    currentUser.solicitudInstructor?.certificaciones || 'Certificación FPT / PTR Nivel 2'
  );
  const [telefonoContacto, setTelefonoContacto] = useState<string>(
    currentUser.solicitudInstructor?.telefonoContacto || currentUser.telefono || '+507 6241-8890'
  );

  const [simulatedRejectionReason] = useState(
    'Falta adjuntar copia de la certificación PTR o FPT'
  );
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionCheckoutPlanType | null>(null);

  if (!isOpen && !checkoutPlan) return null;

  const solEstado = currentUser.solicitudInstructor?.estado || 'ninguna';
  const hasPremium = currentUser.suscripcion?.planId === 'premium';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitInstructorApplication({
      experienciaAnos,
      especialidad,
      tarifaHora,
      certificaciones,
      telefonoContacto,
    });
  };

  return (
    <>
      {isOpen && !checkoutPlan && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
        >
      <div className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#1E2B45] to-[#2B3E63] p-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute top-4 right-4 text-white/70 hover:text-white p-1 rounded-full bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#B6E22E] text-[#16223B] mb-2">
            <GraduationCap className="w-3.5 h-3.5" /> Únete a Tenis Club Panamá
          </span>
          <h2 className="text-xl font-black text-white">
            ¿Eres entrenador o instructor de tenis?
          </h2>
          <p className="text-xs text-white/80 mt-1">
            Imparte clases en las mejores sedes del país sin comisiones sobre tus honorarios
          </p>
          <div className="mt-2.5">
            <VideoAccessButton
              locationId="afiliacion_instructores"
              variant="soft-dark"
              bypassOrgModuleCheck
            />
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Transparent Pricing Explanation */}
          <div className="rounded-2xl bg-[#F7FCEB] border border-[#ACD638] p-4 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#5E8210] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Estructura de precios transparente
              </span>
              <span className="font-extrabold text-[#1E2B45]">0% comisión en clases</span>
            </div>
            <p className="text-slate-700 leading-relaxed text-[11.5px]">
              El cobro de tus clases es <strong>100% directo entre tú y el alumno</strong>. Tennis Club no retiene porcentaje ni gestiona tu dinero.
            </p>
            <div className="rounded-xl bg-white p-3 border border-[#ACD638]/50 flex items-center justify-between font-bold text-xs">
              <div>
                <p className="text-[#1E2B45]">Plan Premium ($4.99) + Complemento Entrenador ($2.99)</p>
                <span className="text-[10px] text-slate-500 font-normal">
                  Total consolidado: $7.98 USD / mes tras aprobación
                </span>
              </div>
              <span className="text-base font-extrabold text-[#5E8210] tabular-nums">$7.98/m</span>
            </div>
          </div>

          {/* Current Application Status Display */}
          {solEstado !== 'ninguna' && (
            <div className="rounded-2xl bg-[#F4F6F9] p-4 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                  Estado de tu solicitud:
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] ${
                    solEstado === 'activa'
                      ? 'bg-emerald-100 text-emerald-800'
                      : solEstado === 'aprobada_pendiente_pago'
                      ? 'bg-blue-100 text-blue-800'
                      : solEstado === 'rechazada'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {solEstado === 'activa'
                    ? '✓ Perfil de instructor activo'
                    : solEstado === 'aprobada_pendiente_pago'
                    ? 'Aprobada · Pendiente de activación'
                    : solEstado === 'rechazada'
                    ? 'Rechazada'
                    : 'Enviada · En revisión administrativa'}
                </span>
              </div>

              {solEstado === 'enviada' && (
                <p className="text-slate-600 text-[11px]">
                  Tu perfil está siendo evaluado por el comité de instructores de Tenis Club Panamá. Te notificaremos cuando esté listo.
                </p>
              )}

              {solEstado === 'rechazada' && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-rose-800 space-y-1 text-[11px]">
                  <strong>Motivo de rechazo:</strong>
                  <p>{currentUser.solicitudInstructor?.motivoRechazo || 'Requisitos no completados.'}</p>
                  <p className="font-semibold text-rose-900">
                    Puedes actualizar la información abajo y reenviar tu solicitud sin costo.
                  </p>
                </div>
              )}

              {solEstado === 'aprobada_pendiente_pago' && (
                <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 space-y-2.5 text-blue-900">
                  <p className="font-bold text-xs">
                    ¡Felicidades! Tu perfil profesional fue aprobado por la administración.
                  </p>
                  {!hasPremium ? (
                    <>
                      <p className="text-[11px] text-blue-800">
                        Requisito previo: necesitas una suscripción <strong>Tenis Club Premium activa (B/. 4,99/mes)</strong> antes de contratar el Complemento Profesional de Instructor (B/. 2,99/mes · Total B/. 7,98/mes).
                      </p>
                      <button
                        type="button"
                        onClick={() => setCheckoutPlan('premium')}
                        className="w-full rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] py-2.5 text-xs font-extrabold text-[#16223B] flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>1. Suscribirme a Premium (B/. 4,99/mes)</span>
                      </button>
                      <button
                        type="button"
                        disabled
                        className="w-full rounded-xl bg-slate-200 py-2 text-[11px] font-bold text-slate-500 cursor-not-allowed"
                      >
                        2. Contratar complemento instructor (B/. 2,99/mes) — Requiere Premium
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-[11px] text-blue-800">
                        Tu suscripción Premium (B/. 4,99/mes) está activa. Contrata ahora tu complemento profesional por <strong>B/. 2,99/mes</strong> (total mensual consolidado: <strong>B/. 7,98/mes</strong>).
                      </p>
                      <button
                        type="button"
                        onClick={() => setCheckoutPlan('instructor_addon')}
                        className="w-full rounded-xl bg-[#273758] hover:bg-[#1f2d48] py-2.5 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Zap className="w-3.5 h-3.5 text-[#ACD638]" />
                        <span>Contratar complemento instructor — B/. 2,99/mes</span>
                      </button>
                    </>
                  )}
                </div>
              )}

              {solEstado === 'activa' && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-900 space-y-2">
                  <p className="font-bold">
                    Tu cuenta cuenta con doble perfil (Jugador e Instructor).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      switchRole('instructor');
                      onClose();
                    }}
                    className="rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3 py-2 text-xs font-extrabold text-white cursor-pointer"
                  >
                    Cambiar ahora a vista Instructor
                  </button>
                </div>
              )}

              {/* DEMO CONTROLS: Simulate Admin review */}
              <div className="pt-2 border-t border-slate-200 space-y-2">
                <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                  Panel de simulación administrativa (solo demostración)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => reviewInstructorApplicationDemo('aprobar')}
                    className="flex-1 rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] py-1.5 text-[11px] font-extrabold text-[#16223B] cursor-pointer"
                  >
                    Aprobar solicitud (Demo)
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewInstructorApplicationDemo('rechazar', simulatedRejectionReason)}
                    className="flex-1 rounded-xl bg-rose-100 hover:bg-rose-200 py-1.5 text-[11px] font-bold text-rose-800 cursor-pointer"
                  >
                    Rechazar (Demo)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Application Form */}
          {(solEstado === 'ninguna' || solEstado === 'rechazada') && (
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#1E2B45] mb-1">
                  Nombre del instructor:
                </label>
                <input
                  type="text"
                  disabled
                  value={currentUser.nombre}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-[#1E2B45] mb-1">
                    Años de experiencia:
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="45"
                    value={experienciaAnos}
                    onChange={(e) => setExperienciaAnos(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E2B45]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1E2B45] mb-1">
                    Tarifa orientativa / hora (B/.):
                  </label>
                  <input
                    type="number"
                    min="15"
                    max="150"
                    value={tarifaHora}
                    onChange={(e) => setTarifaHora(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E2B45]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1E2B45] mb-1">
                  Especialidad deportiva principal:
                </label>
                <input
                  type="text"
                  value={especialidad}
                  onChange={(e) => setEspecialidad(e.target.value)}
                  placeholder="Ej. Técnica de saque, Alto Rendimiento, Adultos y Junior"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#1E2B45]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1E2B45] mb-1">
                  Certificaciones o acreditaciones:
                </label>
                <input
                  type="text"
                  value={certificaciones}
                  onChange={(e) => setCertificaciones(e.target.value)}
                  placeholder="Ej. PTR Professional, ITF Level 2, FPT"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#1E2B45]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1E2B45] mb-1">
                  Teléfono de contacto profesional:
                </label>
                <input
                  type="text"
                  value={telefonoContacto}
                  onChange={(e) => setTelefonoContacto(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#1E2B45]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] py-3.5 text-xs font-extrabold text-[#16223B] flex items-center justify-center gap-2 shadow-sm cursor-pointer mt-2"
              >
                <Send className="w-4 h-4" />
                <span>
                  {solEstado === 'rechazada'
                    ? 'Reenviar solicitud de instructor'
                    : 'Enviar solicitud de instructor'}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-200 hover:bg-slate-300 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
      )}

      <SubscriptionCheckoutModal
        isOpen={Boolean(checkoutPlan)}
        planType={checkoutPlan || 'instructor_addon'}
        moduleName="Perfil Profesional de Instructor"
        onCancel={() => setCheckoutPlan(null)}
        onCompleteSuccess={() => setCheckoutPlan(null)}
      />
    </>
  );
};
