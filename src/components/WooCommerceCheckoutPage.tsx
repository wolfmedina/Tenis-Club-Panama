import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  Mail,
  MapPin,
  Phone,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { EditionPlan } from '../types/tennis';
import { BrandLogo } from './VisualAssets';

export type WooCheckoutPlanType = 'premium' | 'instructor_addon' | 'facility_affiliation';

export interface FacilityCheckoutConfig {
  orgId: string;
  orgName: string;
  planEdicion: EditionPlan;
  planComercial: 'Básico' | 'Club Pro' | 'Institucional';
  precioMensual: number;
}

export interface WooCommerceCheckoutPageProps {
  isOpen: boolean;
  planType: WooCheckoutPlanType;
  moduleName?: string;
  facilityConfig?: FacilityCheckoutConfig;
  onCancel: () => void;
  onCompleteSuccess: () => void;
}

type CheckoutStep = 'form' | 'processing' | 'success' | 'rejected';

function formatFechaEs(date: Date): string {
  return date.toLocaleDateString('es-PA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatBalboa(amount: number): string {
  return `B/. ${amount.toFixed(2).replace('.', ',')}`;
}

/**
 * Componente independiente y reutilizable que emula una página externa de checkout
 * estilo WooCommerce Subscriptions (/pagos/checkout) en modo DEMO.
 * Puede sustituirse posteriormente por una redirección HTTP al WooCommerce real.
 */
export const WooCommerceCheckoutPage: React.FC<WooCommerceCheckoutPageProps> = ({
  isOpen,
  planType,
  moduleName,
  facilityConfig,
  onCancel,
  onCompleteSuccess,
}) => {
  const {
    currentUser,
    subscribePremiumDemo,
    activateInstructorAddonDemo,
    activateFacilityPlanDemo,
    showToast,
  } = useApp();

  const [step, setStep] = useState<CheckoutStep>('form');
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [termsError, setTermsError] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [paidDateStr, setPaidDateStr] = useState('');
  const [renewalDateStr, setRenewalDateStr] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('form');
      setTermsAccepted(true);
      setTermsError(false);
      setOrderNumber('');
      setPaidDateStr('');
      setRenewalDateStr('');
    }
  }, [isOpen, planType, facilityConfig?.orgId, facilityConfig?.planComercial]);

  if (!isOpen) return null;

  const isAddon = planType === 'instructor_addon';
  const isFacility = planType === 'facility_affiliation';

  const amountDue = isFacility
    ? facilityConfig?.precioMensual ?? 49.0
    : isAddon
      ? 2.99
      : 4.99;

  const formattedDue = formatBalboa(amountDue);

  const planTitle = isFacility
    ? `Afiliación Instalación · Plan ${facilityConfig?.planComercial || 'Club Pro'} (${
        facilityConfig?.planEdicion === 'plus' ? 'Essential + Plus' : 'Essential'
      })`
    : isAddon
      ? 'Complemento Profesional de Instructor'
      : 'Suscripción Jugador Premium';

  const planDescription = isFacility
    ? `Licencia mensual operativa para ${facilityConfig?.orgName || 'Instalación Deportiva'} con panel administrativo y agenda.`
    : isAddon
      ? 'Habilita tu perfil verificado en el directorio de instructores con 0 % comisión en tus clases.'
      : `Acceso completo a ${moduleName || 'Mi Club, Academia, Ranking, Tennis Coach, Marcador y Marketplace'}.`;

  const recurringSummary = isFacility
    ? `${formattedDue} al mes · Renovación recurrente automática de licencia de sede`
    : isAddon
      ? 'B/. 7,98 al mes (Premium B/. 4,99 + Complemento Instructor B/. 2,99)'
      : 'B/. 4,99 al mes · Renovación recurrente automática';

  const billingName = isFacility
    ? `${facilityConfig?.orgName || 'Club Afiliado'} (${currentUser.nombre})`
    : currentUser.nombre;
  const billingEmail = currentUser.email;
  const billingPhone = currentUser.telefono || '+507 6000-0000';
  const billingAddress = `${currentUser.distrito}, ${currentUser.provincia}, Panamá`;

  const fictitiousHolder = `${currentUser.nombre} (Titular Demo)`;
  const fictitiousCard = '4242 •••• •••• 4242';
  const fictitiousExpiry = '12/28';
  const fictitiousCvc = '842';

  const executeCheckout = (shouldReject: boolean) => {
    if (!shouldReject && !termsAccepted) {
      setTermsError(true);
      showToast('Debes aceptar las condiciones de suscripción para continuar.', 'error');
      return;
    }
    setTermsError(false);
    setStep('processing');

    window.setTimeout(() => {
      if (shouldReject) {
        setStep('rejected');
        showToast('Transacción no aprobada (simulación). No se realizó ningún cargo.', 'error');
        return;
      }

      const now = new Date();
      const nextRenewal = new Date(now);
      nextRenewal.setMonth(nextRenewal.getMonth() + 1);

      const generatedOrder = `WC-DEMO-${Math.floor(100000 + Math.random() * 899999)}`;
      const paidIso = now.toISOString();
      const renewalIso = nextRenewal.toISOString().slice(0, 10);

      setOrderNumber(generatedOrder);
      setPaidDateStr(formatFechaEs(now));
      setRenewalDateStr(formatFechaEs(nextRenewal));

      if (isFacility && facilityConfig) {
        activateFacilityPlanDemo({
          orgId: facilityConfig.orgId,
          planEdicion: facilityConfig.planEdicion,
          planComercial: facilityConfig.planComercial,
          precioMensual: facilityConfig.precioMensual,
          transactionId: generatedOrder,
          paidAt: paidIso,
          nextRenewal: renewalIso,
        });
      } else if (isAddon) {
        const res = activateInstructorAddonDemo({
          transactionId: generatedOrder,
          paidAt: paidIso,
          nextRenewal: renewalIso,
          metodoResumen: 'Visa Demo •••• 4242',
        });
        if (!res.ok) {
          setStep('rejected');
          return;
        }
      } else {
        subscribePremiumDemo({
          transactionId: generatedOrder,
          paidAt: paidIso,
          nextRenewal: renewalIso,
          metodoResumen: 'Visa Demo •••• 4242',
        });
      }

      setStep('success');
    }, 1250);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wc-checkout-heading"
      className="fixed inset-0 z-[85] bg-[#F4F6F9] text-[#1E2B45] overflow-y-auto flex flex-col"
    >
      {/* Top Simulated External Browser / Portal Bar (/pagos/checkout) */}
      <header className="sticky top-0 z-20 bg-[#16223B] text-white border-b border-white/10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-[#273758] p-1.5 rounded-xl shrink-0">
              <BrandLogo size="sm" className="h-7 w-auto" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-white">
                Tennis Club · Finalizar compra
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-white/75 font-mono">
                <Globe className="w-3 h-3 text-[#B6E22E]" />
                /pagos/checkout
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B6E22E] text-[#16223B] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider">
              <Lock className="w-3 h-3" />
              Modo DEMO · Simulación WooCommerce
            </span>
            {step !== 'processing' && (
              <button
                type="button"
                onClick={step === 'success' ? onCompleteSuccess : onCancel}
                className="rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Independent Page Container (No catalog, no WP nav, no shipping) */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 sm:py-8">
        {step === 'form' && (
          <div className="space-y-5">
            {/* Notice bar */}
            <div className="rounded-2xl bg-[#ECFCCB] border border-[#ACD638] px-4 py-3 flex items-start gap-3 text-xs text-[#16223B]">
              <ShieldCheck className="w-5 h-5 text-[#4E7006] shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold block">
                  Portal de suscripciones Tennis Club (Simulación de WooCommerce /pagos/checkout)
                </span>
                <span className="text-[11px] text-[#3F5D04]">
                  Entorno de demostración seguro sin cobros reales, sin WordPress instalado ni conexión a pasarelas externas.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Left Column: Billing Details (preloaded) + Payment Method */}
              <div className="md:col-span-7 space-y-5">
                {/* Datos de facturación precargados desde perfil demo */}
                <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h1
                      id="wc-checkout-heading"
                      className="text-base font-extrabold text-[#1E2B45] flex items-center gap-2"
                    >
                      {isFacility ? (
                        <Building2 className="w-4 h-4 text-[#273758]" />
                      ) : (
                        <User className="w-4 h-4 text-[#273758]" />
                      )}
                      Detalles de facturación
                    </h1>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 uppercase">
                      Perfil Demo precargado
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="wc-billing-name"
                        className="block text-[11px] font-bold text-slate-600 mb-1"
                      >
                        Nombre o razón social
                      </label>
                      <input
                        id="wc-billing-name"
                        type="text"
                        readOnly
                        value={billingName}
                        aria-readonly="true"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#1E2B45] cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="wc-billing-email"
                        className="block text-[11px] font-bold text-slate-600 mb-1"
                      >
                        Correo electrónico
                      </label>
                      <div className="relative">
                        <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="wc-billing-email"
                          type="email"
                          readOnly
                          value={billingEmail}
                          aria-readonly="true"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs font-semibold text-[#1E2B45] cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="wc-billing-phone"
                        className="block text-[11px] font-bold text-slate-600 mb-1"
                      >
                        Teléfono
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="wc-billing-phone"
                          type="text"
                          readOnly
                          value={billingPhone}
                          aria-readonly="true"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs font-semibold text-[#1E2B45] cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="wc-billing-address"
                        className="block text-[11px] font-bold text-slate-600 mb-1"
                      >
                        País / Localidad
                      </label>
                      <div className="relative">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="wc-billing-address"
                          type="text"
                          readOnly
                          value={billingAddress}
                          aria-readonly="true"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs font-semibold text-[#1E2B45] cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Método de pago con tarjeta ficticia no editable */}
                <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-base font-extrabold text-[#1E2B45] flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#273758]" />
                      Método de pago (Tarjeta ficticia DEMO)
                    </h2>
                    <span className="rounded bg-[#16223B] text-[#B6E22E] px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      No editable
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#F4F6F9] border border-slate-200 p-4 space-y-3 text-xs">
                    <div>
                      <label
                        htmlFor="demo-card-holder"
                        className="block text-[11px] font-bold text-slate-600 mb-1"
                      >
                        Titular de la tarjeta (ficticio)
                      </label>
                      <input
                        id="demo-card-holder"
                        type="text"
                        readOnly
                        value={fictitiousHolder}
                        aria-readonly="true"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#1E2B45] cursor-not-allowed select-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="demo-card-number"
                        className="block text-[11px] font-bold text-slate-600 mb-1"
                      >
                        Número de tarjeta ficticia
                      </label>
                      <div className="relative">
                        <input
                          id="demo-card-number"
                          type="text"
                          readOnly
                          value={fictitiousCard}
                          aria-readonly="true"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 pr-20 text-xs font-bold text-[#1E2B45] tracking-wider tabular-nums cursor-not-allowed select-none"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded bg-[#273758] text-white px-2 py-0.5 text-[9px] font-extrabold">
                          VISA DEMO
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="demo-card-exp"
                          className="block text-[11px] font-bold text-slate-600 mb-1"
                        >
                          Vencimiento
                        </label>
                        <input
                          id="demo-card-exp"
                          type="text"
                          readOnly
                          value={fictitiousExpiry}
                          aria-readonly="true"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#1E2B45] tabular-nums cursor-not-allowed select-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="demo-card-cvc"
                          className="block text-[11px] font-bold text-slate-600 mb-1"
                        >
                          Código CVV
                        </label>
                        <input
                          id="demo-card-cvc"
                          type="text"
                          readOnly
                          value={fictitiousCvc}
                          aria-readonly="true"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#1E2B45] tabular-nums cursor-not-allowed select-none"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    No se solicitan ni almacenan tarjetas bancarias reales. Todos los datos mostrados corresponden al entorno de demostración.
                  </p>
                </section>
              </div>

              {/* Right Column: Tu pedido (WooCommerce Order Summary) */}
              <div className="md:col-span-5">
                <section className="rounded-2xl bg-white border-2 border-[#16223B] p-5 shadow-md space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-base font-extrabold text-[#1E2B45] flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-[#5E8210]" />
                      Tu pedido
                    </h2>
                    <span className="text-[10.5px] font-bold text-[#5E8210] uppercase">
                      Suscripción digital
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <div className="space-y-0.5">
                        <span className="font-extrabold text-[#1E2B45] block">{planTitle}</span>
                        <span className="text-[11px] text-slate-500 block">{planDescription}</span>
                      </div>
                      <span className="font-extrabold text-[#1E2B45] whitespace-nowrap tabular-nums">
                        {formattedDue} / mes
                      </span>
                    </div>

                    {isAddon && (
                      <div className="flex justify-between text-[11px] text-slate-600 pb-2 border-b border-slate-100">
                        <span>Plan base Tenis Club Premium (activo)</span>
                        <span className="font-bold">B/. 4,99 / mes</span>
                      </div>
                    )}

                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-bold text-[#1E2B45] tabular-nums">{formattedDue}</span>
                    </div>

                    <div className="flex justify-between text-slate-600">
                      <span>Intermediación / envío</span>
                      <span className="font-bold text-[#5E8210]">B/. 0,00 (Digital)</span>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200 flex justify-between items-baseline">
                      <span className="text-sm font-extrabold text-[#1E2B45]">Total</span>
                      <span className="text-xl font-black text-[#1E2B45] tabular-nums">
                        {formattedDue}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F4F6F9] p-3 flex items-start gap-2 text-[11px] text-slate-600">
                      <RefreshCw className="w-3.5 h-3.5 text-[#273758] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#1E2B45] block">Totales recurrentes:</strong>
                        <span>{recurringSummary}</span>
                      </div>
                    </div>
                  </div>

                  {/* Aceptación de condiciones de suscripción */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                      <input
                        id="wc-accept-terms"
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => {
                          setTermsAccepted(e.target.checked);
                          if (e.target.checked) setTermsError(false);
                        }}
                        className="mt-0.5 w-4 h-4 accent-[#16223B] rounded cursor-pointer shrink-0"
                      />
                      <span className="text-[11px] leading-snug">
                        He leído y acepto las <strong>condiciones de suscripción recurrente</strong> y el cobro mensual simulado en modo DEMO de Tennis Club.
                      </span>
                    </label>
                    {termsError && (
                      <p role="alert" className="text-[11px] font-bold text-rose-600">
                        Debes marcar la aceptación de condiciones antes de realizar el pedido.
                      </p>
                    )}
                  </div>

                  {/* Realizar pedido */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => executeCheckout(false)}
                      className="w-full rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] py-3.5 text-sm font-extrabold text-[#16223B] flex items-center justify-center gap-2 shadow-sm cursor-pointer transition"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Realizar pedido</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => executeCheckout(true)}
                      className="w-full rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 py-2.5 text-xs font-bold text-rose-700 cursor-pointer transition"
                    >
                      Simular pago rechazado
                    </button>

                    <button
                      type="button"
                      onClick={onCancel}
                      className="w-full rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-600 cursor-pointer transition"
                    >
                      Cancelar y regresar
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {step === 'processing' && (
          <div className="max-w-md mx-auto rounded-3xl bg-white border border-slate-200 p-8 shadow-lg text-center space-y-4 my-8">
            <div className="w-16 h-16 rounded-full bg-[#F7FCEB] border-2 border-[#B6E22E] mx-auto flex items-center justify-center">
              <RefreshCw className="w-8 h-8 text-[#4E7006] animate-spin" />
            </div>
            <div className="space-y-1.5">
              <h2 id="wc-checkout-heading" className="text-lg font-extrabold text-[#1E2B45]">
                Procesando tu pago de forma segura
              </h2>
              <p className="text-xs text-slate-500">
                Validando pedido en /pagos/checkout y enviando webhook de confirmación simulado…
              </p>
            </div>
            <div className="rounded-xl bg-[#F4F6F9] p-3 text-xs text-slate-600 space-y-1">
              <div className="flex justify-between">
                <span>Plan:</span>
                <strong className="text-[#1E2B45]">{planTitle}</strong>
              </div>
              <div className="flex justify-between">
                <span>Importe:</span>
                <strong className="text-[#1E2B45]">{formattedDue}</strong>
              </div>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="max-w-xl mx-auto space-y-5 my-4">
            <div className="rounded-3xl bg-[#ECFCCB] border border-[#ACD638] p-6 text-center space-y-2.5 shadow-sm">
              <div className="w-14 h-14 rounded-full bg-[#B6E22E] text-[#16223B] mx-auto flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <span className="inline-block rounded-full bg-[#16223B] text-[#B6E22E] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider">
                Pedido recibido
              </span>
              <h1 id="wc-checkout-heading" className="text-2xl font-black text-[#16223B]">
                {isFacility
                  ? 'Afiliación de instalación activada'
                  : 'Tu membresía Premium ha sido activada'}
              </h1>
              <p className="text-xs text-[#3F5D04]">
                Gracias. Confirmación de pago procesada por webhook simulado WooCommerce (Modo DEMO).
              </p>
            </div>

            {/* WooCommerce Order Overview Strip + Details */}
            <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4 text-xs">
              <h2 className="text-sm font-extrabold text-[#1E2B45] border-b border-slate-100 pb-2.5">
                Detalles del pedido (WooCommerce DEMO)
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F4F6F9] rounded-2xl p-3.5">
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500">
                    Número de pedido
                  </span>
                  <strong className="text-xs font-extrabold text-[#1E2B45] tabular-nums">
                    #{orderNumber}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500">
                    Fecha
                  </span>
                  <strong className="text-xs font-bold text-[#1E2B45]">{paidDateStr}</strong>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-[10px] uppercase font-bold text-slate-500">
                    Importe
                  </span>
                  <strong className="text-sm font-black text-[#1E2B45] tabular-nums">
                    {formattedDue}
                  </strong>
                </div>
                <div className="col-span-2">
                  <span className="block text-[10px] uppercase font-bold text-slate-500">
                    Correo electrónico
                  </span>
                  <strong className="text-xs font-bold text-[#1E2B45] break-all">
                    {billingEmail}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-500">
                    Estado del pago
                  </span>
                  <span className="inline-flex items-center gap-1 font-extrabold text-[#4E7006]">
                    Pagado (Webhook OK)
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Plan contratado:</span>
                  <strong className="text-[#1E2B45] text-right">{planTitle}</strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 text-[#273758]" />
                    Próxima renovación:
                  </span>
                  <strong className="text-[#273758]">{renewalDateStr}</strong>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Cuota mensual recurrente:</span>
                  <strong className="text-[#1E2B45]">{recurringSummary}</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={onCompleteSuccess}
                className="w-full rounded-2xl bg-[#16223B] hover:bg-[#1E2E4F] py-3.5 text-sm font-extrabold text-[#B6E22E] flex items-center justify-center gap-2 shadow-md cursor-pointer transition mt-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Regresar a Tennis Club</span>
              </button>
            </div>
          </div>
        )}

        {step === 'rejected' && (
          <div className="max-w-lg mx-auto space-y-4 my-4">
            <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 text-center space-y-2.5 shadow-sm">
              <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-700 mx-auto flex items-center justify-center">
                <XCircle className="w-8 h-8" />
              </div>
              <span className="inline-block rounded-full bg-rose-600 text-white px-3 py-1 text-[10px] font-extrabold uppercase">
                Transacción no aprobada
              </span>
              <h1 id="wc-checkout-heading" className="text-xl font-black text-rose-900">
                No se pudo procesar tu pedido
              </h1>
              <p className="text-xs text-rose-800">
                El emisor bancario simulado rechazó el cargo de {formattedDue}. No se activó ninguna suscripción y tu cuenta continúa sin cambios.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 text-xs space-y-2 text-slate-600 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-[#1E2B45]">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Estado del pago: Rechazado (DECLINED-DEMO-402)</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Puedes intentar realizar el pedido nuevamente o cancelar para regresar al plan gratuito.
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="w-full rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] py-3.5 text-sm font-extrabold text-[#16223B] cursor-pointer transition shadow-sm"
              >
                Intentar nuevamente
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="w-full rounded-2xl bg-slate-200 hover:bg-slate-300 py-3 text-xs font-bold text-slate-700 cursor-pointer transition"
              >
                Regresar al plan gratuito
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
