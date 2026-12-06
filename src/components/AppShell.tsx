import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  Calendar,
  Clock,
  Globe,
  GraduationCap,
  Home,
  MessageSquare,
  RotateCcw,
  Scale,
  Settings,
  Trophy,
  User,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { markSplashShown, shouldShowSplashOnLaunch } from '../data/splashConfig';
import type { Modality, Role } from '../types/tennis';
import { HeaderBar } from './HeaderBar';
import { OfflineIndicator, PWAInstallButton, SplashScreen } from './PWAComponents';
import { BrandLogo } from './VisualAssets';
import { AdminMobileView, type AdminTab } from './views/AdminMobileView';
import { InstructorView, type InstructorTab } from './views/InstructorView';
import { LoginView } from './views/LoginView';
import { SuperAdminView, type SuperAdminTab } from './views/SuperAdminView';
import { AcademyView } from './views/player/AcademyView';
import { BookingCheckoutView } from './views/player/BookingCheckoutView';
import { ClassesView } from './views/player/ClassesView';
import { ClubStoreServicesView } from './views/player/ClubStoreServicesView';
import { CommunityView } from './views/player/CommunityView';
import { CourtDetailView } from './views/player/CourtDetailView';
import { ExploreCourtsView } from './views/player/ExploreCourtsView';
import { MatchesRankingView } from './views/player/MatchesRankingView';
import { MiClubView, type MiClubTab } from './views/player/MiClubView';
import { MyBookingsView } from './views/player/MyBookingsView';
import { PlayerHomeView } from './views/player/PlayerHomeView';
import { PlayerProfileView } from './views/player/PlayerProfileView';
import { ScoreboardPanel } from './views/player/ScoreboardModal';
import { SubscriptionPaywallModal } from './SubscriptionPaywallModal';
import { VideoAccessButton } from './VideoAccessButton';
import { VideoPlayerModal } from './VideoPlayerModal';

type PlayerTab = 'inicio' | 'reservas' | 'mi_club' | 'partidos' | 'comunidad' | 'perfil';
type MatchesMode = 'ranking' | 'partidos' | 'retos' | 'torneos' | 'ligas' | 'marcador';
type StoreInitialTab = 'membresias' | 'tienda' | 'marketplace';
type PlayerSubScreen =
  | { type: 'tab' }
  | { type: 'explore'; query?: string }
  | { type: 'sedeDetail'; sedeId: string; canchaId?: string }
  | {
      type: 'checkout';
      selection: {
        sedeId: string;
        canchaId: string;
        fecha: string;
        horaInicio: string;
        duracionMin: 60 | 90;
        modalidad: Modality;
      };
    }
  | { type: 'clases'; initialTab?: 'instructores' | 'misclases' }
  | { type: 'academia' }
  | { type: 'ranking'; mode?: MatchesMode }
  | { type: 'clubServices'; initialTab?: StoreInitialTab }
  | { type: 'marcador' };

