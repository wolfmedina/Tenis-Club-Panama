import React, { useState } from 'react';
import {
  CreditCard,
  ExternalLink,
  Lock,
  MessageSquare,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import type { AnuncioMarketplace } from '../../../types/tennis';
import { getActiveMembershipForUser } from '../../../utils/plusLogic';
import { HeaderBar } from '../../HeaderBar';
import { filterValidSponsorCampaigns, SponsorAdBanner } from '../../SponsorAdBanner';
import { SubscriptionPaywallModal } from '../../SubscriptionPaywallModal';
import { VideoAccessButton } from '../../VideoAccessButton';

type ServicesTab = 'membresias' | 'tienda' | 'marketplace';

interface ClubStoreServicesViewProps {
  initialTab?: ServicesTab;
  visitKey?: string;
  onBack: () => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
}

export const ClubStoreServicesView: React.FC<ClubStoreServicesViewProps> = ({
  initialTab = 'membresias',
  visitKey,
  onBack,
  onOpenMenu,
  onOpenNotifications,
  onOpenChat,
}) => {
  const {
    state,
    currentUser,
    activeSede,
    isModuleEnabled,
    createMarketplaceAd,
    toggleMarketplaceFavorite,
    contactMarketplaceSeller,
    reportMarketplaceAd,
    recordCampaignClick,
    recordCampaignDismiss,
    resetSubscriptionDemo,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<ServicesTab>(initialTab);
  const [showPaywall, setShowPaywall] = useState(false);

  // Marketplace form
  const [showNewAd, setShowNewAd] = useState(false);
  const [adTitle, setAdTitle] = useState('');
  const [adCat, setAdCat] = useState<AnuncioMarketplace['categoria']>('Raquetas');
  const [adMod, setAdMod] = useState<AnuncioMarketplace['modalidad']>('Venta');
  const [adPrice, setAdPrice] = useState(95);
  const [adDesc, setAdDesc] = useState('');

  const membresiasEnabled = isModuleEnabled('membresias');
  const marketplaceEnabled = isModuleEnabled('marketplace');
  const patrociniosEnabled = isModuleEnabled('patrocinios');

  const activeMem = useMemoOpt(
    () => getActiveMembershipForUser(state, currentUser.id, activeSede.id),
    [state, currentUser.id, activeSede.id]
  );

  function useMemoOpt<T>(factory: () => T, deps: any[]): T {
    return React.useMemo(factory, deps);
  }

  const sponsorCampaigns = useMemoOpt(() => {
    if (!patrociniosEnabled || currentUser.esMenor) return [];
    return filterValidSponsorCampaigns(state.campanasPatrocinio, currentUser, 'Tienda');
  }, [patrociniosEnabled, currentUser, state.campanasPatrocinio]);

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
          <h1 className="text-xl font-extrabold text-white leading-tight">
            Club, Membresías y Tienda
          </h1>
          <p className="text-xs text-white/80">
            Beneficios de socios, Pro Shop y Marketplace
          </p>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 pt-1">
          {(
            [
              { id: 'membresias', label: 'Membresías' },
              { id: 'tienda', label: 'Pro Shop (Directorio)' },
              { id: 'marketplace', label: 'Marketplace' },
            ] as { id: ServicesTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${
                tab === t.id
                  ? 'bg-[#B6E22E] text-[#16223B]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </HeaderBar>

      <div className="flex-1 p-4 space-y-4 pb-8">
        {sponsorCampaigns.length > 0 && (
          <SponsorAdBanner
            slotId="club_store_banner"
            visitKey={`${visitKey || 'store'}:${tab}`}
            campaigns={sponsorCampaigns}
            onSelect={(campaign) => recordCampaignClick(campaign.id)}
            onDismiss={(campaign) => recordCampaignDismiss(campaign.id)}
          />
        )}

        {/* TAB: MEMBRESÍAS */}
        {tab === 'membresias' && (
          <div className="space-y-3.5">
            {/* Official Tennis Club Premium Subscription Card */}
            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#5E8210]" />
                  Suscripción Tenis Club Premium
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    currentUser.suscripcion?.planId === 'premium'
                      ? 'bg-[#B6E22E] text-[#16223B]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {currentUser.suscripcion?.planId === 'premium'
                    ? currentUser.suscripcion?.complementoInstructor
                      ? 'Premium + Instructor (B/. 7,98/mes)'
                      : 'Activa (B/. 4,99/mes)'
                    : 'Plan Gratuito (B/. 0,00)'}
                </span>
              </div>

              <div className="rounded-xl bg-[#F4F6F9] p-3 text-xs space-y-1.5 text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-500">Estado:</span>
                  <strong className="text-[#1E2B45]">
                    {currentUser.suscripcion?.planId === 'premium'
                      ? 'Activa · Renovación automática'
                      : 'Gratuita'}
                  </strong>
                </div>
                {currentUser.suscripcion?.planId === 'premium' && currentUser.suscripcion?.vigenciaHasta && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Próxima renovación:</span>
                    <strong className="text-[#273758] tabular-nums">
                      {currentUser.suscripcion.vigenciaHasta}
                    </strong>
                  </div>
                )}
                {currentUser.suscripcion?.planId === 'premium' && currentUser.suscripcion?.ultimaTransaccionId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Transacción:</span>
                    <span className="font-bold text-[#1E2B45] tabular-nums">
                      {currentUser.suscripcion.ultimaTransaccionId}
                    </span>
                  </div>
                )}
              </div>

              {currentUser.suscripcion?.planId !== 'premium' ? (
                <button
                  type="button"
                  onClick={() => setShowPaywall(true)}
                  className="w-full rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] py-2.5 text-xs font-extrabold text-[#16223B] flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Suscribirme a Premium (B/. 4,99/mes)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => resetSubscriptionDemo()}
                  className="w-full rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Restablecer suscripción de prueba
                </button>
              )}
            </div>

            {!membresiasEnabled ? (
              <div className="rounded-2xl bg-white p-5 text-center space-y-2 border border-slate-100">
                <Lock className="w-6 h-6 text-[#273758] mx-auto" />
                <p className="text-xs font-extrabold text-[#1E2B45]">Membresías de sede desactivadas</p>
              </div>
            ) : (
              <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#6E9214]" />
                    Tu membresía en {activeSede.nombre}
                  </h3>
                  {activeMem.plan && (
                    <span className="rounded-full bg-[#B6E22E] px-2.5 py-0.5 text-[10px] font-extrabold text-[#16223B]">
                      {activeMem.descuentoPct}% dcto en reservas
                    </span>
                  )}
                </div>
                {activeMem.plan ? (
                  <p className="text-xs text-slate-600">
                    Plan activo: <strong>{activeMem.plan.nombre}</strong> · {activeMem.pasesRestantes} pase(s) de invitado disponibles.
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Sin membresía activa en esta organización. El descuento aplica solo en sedes de la misma organización.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB: PRO SHOP (DIRECTORIO EXTERNO) */}
        {tab === 'tienda' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-[#16223B] text-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#B6E22E] px-2.5 py-1 text-[10px] font-extrabold text-[#16223B]">
                  Aliado Oficial
                </span>
                <div className="flex items-center gap-2">
                  <VideoAccessButton locationId="pro_shop" variant="soft-dark" />
                  <Store className="w-6 h-6 text-[#B6E22E]" />
                </div>
              </div>
              <h2 className="text-base font-extrabold">Ace Point Store</h2>
              <p className="text-xs text-white/80">
                Raquetas, cuerdas, pelotas, calzado y accesorios profesionales con entrega directa y garantía oficial en Panamá.
              </p>
              <a
                href="https://acepoint.store/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full rounded-2xl bg-[#B6E22E] hover:bg-[#ACD638] py-3 text-xs font-extrabold text-[#16223B] flex items-center justify-center gap-2 cursor-pointer shadow-md inline-flex"
              >
                <span>Visitar tienda oficial (acepoint.store)</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#273758]" />
                Directorio de Tiendas y Patrocinadores Afiliados
              </h3>
              <p className="text-xs text-slate-500">
                Las compras y entregas se realizan directamente en las tiendas asociadas fuera de Tennis Club.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl bg-[#F4F6F9] p-3 space-y-1.5 border border-slate-200">
                  <span className="text-xs font-extrabold text-[#1E2B45] block">Tenis Pro Panamá</span>
                  <p className="text-[10.5px] text-slate-600">Encordados express y accesorios de alta competición en Costa del Este.</p>
                  <span className="text-[10px] font-bold text-[#5E8210] block">Convenio socio activo</span>
                </div>
                <div className="rounded-xl bg-[#F4F6F9] p-3 space-y-1.5 border border-slate-200">
                  <span className="text-xs font-extrabold text-[#1E2B45] block">Smash Tennis Shop</span>
                  <p className="text-[10.5px] text-slate-600">Calzado específico para arcilla y canchas duras.</p>
                  <span className="text-[10px] font-bold text-[#5E8210] block">10% descuento socios</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: MARKETPLACE */}
        {tab === 'marketplace' && (
          <div className="space-y-4">
            {!marketplaceEnabled ? (
              <div className="rounded-2xl bg-white p-5 text-center space-y-2 border border-slate-100">
                <Lock className="w-6 h-6 text-[#273758] mx-auto" />
                <p className="text-xs font-extrabold text-[#1E2B45]">Marketplace desactivado</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-extrabold text-[#1E2B45]">Anuncios entre jugadores</h3>
                  <div className="flex items-center gap-1.5">
                    <VideoAccessButton locationId="marketplace" variant="light-card" />
                    <button
                      type="button"
                      onClick={() => setShowNewAd((v) => !v)}
                      className="rounded-xl bg-[#B6E22E] px-3 py-1.5 text-xs font-extrabold text-[#16223B] cursor-pointer"
                    >
                      + Publicar anuncio
                    </button>
                  </div>
                </div>

                {showNewAd && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      createMarketplaceAd({
                        titulo: adTitle,
                        categoria: adCat,
                        modalidad: adMod,
                        precio: adPrice,
                        estadoArticulo: 'Excelente',
                        descripcion: adDesc,
                        sedeId: activeSede.id,
                      });
                      setAdTitle('');
                      setAdDesc('');
                      setShowNewAd(false);
                    }}
                    className="rounded-2xl bg-white p-4 border border-slate-100 space-y-2.5 text-xs"
                  >
                    <input
                      type="text"
                      value={adTitle}
                      onChange={(e) => setAdTitle(e.target.value)}
                      placeholder="Título (Ej. Raqueta Wilson Blade V9 impecable)"
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={adCat}
                        onChange={(e) => setAdCat(e.target.value as any)}
                        className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs"
                      >
                        <option value="Raquetas">Raquetas</option>
                        <option value="Zapatillas">Zapatillas</option>
                        <option value="Accesorios">Accesorios</option>
                        <option value="Bolsos">Bolsos</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={adPrice}
                        onChange={(e) => setAdPrice(Number(e.target.value))}
                        placeholder="Precio (USD)"
                        required
                        className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={adDesc}
                      onChange={(e) => setAdDesc(e.target.value)}
                      placeholder="Descripción, estado, empuñadura y contacto..."
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                    />
                    <button type="submit" className="w-full rounded-xl bg-[#273758] py-2 font-extrabold text-white cursor-pointer">
                      Publicar en marketplace
                    </button>
                  </form>
                )}

                <div className="space-y-3">
                  {state.anunciosMarketplace.map((ad) => (
                    <div key={ad.id} className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold text-[#5E8210] uppercase">
                            {ad.categoria} · {ad.modalidad}
                          </span>
                          <h4 className="text-xs font-extrabold text-[#1E2B45]">{ad.titulo}</h4>
                        </div>
                        <span className="font-mono text-sm font-extrabold text-[#273758] tabular-nums">
                          B/. {ad.precio}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{ad.descripcion}</p>
                      <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100">
                        <span>Anunciante verificado</span>
                        <button
                          type="button"
                          onClick={() => {
                            contactMarketplaceSeller(ad.id, 'Hola, me interesa tu anuncio en Tennis Club.');
                            showToast('Solicitud de contacto enviada al vendedor');
                          }}
                          className="rounded-lg bg-[#F4F6F9] px-2.5 py-1 font-bold text-[#273758] cursor-pointer"
                        >
                          Contactar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <SubscriptionPaywallModal
        moduleName="Membresía Tenis Club Premium"
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
      />
    </div>
  );
};
