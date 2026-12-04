import React, { useMemo, useState } from 'react';
import {
  Coffee,
  CreditCard,
  Gift,
  Heart,
  Lock,
  MessageSquare,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
  Ticket,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import type { AnuncioMarketplace } from '../../../types/tennis';
import {
  computeLoyaltyPoints,
  computeWalletBalance,
  getActiveMembershipForUser,
  getAvailableRentalStock,
} from '../../../utils/plusLogic';
import { formatHour12 } from '../../../utils/tennisLogic';
import { HeaderBar } from '../../HeaderBar';

type ServicesTab = 'membresias' | 'monedero' | 'tienda' | 'marketplace' | 'servicios';

interface ClubStoreServicesViewProps {
  initialTab?: ServicesTab;
  onBack: () => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
}

export const ClubStoreServicesView: React.FC<ClubStoreServicesViewProps> = ({
  initialTab = 'membresias',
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
    activateMembership,
    purchaseClassBundle,
    topUpDemoWallet,
    redeemPointsBenefit,
    createMarketplaceAd,
    toggleMarketplaceFavorite,
    contactMarketplaceSeller,
    reportMarketplaceAd,
    placeShopOrder,
    rentClubResource,
    placeCafeteriaOrder,
    recordCampaignClick,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<ServicesTab>(initialTab);
  const [topUpAmount, setTopUpAmount] = useState(25);
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});

  // Marketplace form
  const [showNewAd, setShowNewAd] = useState(false);
  const [adTitle, setAdTitle] = useState('');
  const [adCat, setAdCat] = useState<AnuncioMarketplace['categoria']>('Raquetas');
  const [adMod, setAdMod] = useState<AnuncioMarketplace['modalidad']>('Venta');
  const [adPrice, setAdPrice] = useState(95);
  const [adDesc, setAdDesc] = useState('');
  const [chatAdId, setChatAdId] = useState<string | null>(null);
  const [chatText, setChatText] = useState('');

  // Rental date/time
  const [rentalHora, setRentalHora] = useState('18:00');

  const membresiasEnabled = isModuleEnabled('membresias');
  const monederoEnabled = isModuleEnabled('monedero');
  const marketplaceEnabled = isModuleEnabled('marketplace');
  const serviciosEnabled = isModuleEnabled('servicios_club');
  const patrociniosEnabled = isModuleEnabled('patrocinios');

  const walletBalance = useMemo(
    () => computeWalletBalance(state.movimientosCredito, currentUser.id),
    [state.movimientosCredito, currentUser.id]
  );

  const loyaltyPoints = useMemo(
    () => computeLoyaltyPoints(state.movimientosPuntos, currentUser.id),
    [state.movimientosPuntos, currentUser.id]
  );

  const activeMem = useMemo(
    () => getActiveMembershipForUser(state, currentUser.id, activeSede.id),
    [state, currentUser.id, activeSede.id]
  );

  const myBonos = state.bonosClase.filter((b) => b.usuarioId === currentUser.id);
  const myRedemptions = state.canjesBeneficio.filter((c) => c.usuarioId === currentUser.id);
  const myOrders = state.pedidosTienda.filter((o) => o.usuarioId === currentUser.id);

  const sponsorBanner = useMemo(() => {
    if (!patrociniosEnabled || currentUser.esMenor) return null;
    return state.campanasPatrocinio.find((c) => c.activa && (!c.excluyeMenores || !currentUser.esMenor)) || null;
  }, [patrociniosEnabled, currentUser.esMenor, state.campanasPatrocinio]);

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
            Beneficios de socios, monedero demo y servicios en sede
          </p>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 pt-1">
          {(
            [
              { id: 'membresias', label: 'Membresías' },
              { id: 'monedero', label: 'Monedero' },
              { id: 'tienda', label: 'Pro Shop' },
              { id: 'marketplace', label: 'Marketplace' },
              { id: 'servicios', label: 'Cafetería y Alquiler' },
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
        {/* Non-intrusive Sponsor Slot (P17) */}
        {sponsorBanner && (
          <button
            type="button"
            onClick={() => recordCampaignClick(sponsorBanner.id)}
            className="w-full rounded-2xl bg-[#16223B] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div>
              <span className="block text-[9.5px] font-bold uppercase text-[#B6E22E]">
                Patrocinador · {sponsorBanner.marca}
              </span>
              <span className="text-xs font-bold">{sponsorBanner.titulo}</span>
            </div>
            <span className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold">
              Ver demo
            </span>
          </button>
        )}

        {/* TAB: MEMBRESÍAS Y BONOS (P13) */}
        {tab === 'membresias' && (
          <div className="space-y-3.5">
            {!membresiasEnabled ? (
              <ModuleLockedNotice title="Membresías y Bonos" />
            ) : (
              <>
                <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2">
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

                <div className="space-y-2.5">
                  {state.membresiaPlanes.map((plan) => {
                    const isCurrent = activeMem.plan?.id === plan.id;
                    return (
                      <div key={plan.id} className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-sm font-extrabold text-[#1E2B45]">{plan.nombre}</h4>
                            <p className="text-[11px] text-slate-500">{plan.descripcion}</p>
                          </div>
                          <span className="text-sm font-extrabold text-[#273758] tabular-nums">
                            B/. {plan.precioMensual}/mes
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => activateMembership(plan.id)}
                          className={`w-full rounded-xl py-2 text-xs font-extrabold cursor-pointer ${
                            isCurrent
                              ? 'bg-[#EEF2F6] text-[#273758]'
                              : 'bg-[#B6E22E] text-[#16223B]'
                          }`}
                        >
                          {isCurrent ? 'Plan activo actualmente' : 'Activar plan (Demo)'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <Ticket className="w-4 h-4 text-[#273758]" />
                    Bonos de Clases
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {([5, 10, 20] as const).map((pack) => (
                      <button
                        key={pack}
                        type="button"
                        onClick={() => purchaseClassBundle(pack)}
                        className="rounded-xl bg-[#F4F6F9] hover:bg-[#EEF2F6] p-2.5 text-center border border-slate-200 cursor-pointer"
                      >
                        <span className="block text-sm font-extrabold text-[#1E2B45]">{pack} clases</span>
                        <span className="text-[10px] font-bold text-[#5E8210]">B/. {pack * 22} demo</span>
                      </button>
                    ))}
                  </div>
                  {myBonos.map((b) => (
                    <div key={b.id} className="rounded-xl bg-[#F7FCEB] border border-[#ACD638]/40 px-3 py-2 flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1E2B45]">
                        Bono {b.paquete} sesiones ({b.estado})
                      </span>
                      <span className="font-extrabold text-[#5E8210] tabular-nums">
                        {b.sesionesTotales - b.sesionesUsadas} disponibles
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB: MONEDERO Y FIDELIZACIÓN (P14) */}
        {tab === 'monedero' && (
          <div className="space-y-3.5">
            {!monederoEnabled ? (
              <ModuleLockedNotice title="Monedero y Fidelización" />
            ) : (
              <>
                <div className="rounded-3xl bg-[#16223B] text-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10.5px] font-bold uppercase text-white/65">
                        Monedero Demo (Sin dinero real)
                      </span>
                      <p className="text-2xl font-extrabold text-[#B6E22E] tabular-nums">
                        B/. {walletBalance.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10.5px] font-bold uppercase text-white/65">
                        Puntos del Club
                      </span>
                      <p className="text-xl font-extrabold text-white tabular-nums">
                        {loyaltyPoints} pts
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={topUpAmount}
                      onChange={(e) => setTopUpAmount(Number(e.target.value))}
                      className="w-24 rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs font-bold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const r = topUpDemoWallet(topUpAmount);
                        if (!r.ok && r.error) showToast(r.error, 'error');
                      }}
                      className="flex-1 rounded-xl bg-[#B6E22E] py-2 text-xs font-extrabold text-[#16223B] cursor-pointer"
                    >
                      + Recargar saldo demo
                    </button>
                  </div>
                </div>

                {/* Loyalty Redemptions */}
                <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#6E9214]" />
                    Canjear puntos por beneficios
                  </h3>
                  {[
                    { id: 'ben_balls', titulo: 'Tubo de 3 pelotas Pro', pts: 100 },
                    { id: 'ben_grip', titulo: 'Overgrip Pro instalado', pts: 60 },
                    { id: 'ben_drink', titulo: 'Bebida hidratante en cafetería', pts: 45 },
                  ].map((b) => (
                    <div key={b.id} className="rounded-xl bg-[#F4F6F9] p-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-extrabold text-[#1E2B45] block">{b.titulo}</span>
                        <span className="text-[10.5px] text-slate-500">{b.pts} puntos</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const r = redeemPointsBenefit(b.id, b.titulo, b.pts);
                          if (!r.ok && r.error) showToast(r.error, 'error');
                        }}
                        className="rounded-xl bg-[#273758] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Canjear
                      </button>
                    </div>
                  ))}
                  {myRedemptions.map((c) => (
                    <div key={c.id} className="rounded-xl bg-[#F7FCEB] px-3 py-2 text-[11px] flex justify-between font-bold text-[#1E2B45]">
                      <span>{c.titulo}</span>
                      <span className="font-mono text-[#5E8210]">{c.codigo}</span>
                    </div>
                  ))}
                </div>

                {/* Wallet Movements */}
                <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-[#273758]" />
                    Movimientos recientes
                  </h3>
                  {state.movimientosCredito
                    .filter((m) => m.usuarioId === currentUser.id)
                    .slice(0, 6)
                    .map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-xs border-b last:border-0 border-slate-100 pb-1.5">
                        <div>
                          <span className="font-bold text-[#1E2B45] block">{m.concepto}</span>
                          <span className="text-[10px] text-slate-400">{m.fecha} · {m.tipo}</span>
                        </div>
                        <span className={`font-extrabold tabular-nums ${m.monto >= 0 ? 'text-[#5E8210]' : 'text-rose-600'}`}>
                          {m.monto >= 0 ? `+B/. ${m.monto.toFixed(2)}` : `-B/. ${Math.abs(m.monto).toFixed(2)}`}
                        </span>
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB: TIENDA PRO SHOP (P15) */}
        {tab === 'tienda' && (
          <div className="space-y-3.5">
            {!marketplaceEnabled ? (
              <ModuleLockedNotice title="Tienda Pro Shop" />
            ) : (
              <>
                {state.productosTienda.map((prod) => {
                  const chosenVar = selectedVariant[prod.id] || prod.variantes[0];
                  return (
                    <div key={prod.id} className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm flex gap-3">
                      <img
                        src={prod.fotoUrl}
                        alt={prod.nombre}
                        loading="lazy"
                        className="w-20 h-20 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-extrabold text-[#1E2B45] leading-snug">{prod.nombre}</h4>
                          <span className="text-xs font-extrabold text-[#273758] tabular-nums shrink-0">
                            B/. {prod.precio.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-500">
                          {prod.categoria} · Stock: <strong>{prod.stock}</strong>
                        </p>
                        <div className="flex items-center gap-2">
                          <select
                            value={chosenVar}
                            onChange={(e) =>
                              setSelectedVariant((prev) => ({ ...prev, [prod.id]: e.target.value }))
                            }
                            className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold"
                          >
                            {prod.variantes.map((v) => (
                              <option key={v} value={v}>
                                {v}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={prod.stock <= 0}
                            onClick={() => {
                              const r = placeShopOrder(prod.sedeId, prod.id, chosenVar, 1);
                              if (!r.ok && r.error) showToast(r.error, 'error');
                            }}
                            className="flex-1 rounded-xl bg-[#B6E22E] disabled:opacity-40 py-1.5 text-[11px] font-extrabold text-[#16223B] cursor-pointer"
                          >
                            {prod.stock > 0 ? 'Comprar (Demo)' : 'Sin stock'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {myOrders.length > 0 && (
                  <div className="rounded-2xl bg-white p-4 border border-slate-100 space-y-2">
                    <h4 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-[#273758]" />
                      Tus pedidos de tienda
                    </h4>
                    {myOrders.map((o) => (
                      <div key={o.id} className="rounded-xl bg-[#F4F6F9] p-2.5 flex justify-between text-xs">
                        <span>{o.items.map((i) => `${i.nombre} (${i.variante})`).join(', ')}</span>
                        <span className="font-extrabold text-[#5E8210] tabular-nums">B/. {o.total.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB: MARKETPLACE P2P (P15) */}
        {tab === 'marketplace' && (
          <div className="space-y-3.5">
            {!marketplaceEnabled ? (
              <ModuleLockedNotice title="Marketplace P2P" />
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-600">
                    Compra e intercambio entre jugadores (retiro en sede)
                  </p>
                  {!currentUser.esMenor && (
                    <button
                      type="button"
                      onClick={() => setShowNewAd((v) => !v)}
                      className="rounded-xl bg-[#B6E22E] px-3 py-1.5 text-xs font-extrabold text-[#16223B] cursor-pointer"
                    >
                      + Publicar
                    </button>
                  )}
                </div>

                {currentUser.esMenor && (
                  <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    Las cuentas Junior no pueden publicar ni chatear en el Marketplace.
                  </p>
                )}

                {showNewAd && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const r = createMarketplaceAd({
                        sedeId: activeSede.id,
                        titulo: adTitle,
                        categoria: adCat,
                        modalidad: adMod,
                        precio: adPrice,
                        estadoArticulo: 'Buen estado',
                        descripcion: adDesc || 'Entrega únicamente en sede del club.',
                      });
                      if (r.ok) {
                        setShowNewAd(false);
                        setAdTitle('');
                        setAdDesc('');
                      } else if (r.error) showToast(r.error, 'error');
                    }}
                    className="rounded-2xl bg-white p-4 border border-slate-100 space-y-2.5"
                  >
                    <input
                      type="text"
                      value={adTitle}
                      onChange={(e) => setAdTitle(e.target.value)}
                      placeholder="Título (ej. Raqueta Babolat Pure Drive)"
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={adCat}
                        onChange={(e) => setAdCat(e.target.value as AnuncioMarketplace['categoria'])}
                        className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs"
                      >
                        <option value="Raquetas">Raquetas</option>
                        <option value="Calzado">Calzado</option>
                        <option value="Accesorios">Accesorios</option>
                      </select>
                      <select
                        value={adMod}
                        onChange={(e) => setAdMod(e.target.value as AnuncioMarketplace['modalidad'])}
                        className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs"
                      >
                        <option value="Venta">Venta</option>
                        <option value="Intercambio">Intercambio</option>
                      </select>
                      <input
                        type="number"
                        value={adPrice}
                        onChange={(e) => setAdPrice(Number(e.target.value))}
                        className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs font-bold"
                      />
                    </div>
                    <input
                      type="text"
                      value={adDesc}
                      onChange={(e) => setAdDesc(e.target.value)}
                      placeholder="Descripción y sede de entrega"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <button type="submit" className="w-full rounded-xl bg-[#273758] py-2 text-xs font-extrabold text-white cursor-pointer">
                      Publicar anuncio
                    </button>
                  </form>
                )}

                {state.anunciosMarketplace
                  .filter((a) => a.estadoPublicacion === 'Activo')
                  .map((ad) => {
                    const seller = state.usuarios.find((u) => u.id === ad.vendedorId);
                    const sede = state.sedes.find((s) => s.id === ad.sedeId);
                    const fav = ad.favoritosIds.includes(currentUser.id);
                    return (
                      <div key={ad.id} className="rounded-2xl bg-white p-3.5 border border-slate-100 shadow-sm space-y-2.5">
                        <div className="flex gap-3">
                          <img
                            src={ad.fotoUrl}
                            alt={ad.titulo}
                            loading="lazy"
                            className="w-20 h-20 rounded-xl object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs font-extrabold text-[#1E2B45] leading-snug">{ad.titulo}</h4>
                              <button
                                type="button"
                                onClick={() => toggleMarketplaceFavorite(ad.id)}
                                aria-label="Guardar favorito"
                                className="cursor-pointer"
                              >
                                <Heart className={`w-4 h-4 ${fav ? 'fill-rose-500 text-rose-500' : 'text-slate-300'}`} />
                              </button>
                            </div>
                            <p className="text-[11px] font-extrabold text-[#5E8210] mt-0.5">
                              {ad.modalidad} · B/. {ad.precio}
                            </p>
                            <p className="text-[10.5px] text-slate-500 mt-0.5">
                              {seller?.nombre} · {sede?.nombre}
                            </p>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600">{ad.descripcion}</p>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setChatAdId(chatAdId === ad.id ? null : ad.id)}
                            className="rounded-xl bg-[#273758] px-3 py-1.5 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Mensaje interno ({ad.mensajesContacto.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => reportMarketplaceAd(ad.id)}
                            className="text-[10.5px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            Reportar
                          </button>
                        </div>
                        {chatAdId === ad.id && (
                          <div className="pt-2 border-t border-slate-100 space-y-2">
                            {ad.mensajesContacto.map((m) => (
                              <p key={m.id} className="text-[11px] bg-[#F4F6F9] rounded-lg px-2.5 py-1">
                                <strong>{state.usuarios.find((u) => u.id === m.autorId)?.nombre.split(' ')[0]}:</strong> {m.texto}
                              </p>
                            ))}
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={chatText}
                                onChange={(e) => setChatText(e.target.value)}
                                placeholder="Coordinar entrega en sede (no expone teléfono)..."
                                className="flex-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const r = contactMarketplaceSeller(ad.id, chatText);
                                  if (r.ok) setChatText('');
                                  else if (r.error) showToast(r.error, 'error');
                                }}
                                className="rounded-xl bg-[#B6E22E] px-3 py-1.5 text-xs font-extrabold text-[#16223B] cursor-pointer"
                              >
                                Enviar
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </>
            )}
          </div>
        )}

        {/* TAB: SERVICIOS DEL CLUB (P16) */}
        {tab === 'servicios' && (
          <div className="space-y-4">
            {!serviciosEnabled ? (
              <ModuleLockedNotice title="Cafetería, Alquileres y Convenios" />
            ) : (
              <>
                {/* Alquiler */}
                <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                      <Store className="w-4 h-4 text-[#273758]" />
                      Alquiler de equipamiento en sede
                    </h3>
                    <select
                      value={rentalHora}
                      onChange={(e) => setRentalHora(e.target.value)}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold"
                    >
                      <option value="09:00">9:00 a. m.</option>
                      <option value="18:00">6:00 p. m.</option>
                      <option value="19:30">7:30 p. m.</option>
                    </select>
                  </div>
                  {state.recursosAlquiler.map((rec) => {
                    const avail = getAvailableRentalStock(state, rec.id, '2026-11-27', rentalHora);
                    return (
                      <div key={rec.id} className="rounded-xl bg-[#F4F6F9] p-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-extrabold text-[#1E2B45] block">{rec.nombre}</span>
                          <span className="text-[10.5px] text-slate-500">
                            B/. {rec.precioHora}/h · {avail} de {rec.stockTotal} disponibles ({formatHour12(rentalHora)})
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={avail <= 0}
                          onClick={() => {
                            const r = rentClubResource(rec.id, '2026-11-27', rentalHora, 1);
                            if (!r.ok && r.error) showToast(r.error, 'error');
                          }}
                          className="rounded-xl bg-[#B6E22E] disabled:opacity-40 px-3 py-1.5 text-[11px] font-extrabold text-[#16223B] cursor-pointer"
                        >
                          Alquilar
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Cafeteria */}
                <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <Coffee className="w-4 h-4 text-[#6E9214]" />
                    Cafetería del Club (Pedido anticipado Demo)
                  </h3>
                  {state.itemsCafeteria.map((item) => (
                    <div key={item.id} className="rounded-xl bg-[#F4F6F9] p-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-extrabold text-[#1E2B45] block">{item.nombre}</span>
                        <span className="text-[10.5px] text-slate-500">B/. {item.precio.toFixed(2)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => placeCafeteriaOrder(item.sedeId, item.id, 1)}
                        className="rounded-xl bg-[#273758] px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Pedir
                      </button>
                    </div>
                  ))}
                </div>

                {/* Convenios */}
                <div className="rounded-2xl bg-white p-4 border border-slate-100 shadow-sm space-y-2.5">
                  <h3 className="text-xs font-extrabold text-[#1E2B45] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#6E9214]" />
                    Convenios Comerciales para Socios
                  </h3>
                  {state.conveniosComerciales.filter((c) => c.activo).map((conv) => (
                    <div key={conv.id} className="rounded-xl bg-[#F7FCEB] border border-[#ACD638]/40 p-3 text-xs space-y-1">
                      <div className="flex justify-between font-extrabold text-[#1E2B45]">
                        <span>{conv.marca}</span>
                        <span className="font-mono text-[#5E8210]">{conv.codigoDemo}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{conv.beneficio}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const ModuleLockedNotice: React.FC<{ title: string }> = ({ title }) => (
  <div className="rounded-3xl bg-white p-6 text-center space-y-2 border border-slate-100">
    <Lock className="w-7 h-7 text-[#273758] mx-auto" />
    <p className="text-sm font-extrabold text-[#1E2B45]">{title} deshabilitado</p>
    <p className="text-xs text-slate-500">
      Este módulo Plus no está habilitado para la organización activa.
    </p>
  </div>
);