const PLAYER_PRIMARY_NAV: {
  id: PlayerTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'reservas', label: 'Reservas', icon: Calendar },
  { id: 'mi_club', label: 'Mi Club', icon: Activity },
  { id: 'partidos', label: 'Partidos', icon: Trophy },
  { id: 'comunidad', label: 'Comunidad', icon: Users },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export const AppShell: React.FC = () => {
  const {
    state,
    currentUser,
    activeSede,
    toast,
    isModuleEnabled,
    switchRole,
    switchSede,
    markAllNotificationsRead,
    resetDemoData,
    logout,
  } = useApp();

  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [showSplash, setShowSplash] = useState(() =>
    shouldShowSplashOnLaunch(state.splashConfig, isAutostart)
  );
  const [playerTab, setPlayerTab] = useState<PlayerTab>('inicio');
  const [playerScreen, setPlayerScreen] = useState<PlayerSubScreen>({ type: 'tab' });
  const [miClubTabState, setMiClubTabState] = useState<{ tab: MiClubTab; nonce: number }>({
    tab: 'resumen',
    nonce: 0,
  });
  const [matchesModeNonce, setMatchesModeNonce] = useState(0);
  const [navVisitNonce, setNavVisitNonce] = useState(0);
  const [bookingDetailFocus, setBookingDetailFocus] = useState<string | undefined>(undefined);
  const [convPreselectedReserva, setConvPreselectedReserva] = useState<string | null>(null);

  const [adminTab, setAdminTab] = useState<AdminTab>('inicio');
  const [instTab, setInstTab] = useState<InstructorTab>('inicio');
  const [superTab, setSuperTab] = useState<SuperAdminTab>('dashboard');

  const [showMenu, setShowMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showChatSheet, setShowChatSheet] = useState(false);

  useEffect(() => {
    if (showSplash) {
      markSplashShown();
    }
  }, [showSplash]);

  const [paywallModalState, setPaywallModalState] = useState<{
    moduleName: string;
    onUnlock: () => void;
  } | null>(null);
  const [showGlobalCoachModal, setShowGlobalCoachModal] = useState(false);

  const isPremiumUser = currentUser.suscripcion?.planId === 'premium';

  const checkPremiumAccess = (moduleName: string, onAuthorized: () => void) => {
    if (isPremiumUser) {
      onAuthorized();
      return true;
    }
    setPaywallModalState({
      moduleName,
      onUnlock: onAuthorized,
    });
    return false;
  };

  const openNotifications = () => {
    setShowNotifs(true);
    markAllNotificationsRead();
  };

  const navigatePlayerTab = (tab: PlayerTab) => {
    if (tab === 'mi_club') {
      checkPremiumAccess('Mi Club (Panel Deportivo Personal)', () => {
        setPlayerTab('mi_club');
        setPlayerScreen({ type: 'tab' });
        setNavVisitNonce((n) => n + 1);
      });
      return;
    }
    if (tab === 'partidos') {
      checkPremiumAccess('Competición y Ranking', () => {
        setPlayerTab('partidos');
        setPlayerScreen({ type: 'tab' });
        setMatchesModeNonce((n) => n + 1);
        setNavVisitNonce((n) => n + 1);
      });
      return;
    }
    setPlayerTab(tab);
    setPlayerScreen({ type: 'tab' });
    setNavVisitNonce((n) => n + 1);
  };

  const openMiClub = (initialTab: MiClubTab = 'resumen') => {
    checkPremiumAccess('Mi Club (Panel Deportivo Personal)', () => {
      setMiClubTabState((prev) => ({ tab: initialTab, nonce: prev.nonce + 1 }));
      setPlayerTab('mi_club');
      setPlayerScreen({ type: 'tab' });
    });
  };

  const openMatchesSubMode = (mode: MatchesMode) => {
    checkPremiumAccess('Ranking y Competición', () => {
      setMatchesModeNonce((n) => n + 1);
      setPlayerScreen({ type: 'ranking', mode });
    });
  };

  const openAcademy = () => {
    checkPremiumAccess('Academia Digital de Tenis', () => {
      setPlayerScreen({ type: 'academia' });
    });
  };

  const openScoreboard = () => {
    checkPremiumAccess('Marcador en Cancha', () => {
      setPlayerScreen({ type: 'marcador' });
    });
  };

  const openClubServices = (initialTab?: StoreInitialTab) => {
    if (initialTab === 'marketplace') {
      checkPremiumAccess('Marketplace entre Jugadores', () => {
        setPlayerScreen({ type: 'clubServices', initialTab: 'marketplace' });
        setNavVisitNonce((n) => n + 1);
      });
    } else {
      setPlayerScreen({ type: 'clubServices', initialTab });
      setNavVisitNonce((n) => n + 1);
    }
  };

  const activeVisitKey = `${playerScreen.type}:${playerTab}:${navVisitNonce}`;

  const userNotifications = state.notificaciones.filter(
    (n) => n.usuarioId === currentUser.id || n.usuarioId === 'ALL'
  );

  return (
    <div className="h-dvh w-full desktop-court-backdrop relative flex flex-col items-center overflow-hidden">
      {showSplash && (
        <SplashScreen config={state.splashConfig} onDone={() => setShowSplash(false)} />
      )}
      {/* Subtle corporate court-lines photography in desktop lateral areas */}
      <div
        aria-hidden="true"
        className="hidden sm:block fixed inset-0 pointer-events-none select-none"
      >
        <img
          src="/assets/photos/fondos/fondo_03.webp"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-20"
        />
        <div className="absolute inset-0 bg-radial from-transparent via-[#16223B]/55 to-[#10192D]/90" />
      </div>

      {/* Desktop Primary Navigation Bar (hidden on mobile, equivalent primary bar on md+) */}
      {state.isAuthenticated && (
        <header className="hidden md:flex relative z-20 w-full bg-[#16233B]/95 backdrop-blur-md border-b border-white/10 px-5 py-2 items-center justify-between gap-4 text-white shrink-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="bg-[#273758] p-1 rounded-lg">
              <BrandLogo size="sm" className="h-6 w-auto" />
            </div>
            <div className="leading-tight">
              <span className="block text-xs font-extrabold tracking-tight">Tenis Club Panamá</span>
              <span className="block text-[10px] text-[#B6E22E] font-semibold">
                {activeSede.nombre}
              </span>
            </div>
          </div>

          {currentUser.rol === 'jugador' && (
            <nav aria-label="Navegación principal escritorio" className="flex items-center gap-1">
              {PLAYER_PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = playerScreen.type === 'tab' && playerTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigatePlayerTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#B6E22E] text-[#16223B] shadow-sm'
                        : 'text-white/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {currentUser.rol === 'admin' && (
            <nav aria-label="Navegación principal escritorio" className="flex items-center gap-1">
              {(
                [
                  { id: 'inicio', label: 'Inicio' },
                  { id: 'reservas', label: 'Reservas' },
                  { id: 'clases', label: 'Clases' },
                  { id: 'canchas', label: 'Canchas' },
                  { id: 'mantenimiento', label: 'Mant.' },
                  { id: 'perfil', label: 'Perfil' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAdminTab(item.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    adminTab === item.id
                      ? 'bg-[#B6E22E] text-[#16223B]'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}

          {currentUser.rol === 'instructor' && (
            <nav aria-label="Navegación principal escritorio" className="flex items-center gap-1">
              {(
                [
                  { id: 'inicio', label: 'Inicio' },
                  { id: 'agenda', label: 'Agenda' },
                  { id: 'alumnos', label: 'Alumnos' },
                  { id: 'ingresos', label: 'Ingresos' },
                  { id: 'perfil', label: 'Perfil' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setInstTab(item.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    instTab === item.id
                      ? 'bg-[#B6E22E] text-[#16223B]'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}

          {currentUser.rol === 'superadmin' && (
            <nav aria-label="Navegación principal escritorio" className="flex items-center gap-1">
              {(
                [
                  { id: 'dashboard', label: 'Nacional' },
                  { id: 'organizaciones', label: 'Clubes' },
                  { id: 'disputas', label: 'Disputas' },
                  { id: 'config', label: 'Config' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSuperTab(item.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    superTab === item.id
                      ? 'bg-[#B6E22E] text-[#16223B]'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold text-white/80">
            <span className="truncate max-w-[140px]">{currentUser.nombre}</span>
            <button
              type="button"
              onClick={() => setShowMenu(true)}
              className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-white cursor-pointer"
            >
              Menú
            </button>
          </div>
        </header>
      )}

      {/* Centered 480px Vertical PWA Container */}
      <div className="w-full max-w-[480px] flex-1 min-h-0 bg-[#F4F6F9] relative flex flex-col shadow-2xl overflow-hidden">
        <OfflineIndicator />

        {!state.isAuthenticated ? (
          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            <LoginView />
          </div>
        ) : (
          <>
            <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
              {currentUser.rol === 'jugador' && (
                <>
                  {playerScreen.type === 'explore' && (
                    <ExploreCourtsView
                      initialQuery={playerScreen.query}
                      visitKey={activeVisitKey}
                      onBack={() => {
                        setNavVisitNonce((n) => n + 1);
                        setPlayerScreen({ type: 'tab' });
                      }}
                      onOpenMenu={() => setShowMenu(true)}
                      onOpenNotifications={openNotifications}
                      onOpenChat={() => setShowChatSheet(true)}
                      onSelectSede={(sedeId, canchaId) => {
                        setNavVisitNonce((n) => n + 1);
                        setPlayerScreen({ type: 'sedeDetail', sedeId, canchaId });
                      }}
                    />
                  )}
                  {playerScreen.type === 'sedeDetail' && (
                    <CourtDetailView
                      sedeId={playerScreen.sedeId}
                      initialCanchaId={playerScreen.canchaId}
                      onBack={() => setPlayerScreen({ type: 'explore' })}
                      onOpenMenu={() => setShowMenu(true)}
                      onOpenNotifications={openNotifications}
                      onOpenChat={() => setShowChatSheet(true)}
                      onProceedCheckout={(selection) =>
                        setPlayerScreen({ type: 'checkout', selection })
                      }
                    />
                  )}
                  {playerScreen.type === 'checkout' && (
                    <BookingCheckoutView
                      selection={playerScreen.selection}
                      onBack={() =>
                        setPlayerScreen({
                          type: 'sedeDetail',
                          sedeId: playerScreen.selection.sedeId,
                          canchaId: playerScreen.selection.canchaId,
                        })
                      }
                      onOpenMenu={() => setShowMenu(true)}
                      onOpenNotifications={openNotifications}
                      onOpenChat={() => setShowChatSheet(true)}
                      onDoneToBookings={() => navigatePlayerTab('reservas')}
                      onPublishOpenMatch={(resId) => {
                        setConvPreselectedReserva(resId);
                        navigatePlayerTab('comunidad');
                      }}
                    />
                  )}
                  {playerScreen.type === 'academia' && (
                    isPremiumUser ? (
                      <AcademyView
                        onBack={() => setPlayerScreen({ type: 'tab' })}
                        onOpenMenu={() => setShowMenu(true)}
                        onOpenNotifications={openNotifications}
                        onOpenChat={() => setShowChatSheet(true)}
                      />
                    ) : (
                      <SubscriptionPaywallModal
                        moduleName="Academia Digital de Tenis"
                        isOpen={true}
                        onClose={() => setPlayerScreen({ type: 'tab' })}
                        onSuccess={() => setPlayerScreen({ type: 'academia' })}
                      />
                    )
                  )}
                  {playerScreen.type === 'clases' && (
                    <ClassesView
                      initialTab={playerScreen.initialTab || 'instructores'}
                      onBack={() => setPlayerScreen({ type: 'tab' })}
                      onOpenMenu={() => setShowMenu(true)}
                      onOpenNotifications={openNotifications}
                      onOpenChat={() => setShowChatSheet(true)}
                    />
                  )}
                  {playerScreen.type === 'ranking' && (
                    isPremiumUser ? (
                      <MatchesRankingView
                        initialMode={playerScreen.mode || 'ranking'}
                        modeNonce={matchesModeNonce}
                        onBack={() => setPlayerScreen({ type: 'tab' })}
                        onOpenMenu={() => setShowMenu(true)}
                        onOpenNotifications={openNotifications}
                        onOpenChat={() => setShowChatSheet(true)}
                      />
                    ) : (
                      <SubscriptionPaywallModal
                        moduleName="Ranking General y Retos"
                        isOpen={true}
                        onClose={() => setPlayerScreen({ type: 'tab' })}
                        onSuccess={() =>
                          setPlayerScreen({ type: 'ranking', mode: playerScreen.mode })
                        }
                      />
                    )
                  )}
                  {playerScreen.type === 'clubServices' && (
                    playerScreen.initialTab === 'marketplace' && !isPremiumUser ? (
                      <SubscriptionPaywallModal
                        moduleName="Marketplace entre Jugadores"
                        isOpen={true}
                        onClose={() => setPlayerScreen({ type: 'tab' })}
                        onSuccess={() =>
                          setPlayerScreen({ type: 'clubServices', initialTab: 'marketplace' })
                        }
                      />
                    ) : (
                      <ClubStoreServicesView
                        initialTab={playerScreen.initialTab}
                        visitKey={activeVisitKey}
                        onBack={() => {
                          setNavVisitNonce((n) => n + 1);
                          setPlayerScreen({ type: 'tab' });
                        }}
                        onOpenMenu={() => setShowMenu(true)}
                        onOpenNotifications={openNotifications}
                        onOpenChat={() => setShowChatSheet(true)}
                      />
                    )
                  )}
                  {playerScreen.type === 'marcador' && (
                    isPremiumUser ? (
                      <div className="flex flex-col min-h-full bg-[#F4F6F9]">
                        <HeaderBar
                          variant="lines"
                          onBack={() => setPlayerScreen({ type: 'tab' })}
                          onOpenMenu={() => setShowMenu(true)}
                          onOpenNotifications={openNotifications}
                          onOpenChat={() => setShowChatSheet(true)}
                        >
                          <div className="pb-1">
                            <div className="flex items-center justify-between gap-2">
                              <h1 className="text-2xl font-extrabold text-white">Marcador en cancha</h1>
                              <VideoAccessButton locationId="marcador" variant="dark-header" />
                            </div>
                            <p className="text-xs text-white/80">
                              Conteo punto a punto · Deuce, tie-break y tarjeta compartible
                            </p>
                          </div>
                        </HeaderBar>
                        <div className="p-4 pb-8">
                          <ScoreboardPanel />
                        </div>
                      </div>
                    ) : (
                      <SubscriptionPaywallModal
                        moduleName="Marcador en Cancha"
                        isOpen={true}
                        onClose={() => setPlayerScreen({ type: 'tab' })}
                        onSuccess={() => setPlayerScreen({ type: 'marcador' })}
                      />
                    )
                  )}
                  {playerScreen.type === 'tab' && (
                    <>
                      {playerTab === 'inicio' && (
                        <PlayerHomeView
                          visitKey={activeVisitKey}
                          onOpenMenu={() => setShowMenu(true)}
                          onOpenNotifications={openNotifications}
                          onOpenChat={() => setShowChatSheet(true)}
                          onNavigateTab={navigatePlayerTab}
                          onOpenExplore={(query) => {
                            setNavVisitNonce((n) => n + 1);
                            setPlayerScreen({ type: 'explore', query });
                          }}
                          onOpenSedeDetail={(sedeId, canchaId) => {
                            setNavVisitNonce((n) => n + 1);
                            setPlayerScreen({ type: 'sedeDetail', sedeId, canchaId });
                          }}
                          onOpenClasses={() => {
                            setNavVisitNonce((n) => n + 1);
                            setPlayerScreen({ type: 'clases', initialTab: 'instructores' });
                          }}
                          onOpenAcademy={openAcademy}
                          onOpenRanking={() => openMatchesSubMode('ranking')}
                          onOpenMiClub={(initialTab) => openMiClub(initialTab)}
                          onOpenClubServices={(initialTab) => openClubServices(initialTab)}
                          onOpenScoreboard={openScoreboard}
                          onOpenReservationDetail={(resId) => {
                            setBookingDetailFocus(resId);
                            navigatePlayerTab('reservas');
                          }}
                        />
                      )}
                      {playerTab === 'reservas' && (
                        <MyBookingsView
                          initialReservaId={bookingDetailFocus}
                          visitKey={activeVisitKey}
                          onOpenMenu={() => setShowMenu(true)}
                          onOpenNotifications={openNotifications}
                          onOpenChat={() => setShowChatSheet(true)}
                          onExploreCourts={() => {
                            setNavVisitNonce((n) => n + 1);
                            setPlayerScreen({ type: 'explore' });
                          }}
                          onPublishOpenMatch={(resId) => {
                            setConvPreselectedReserva(resId);
                            navigatePlayerTab('comunidad');
                          }}
                        />
                      )}
                      {playerTab === 'mi_club' && (
                        isPremiumUser ? (
                          <MiClubView
                            initialTab={miClubTabState.tab}
                            tabNonce={miClubTabState.nonce}
                            onOpenMenu={() => setShowMenu(true)}
                            onOpenNotifications={openNotifications}
                            onOpenChat={() => setShowChatSheet(true)}
                            onOpenChallenges={() => openMatchesSubMode('retos')}
                            onOpenMatchesModule={(mode) => openMatchesSubMode(mode)}
                            onOpenAcademyModule={openAcademy}
                            onOpenExploreCourts={() => setPlayerScreen({ type: 'explore' })}
                          />
                        ) : (
                          <SubscriptionPaywallModal
                            moduleName="Mi Club (Panel Deportivo Personal)"
                            isOpen={true}
                            onClose={() => navigatePlayerTab('inicio')}
                            onSuccess={() => openMiClub(miClubTabState.tab)}
                          />
                        )
                      )}
                      {playerTab === 'partidos' && (
                        isPremiumUser ? (
                          <MatchesRankingView
                            initialMode="partidos"
                            modeNonce={matchesModeNonce}
                            onOpenMenu={() => setShowMenu(true)}
                            onOpenNotifications={openNotifications}
                            onOpenChat={() => setShowChatSheet(true)}
                          />
                        ) : (
                          <SubscriptionPaywallModal
                            moduleName="Competición y Ranking"
                            isOpen={true}
                            onClose={() => navigatePlayerTab('inicio')}
                            onSuccess={() => navigatePlayerTab('partidos')}
                          />
                        )
                      )}
                      {playerTab === 'comunidad' && (
                        <CommunityView
                          preselectedReservaForConvocatoria={convPreselectedReserva}
                          onClearPreselectedReserva={() => setConvPreselectedReserva(null)}
                          onOpenMenu={() => setShowMenu(true)}
                          onOpenNotifications={openNotifications}
                          onOpenChat={() => setShowChatSheet(true)}
                        />
                      )}
                      {playerTab === 'perfil' && (
                        <PlayerProfileView
                          onOpenMenu={() => setShowMenu(true)}
                          onOpenNotifications={openNotifications}
                          onOpenChat={() => setShowChatSheet(true)}
                          onOpenMiClub={(initialTab) => openMiClub(initialTab)}
                          onOpenClubServices={(initialTab) => openClubServices(initialTab)}
                        />
                      )}
                    </>
                  )}
                </>
              )}

              {currentUser.rol === 'admin' && (
                <AdminMobileView
                  activeTab={adminTab}
                  onChangeTab={setAdminTab}
                  onOpenMenu={() => setShowMenu(true)}
                  onOpenNotifications={openNotifications}
                  onOpenChat={() => setShowChatSheet(true)}
                />
              )}

              {currentUser.rol === 'instructor' && (
                <InstructorView
                  activeTab={instTab}
                  onChangeTab={setInstTab}
                  onOpenMenu={() => setShowMenu(true)}
                  onOpenNotifications={openNotifications}
                  onOpenChat={() => setShowChatSheet(true)}
                />
              )}

              {currentUser.rol === 'superadmin' && (
                <SuperAdminView
                  activeTab={superTab}
                  onChangeTab={setSuperTab}
                  onOpenMenu={() => setShowMenu(true)}
                  onOpenNotifications={openNotifications}
                  onOpenChat={() => setShowChatSheet(true)}
                />
              )}
            </main>

            {/* Fixed Bottom Navigation inside 480px container */}
            <nav
              aria-label="Navegación principal"
              className="shrink-0 z-30 w-full bg-[#16233B] text-white border-t border-white/10 pb-safe"
            >
              {currentUser.rol === 'jugador' && (
                <div className="grid grid-cols-6 h-16 items-center px-0.5">
                  {PLAYER_PRIMARY_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = playerScreen.type === 'tab' && playerTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigatePlayerTab(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition px-0.5 ${
                          active ? 'text-[#B6E22E]' : 'text-white/75 hover:text-white'
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                        <span className="text-[9.5px] sm:text-[10.5px] font-bold leading-none whitespace-nowrap">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentUser.rol === 'admin' && (
                <div className="grid grid-cols-6 h-16 items-center">
                  {(
                    [
                      { id: 'inicio', label: 'Inicio', icon: Home },
                      { id: 'reservas', label: 'Reservas', icon: Calendar },
                      { id: 'clases', label: 'Clases', icon: GraduationCap },
                      { id: 'canchas', label: 'Canchas', icon: Trophy },
                      { id: 'mantenimiento', label: 'Mant.', icon: Wrench },
                      { id: 'perfil', label: 'Perfil', icon: User },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = adminTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAdminTab(item.id)}
                        className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition ${
                          active ? 'text-[#B6E22E]' : 'text-white/75 hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="text-[10px] font-bold leading-none">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentUser.rol === 'instructor' && (
                <div className="grid grid-cols-5 h-16 items-center">
                  {(
                    [
                      { id: 'inicio', label: 'Inicio', icon: Home },
                      { id: 'agenda', label: 'Agenda', icon: Clock },
                      { id: 'alumnos', label: 'Alumnos', icon: Users },
                      { id: 'ingresos', label: 'Ingresos', icon: Wallet },
                      { id: 'perfil', label: 'Perfil', icon: User },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = instTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setInstTab(item.id)}
                        className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition ${
                          active ? 'text-[#B6E22E]' : 'text-white/75 hover:text-white'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-[10.5px] font-bold leading-none">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentUser.rol === 'superadmin' && (
                <div className="grid grid-cols-4 h-16 items-center">
                  {(
                    [
                      { id: 'dashboard', label: 'Nacional', icon: Globe },
                      { id: 'organizaciones', label: 'Clubes', icon: Building2 },
                      { id: 'disputas', label: 'Disputas', icon: Scale },
                      { id: 'config', label: 'Config', icon: Settings },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = superTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSuperTab(item.id)}
                        className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition ${
                          active ? 'text-[#B6E22E]' : 'text-white/75 hover:text-white'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-[10.5px] font-bold leading-none">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </nav>
          </>
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-[430px] rounded-2xl px-4 py-3 text-xs font-extrabold shadow-xl text-center pointer-events-none ${
              toast.tone === 'error'
                ? 'bg-rose-600 text-white'
                : toast.tone === 'info'
                  ? 'bg-[#273758] text-white'
                  : 'bg-[#B6E22E] text-[#16223B]'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Hamburger Menu & Role/Sede Drawer */}
        {showMenu && (
          <div className="fixed inset-0 z-50 flex justify-center bg-black/55">
            <div className="w-full max-w-[480px] relative flex">
              <div className="w-[82%] bg-white h-full p-5 overflow-y-auto flex flex-col justify-between shadow-2xl">
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="bg-[#273758] p-1.5 rounded-xl">
                        <BrandLogo size="sm" className="h-8 w-auto" />
                      </div>
                      <div>
                        <span className="block text-sm font-extrabold text-[#1E2B45]">
                          Tenis Club Panamá
                        </span>
                        <span className="block text-[10.5px] font-semibold text-[#5E8210]">
                          Modo demostración
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMenu(false)}
                      aria-label="Cerrar menú"
                      className="p-2 rounded-xl hover:bg-slate-100"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">
                      Cambiar perfil (Demo)
                    </p>
                    <div className="space-y-1.5">
                      {(
                        [
                          { rol: 'jugador', label: 'Jugador · Julio Solórzano' },
                          { rol: 'admin', label: 'Administrador de Sede' },
                          { rol: 'instructor', label: 'Instructor · Coach' },
                          { rol: 'superadmin', label: 'Superadministrador Nacional' },
                        ] as { rol: Role; label: string }[]
                      ).map((item) => (
                        <button
                          key={item.rol}
                          type="button"
                          onClick={() => {
                            switchRole(item.rol);
                            setShowMenu(false);
                          }}
                          className={`w-full rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                            currentUser.rol === item.rol
                              ? 'bg-[#B6E22E] text-[#16223B]'
                              : 'bg-[#F4F6F9] text-[#1E2B45] hover:bg-slate-200'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">
                      Sede activa ({activeSede.nombre})
                    </p>
                    <select
                      value={activeSede.id}
                      onChange={(e) => switchSede(e.target.value)}
                      aria-label="Seleccionar sede activa"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E2B45]"
                    >
                      {state.sedes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nombre} ({s.tipo})
                        </option>
                      ))}
                    </select>
                  </div>

                  {currentUser.rol === 'jugador' && (
                    <div>
                      <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">
                        Accesos rápidos · Jugador
                      </p>
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            openMiClub('resumen');
                            setShowMenu(false);
                          }}
                          className="w-full rounded-xl bg-[#F4F6F9] hover:bg-slate-200 px-3.5 py-2 text-left text-xs font-bold text-[#1E2B45] cursor-pointer"
                        >
                          Mi Club (Panel deportivo personal)
                        </button>
                        {isModuleEnabled('marcador_personal') && (
                          <button
                            type="button"
                            onClick={() => {
                              openMiClub('marcador');
                              setShowMenu(false);
                            }}
                            className="w-full rounded-xl bg-[#F4F6F9] hover:bg-slate-200 px-3.5 py-2 text-left text-xs font-bold text-[#1E2B45] cursor-pointer"
                          >
                            Marcador en cancha
                          </button>
                        )}
                        {(isModuleEnabled('membresias') ||
                          isModuleEnabled('monedero') ||
                          isModuleEnabled('servicios_club') ||
                          isModuleEnabled('marketplace')) && (
                          <button
                            type="button"
                            onClick={() => {
                              setPlayerScreen({ type: 'clubServices', initialTab: 'membresias' });
                              setShowMenu(false);
                            }}
                            className="w-full rounded-xl bg-[#F4F6F9] hover:bg-slate-200 px-3.5 py-2 text-left text-xs font-bold text-[#1E2B45] cursor-pointer"
                          >
                            Membresías, Tienda y Servicios
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">
                      Centro de ayuda
                    </p>
                    <VideoAccessButton
                      locationId="centro_ayuda"
                      variant="light-card"
                      bypassOrgModuleCheck
                      className="w-full justify-start py-2 px-3.5 rounded-xl"
                    />
                  </div>

                  <PWAInstallButton />
                </div>

                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setShowMenu(false);
                    }}
                    className="w-full rounded-xl bg-[#F4F6F9] py-2.5 text-xs font-bold text-[#273758] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reiniciar datos demo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setShowMenu(false);
                    }}
                    className="w-full rounded-xl border border-rose-200 py-2.5 text-xs font-bold text-rose-700 cursor-pointer"
                  >
                    Ir a pantalla de acceso
                  </button>
                </div>
              </div>
              <div className="flex-1" onClick={() => setShowMenu(false)} />
            </div>
          </div>
        )}

        {/* Notifications Sheet */}
        {showNotifs && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55">
            <div className="w-full max-w-[480px] rounded-t-3xl bg-white p-5 max-h-[80dvh] overflow-y-auto space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#1E2B45] flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#273758]" />
                  Centro de notificaciones
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNotifs(false)}
                  className="text-xs font-bold text-slate-500 px-2 py-1"
                >
                  Cerrar
                </button>
              </div>
              <div className="space-y-2">
                {userNotifications.map((n) => (
                  <div key={n.id} className="rounded-2xl bg-[#F4F6F9] p-3 text-xs space-y-0.5">
                    <div className="flex justify-between font-bold text-[#1E2B45]">
                      <span>{n.titulo}</span>
                      <span className="text-[10px] text-slate-400">{n.fechaTexto}</span>
                    </div>
                    <p className="text-slate-600">{n.mensaje}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Group Chat Quick Sheet */}
        {showChatSheet && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55">
            <div className="w-full max-w-[480px] rounded-t-3xl bg-white p-5 max-h-[75dvh] overflow-y-auto space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#1E2B45] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#273758]" />
                  Conversaciones de Comunidad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowChatSheet(false)}
                  className="text-xs font-bold text-slate-500 px-2 py-1"
                >
                  Cerrar
                </button>
              </div>
              {state.planificaciones.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setShowChatSheet(false);
                    if (currentUser.rol !== 'jugador') switchRole('jugador');
                    navigatePlayerTab('comunidad');
                  }}
                  className="w-full rounded-2xl bg-[#F4F6F9] p-3 text-left text-xs hover:bg-slate-200 cursor-pointer"
                >
                  <span className="font-extrabold text-[#1E2B45] block">{p.titulo}</span>
                  <span className="text-slate-500">
                    {p.mensajes[p.mensajes.length - 1]?.texto || 'Abrir planificación de grupo'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        {/* Subscription Paywall Modal (connected to checkPremiumAccess: Mi Club, Academia, Ranking, Marcador, Marketplace) */}
        <SubscriptionPaywallModal
          moduleName={paywallModalState?.moduleName || 'Mi Club (Panel Deportivo Personal)'}
          isOpen={Boolean(paywallModalState)}
          onClose={() => setPaywallModalState(null)}
          onSuccess={() => {
            paywallModalState?.onUnlock();
          }}
        />
        <VideoPlayerModal />
      </div>
    </div>
  );
};
