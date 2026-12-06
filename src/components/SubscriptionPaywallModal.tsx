import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  GraduationCap,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InstructorApplicationModal } from './InstructorApplicationModal';
import { SubscriptionCheckoutModal } from './SubscriptionCheckoutModal';
import { VideoAccessButton } from './VideoAccessButton';

interface SubscriptionPaywallModalProps {
  moduleName?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SubscriptionPaywallModal: React.FC<SubscriptionPaywallModalProps> = ({
  moduleName = 'Módulo Premium',
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { showToast } = useApp();
  const [simulateError, setSimulateError] = useState(false);
  const [showInstructorModal, setShowInstructorModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  if (!isOpen && !showInstructorModal && !showCheckoutModal) return null;

  const handleOpenCheckout = () => {
    setSimulateError(false);
    setShowCheckoutModal(true);
  };

  const handleSimulateFailure = () => {
    setSimulateError(true);
    showToast('Simulación: Pago rechazado por el banco emisor. Tu cuenta permanece en Jugador Free.', 'error');
  };

  return (
    <>
      {isOpen && !showCheckoutModal && (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="paywall-modal-title"
        className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      >
        <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[92vh]">
          {/* Header with Dark Green/Navy Premium Court Banner */}
          <div className="bg-gradient-to-br from-[#18243E] via-[#213254] to-[#16223B] p-5 text-white relative">
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="absolute top-4 right-4 text-white/70 hover:text-white p-1 rounded-full bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#B6E22E] text-[#16223B] mb-2.5">
              <Sparkles className="w-3.5 h-3.5" /> Membresía Oficial Tenis Club
            </span>

            <h2 id="paywall-modal-title" className="text-xl font-black tracking-tight text-white">
              Desbloquea todas las funciones Premium
            </h2>
            <p className="text-xs text-white/80 mt-1">
              Disfruta de todas las funcionalidades Premium de Tennis Club y mejora tu experiencia dentro y fuera de la cancha
            </p>
            <div className="mt-2.5">
              <VideoAccessButton
                locationId="suscripcion_premium"
                variant="soft-dark"
                bypassOrgModuleCheck
              />
            </div>
          </div>

          {/* Content Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            <div className="rounded-2xl bg-[#F7FCEB] border border-[#ACD638] p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#ACD638] text-[#16223B] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-[#5E8210] tracking-wider block">
                  Función reservada
                </span>
                <p className="text-xs font-bold text-[#1E2B45]">
                  {moduleName} requiere la suscripción Tenis Club Premium activa.
                </p>
              </div>
            </div>

            {/* Pricing Box */}
            <div className="rounded-2xl bg-[#F4F6F9] p-4 text-center border border-slate-200">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Suscripción mensual
              </span>
              <div className="flex items-baseline justify-center gap-1.5 mt-1">
                <span className="text-3xl font-black text-[#1E2B45] tracking-tight">
                  B/. 4,99
                </span>
                <span className="text-sm font-bold text-slate-600">al mes</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Sin permanencia mínima · Cancela en cualquier momento
              </p>
            </div>

            {/* Premium Benefits List */}
            <div className="space-y-2.5">
              <span className="text-xs font-extrabold text-[#1E2B45] block">
                Beneficios de la suscripción Premium:
              </span>
              <ul className="text-xs space-y-2 text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#5E8210] shrink-0 mt-0.5" />
                  <span>
                    <strong>Mi Club y seguimiento deportivo:</strong> Dashboard personal, historial deportivo, rivales y estadísticas.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#5E8210] shrink-0 mt-0.5" />
                  <span>
                    <strong>Academia Digital:</strong> Cursos ilustrados, técnicas de saque y derecha, táctica y progreso.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#5E8210] shrink-0 mt-0.5" />
                  <span>
                    <strong>Ranking y marcador:</strong> Sistema Elo clasificado, ladder, cuadros y marcador en vivo.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#5E8210] shrink-0 mt-0.5" />
                  <span>
                    <strong>Tennis Coach:</strong> Consejos de preparación física, táctica y compatibilidad.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#5E8210] shrink-0 mt-0.5" />
                  <span>
                    <strong>Actualidad Pro y Marketplace:</strong> Noticias de la industria y compra/venta entre socios.
                  </span>
                </li>
              </ul>
            </div>

            {/* Section: Instructor Application CTA inside Modal */}
            <div className="rounded-2xl bg-gradient-to-r from-[#1E2B45] to-[#273758] p-4 text-white space-y-2.5 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#ACD638] text-[#16223B] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-white">¿Eres instructor de tenis?</h4>
                  <p className="text-[10px] text-white/80">
                    Forma parte de nuestra comunidad de profesionales, promociona tus clases y conecta con nuevos alumnos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setShowInstructorModal(true);
                }}
                className="w-full rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] py-2 text-xs font-extrabold text-[#16223B] cursor-pointer transition shadow-sm"
              >
                Aplica como instructor
              </button>
            </div>

            {/* Simulation disclaimer */}
            <div className="rounded-xl bg-slate-100 p-2.5 text-[11px] text-slate-500 text-center">
              <strong>Entorno de demostración:</strong> El pago es simulado instantáneamente. No se requiere tarjeta de crédito ni se efectuará ningún cargo real.
            </div>

            {simulateError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Simulación de fallo activada. Tu cuenta sigue en modalidad Jugador Free.</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={handleOpenCheckout}
              className="w-full rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] py-3.5 text-sm font-extrabold text-[#16223B] flex items-center justify-center gap-2 shadow-sm cursor-pointer transition"
            >
              <Zap className="w-4 h-4" />
              <span>Suscríbete ahora</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSimulateFailure}
                className="flex-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Simular fallo
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-slate-200 hover:bg-slate-300 py-2 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Continuar gratis
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      <SubscriptionCheckoutModal
        isOpen={showCheckoutModal}
        planType="premium"
        moduleName={moduleName}
        onCancel={() => {
          setShowCheckoutModal(false);
          onClose();
        }}
        onCompleteSuccess={() => {
          setShowCheckoutModal(false);
          if (onSuccess) onSuccess();
          onClose();
        }}
      />

      <InstructorApplicationModal
        isOpen={showInstructorModal}
        onClose={() => setShowInstructorModal(false)}
      />
    </>
  );
};
