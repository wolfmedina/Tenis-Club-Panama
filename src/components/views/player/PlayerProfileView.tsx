import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CalendarCheck,
  Camera,
  ChevronRight,
  GraduationCap,
  Heart,
  HelpCircle,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trophy,
  UserCheck,
  UserCog,
  Zap,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import type { Modality, Role, SkillLevel } from '../../../types/tennis';
import { HeaderBar } from '../../HeaderBar';
import { InstructorApplicationModal } from '../../InstructorApplicationModal';
import { PWAInstallButton } from '../../PWAComponents';
import { SubscriptionPaywallModal } from '../../SubscriptionPaywallModal';
import { VideoAccessButton } from '../../VideoAccessButton';
import { PlayerAvatar } from '../../VisualAssets';

interface PlayerProfileViewProps {
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
  onOpenMiClub?: (initialTab?: 'resumen' | 'agenda' | 'metas' | 'companeros' | 'privacidad') => void;
  onOpenClubServices?: (initialTab?: 'membresias' | 'tienda' | 'marketplace') => void;
}

export const PlayerProfileView: React.FC<PlayerProfileViewProps> = ({
  onOpenMenu,
  onOpenNotifications,
  onOpenChat,
  onOpenMiClub,
  onOpenClubServices,
}) => {
  const {
    state,
    currentUser,
    isModuleEnabled,
    updateUserPreferences,
    switchRole,
    resetSubscriptionDemo,
    resetDemoData,
    logout,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showApplyCoach, setShowApplyCoach] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [confirmResetSub, setConfirmResetSub] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = Math.max(0, (img.height - minSide) / 4);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        updateUserPreferences({ avatarUrl: compressed });
        showToast('Foto de perfil actualizada');
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleTogglePush = async () => {
    const next = !currentUser.pushHabilitado;
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore in sandboxed iframe
      }
    }
    updateUserPreferences({ pushHabilitado: next });
  };

  return (
    <div className="flex flex-col min-h-full bg-[#F4F6F9]">
      <HeaderBar
        variant="lines"
        onOpenMenu={onOpenMenu}
        onOpenNotifications={onOpenNotifications}
        onOpenChat={onOpenChat}
      >
        <div className="flex items-center gap-3.5 pb-2 pt-1">
          <div className="relative shrink-0">
            <PlayerAvatar
              nombre={currentUser.nombre}
              seed={currentUser.avatarSeed}
              avatarUrl={currentUser.avatarUrl}
              size="lg"
              ringLime
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Cambiar foto de perfil"
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#B6E22E] text-[#16223B] flex items-center justify-center shadow ring-2 ring-[#273758] cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold text-white truncate">{currentUser.nombre}</h1>
            <p className="text-xs text-white/80 truncate">{currentUser.email}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold text-[#ACD638]">
              <span>{currentUser.categoria}</span>
              <span>·</span>
              <span>Nivel {currentUser.nivel}</span>
              <span>·</span>
              <span>{currentUser.distrito}</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ml-1 underline text-white/90 hover:text-[#B6E22E] font-semibold cursor-pointer"
              >
                {currentUser.avatarUrl ? 'Cambiar foto' : 'Subir foto'}
              </button>
            </div>
          </div>
        </div>
      </HeaderBar>

      <div className="flex-1 p-4 space-y-3.5 pb-8">
        {/* Sports Stats & Attendance Reputation */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-100 text-center">
            <Trophy className="w-4 h-4 text-[#6E9214] mx-auto" />
            <span className="mt-1 block text-lg font-extrabold text-[#1E2B45] tabular-nums">
              {currentUser.elo[currentUser.categoria] ?? 1500}
            </span>
            <span className="text-[10px] font-semibold text-slate-500">Elo {currentUser.categoria}</span>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-100 text-center">
            <CalendarCheck className="w-4 h-4 text-[#273758] mx-auto" />
            <span className="mt-1 block text-lg font-extrabold text-[#1E2B45] tabular-nums">
              {currentUser.asistenciaScore}%
            </span>
            <span className="text-[10px] font-semibold text-slate-500">Asistencia</span>
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-100 text-center">
            <Heart className="w-4 h-4 text-rose-500 mx-auto" />
            <span className="mt-1 block text-lg font-extrabold text-[#1E2B45] tabular-nums">
              {currentUser.favoritosSedes.length}
            </span>
            <span className="text-[10px] font-semibold text-slate-500">Favoritos</span>
          </div>
        </div>

        {/* Mi Club & Services Shortcuts */}
        {(onOpenMiClub || onOpenClubServices) && (
          <div className="grid grid-cols-2 gap-2.5">
            {onOpenMiClub && (
              <button
                type="button"
                onClick={() => onOpenMiClub('resumen')}
                className="rounded-2xl bg-[#16223B] text-white p-3.5 text-left flex items-center justify-between gap-2 shadow-sm cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#B6E22E] uppercase">
                    <Sparkles className="w-3 h-3" /> Panel personal
                  </span>
                  <span className="block text-xs font-extrabold mt-0.5 truncate">
                    Mi Club
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#B6E22E] shrink-0" />
              </button>
            )}
            {onOpenClubServices &&
              (isModuleEnabled('membresias') || isModuleEnabled('monedero')) && (
                <button
                  type="button"
                  onClick={() => onOpenClubServices('membresias')}
                  className="rounded-2xl bg-white border border-slate-100 p-3.5 text-left flex items-center justify-between gap-2 shadow-sm cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#5E8210] uppercase">
                      <ShoppingBag className="w-3 h-3" /> Club
                    </span>
                    <span className="block text-xs font-extrabold text-[#1E2B45] mt-0.5 truncate">
                      Membresías y Tienda
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              )}
          </div>
        )}

        {/* PWA Install Prompt */}
        <PWAInstallButton />

        {/* Preferences */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-3">
          <h2 className="text-sm font-extrabold text-[#1E2B45]">Preferencias deportivas y avisos</h2>

          <div className="flex items-center justify-between">
            <label htmlFor="pref-nivel" className="text-xs font-semibold text-slate-700">
              Nivel de habilidad
            </label>
            <select
              id="pref-nivel"
              value={currentUser.nivel}
              onChange={(e) => updateUserPreferences({ nivel: e.target.value as SkillLevel })}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#1E2B45]"
            >
              <option value="Principiante">Principiante</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
              <option value="Pro">Pro</option>
            </select>
          </div>

          <div className="flex items-center justify-between">
            <label htmlFor="pref-rem" className="text-xs font-semibold text-slate-700">
              Recordatorios deportivos voluntarios
            </label>
            <select
              id="pref-rem"
              value={currentUser.recordatoriosFrecuencia}
              onChange={(e) =>
                updateUserPreferences({
                  recordatoriosFrecuencia: e.target.value as 'diario' | 'semanal' | 'desactivado',
                })
              }
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#1E2B45]"
            >
              <option value="diario">Diario</option>
              <option value="semanal">Semanal</option>
              <option value="desactivado">Desactivado</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#273758]" />
              <div>
                <span className="block text-xs font-bold text-[#1E2B45]">
                  Notificaciones push PWA
                </span>
                <span className="block text-[10.5px] text-slate-500">
                  Confirmación, 24 h, 30 min, lluvia y comunidad
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleTogglePush}
              className={`rounded-full px-3 py-1 text-xs font-extrabold cursor-pointer ${
                currentUser.pushHabilitado
                  ? 'bg-[#B6E22E] text-[#16223B]'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {currentUser.pushHabilitado ? 'Activo' : 'Inactivo'}
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-full rounded-xl bg-[#F4F6F9] hover:bg-slate-200 py-2 px-3 text-xs font-bold text-[#273758] flex items-center justify-between cursor-pointer"
          >
            <span>Abrir centro de notificaciones</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Availability & Privacy Settings (Essential/Plus) */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#1E2B45] flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#273758]" />
              Disponibilidad y privacidad
            </h2>
            <span className="text-[10.5px] font-bold text-slate-400">Para rivales compatibles</span>
          </div>

          <div>
            <span className="block text-[11px] font-bold text-slate-500 mb-1.5">Días habituales</span>
            <div className="flex flex-wrap gap-1.5">
              {(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const).map((day) => {
                const dias = currentUser.disponibilidad?.dias || [];
                const active = dias.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      const nextDias = active ? dias.filter((d) => d !== day) : [...dias, day];
                      updateUserPreferences({
                        disponibilidad: {
                          dias: nextDias,
                          franjas: currentUser.disponibilidad?.franjas || ['Noche'],
                        },
                      });
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      active ? 'bg-[#B6E22E] text-[#16223B]' : 'bg-[#F4F6F9] text-slate-500'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold text-slate-500 mb-1.5">Franjas horarias</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Mañana', 'Tarde', 'Noche'] as const).map((fr) => {
                const franjas = currentUser.disponibilidad?.franjas || [];
                const active = franjas.includes(fr);
                return (
                  <button
                    key={fr}
                    type="button"
                    onClick={() => {
                      const nextFr = active ? franjas.filter((f) => f !== fr) : [...franjas, fr];
                      updateUserPreferences({
                        disponibilidad: {
                          dias: currentUser.disponibilidad?.dias || ['Vie', 'Sáb'],
                          franjas: nextFr,
                        },
                      });
                    }}
                    className={`rounded-xl py-1.5 text-[11px] font-bold cursor-pointer ${
                      active ? 'bg-[#273758] text-white' : 'bg-[#F4F6F9] text-slate-600'
                    }`}
                  >
                    {fr}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold text-slate-500 mb-1.5">Modalidad preferida</span>
            <div className="flex flex-wrap gap-1.5">
              {(['Individual', 'Dobles', 'Dobles mixto'] as Modality[]).map((mod) => {
                const prefs = currentUser.preferenciasModalidad || [];
                const active = prefs.includes(mod);
                return (
                  <button
                    key={mod}
                    type="button"
                    onClick={() =>
                      updateUserPreferences({
                        preferenciasModalidad: active
                          ? prefs.filter((m) => m !== mod)
                          : [...prefs, mod],
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      active ? 'bg-[#ECFCCB] text-[#4E7006] border border-[#ACD638]' : 'bg-[#F4F6F9] text-slate-500'
                    }`}
                  >
                    {mod}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-700">Perfil público visible en comunidad</span>
              <input
                type="checkbox"
                checked={currentUser.perfilPublico !== false}
                onChange={(e) => updateUserPreferences({ perfilPublico: e.target.checked })}
                className="accent-[#6E9214]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-700">Mostrarme en buscador de compatibles</span>
              <input
                type="checkbox"
                checked={currentUser.mostrarEnBuscador !== false}
                onChange={(e) => updateUserPreferences({ mostrarEnBuscador: e.target.checked })}
                className="accent-[#6E9214]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-700">Silenciar avisos automáticos de logros</span>
              <input
                type="checkbox"
                checked={Boolean(currentUser.silenciarLogros)}
                onChange={(e) => updateUserPreferences({ silenciarLogros: e.target.checked })}
                className="accent-[#6E9214]"
              />
            </label>
          </div>
        </div>

        {/* Section: Suscripción y Membresía Oficial Tenis Club */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#5E8210]" />
              <h2 className="text-sm font-extrabold text-[#1E2B45]">
                Suscripción Tenis Club
              </h2>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                currentUser.suscripcion?.planId === 'premium'
                  ? 'bg-[#F7FCEB] text-[#5E8210] border border-[#ACD638]'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {currentUser.suscripcion?.planId === 'premium'
                ? currentUser.suscripcion?.complementoInstructor
                  ? 'Premium + Instructor (B/. 7,98/mes)'
                  : 'Plan Premium (B/. 4,99/mes)'
                : 'Jugador Free (B/. 0,00)'}
            </span>
          </div>

          <div className="rounded-xl bg-[#F4F6F9] p-3 text-xs space-y-1.5 text-slate-700">
            <div className="flex justify-between">
              <span className="text-slate-500">Estado de cuenta:</span>
              <strong className="text-[#1E2B45]">
                {currentUser.suscripcion?.planId === 'premium'
                  ? 'Activa (Renovación automática)'
                  : 'Free (Básico)'}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Complemento Instructor:</span>
              <span className="font-bold text-[#1E2B45]">
                {currentUser.suscripcion?.complementoInstructor
                  ? 'Activo (B/. 2,99/mes · Total B/. 7,98/mes)'
                  : 'Inactivo'}
              </span>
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
                <span className="text-slate-500">Última transacción:</span>
                <span className="font-bold text-[#1E2B45] tabular-nums">
                  {currentUser.suscripcion.ultimaTransaccionId}
                </span>
              </div>
            )}
            <p className="text-[10.5px] text-slate-500 pt-1 border-t border-slate-200">
              {currentUser.suscripcion?.planId === 'premium'
                ? 'Tienes acceso a Mi Club, Academia, Ranking, Coach, Marcador y Marketplace.'
                : 'Puedes reservar canchas, solicitar clases, crear grupos básicos y explorar torneos.'}
            </p>
          </div>

          {currentUser.suscripcion?.planId !== 'premium' ? (
            <button
              type="button"
              onClick={() => setShowPaywall(true)}
              className="w-full rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] py-2.5 text-xs font-extrabold text-[#16223B] flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Suscribirme a Premium por B/. 4,99 al mes</span>
            </button>
          ) : (
            <div className="space-y-2">
              {!confirmResetSub ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetSub(true)}
                  className="w-full rounded-xl bg-slate-100 hover:bg-slate-200 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Restablecer suscripción de prueba
                </button>
              ) : (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs space-y-2 text-amber-900">
                  <p className="font-bold">
                    ¿Confirmas restablecer tu cuenta a Jugador Free?
                  </p>
                  <p className="text-[11px] text-amber-800">
                    Se bloquearán los módulos Premium para que puedas volver a probar el paywall. Tus reservas, clases e historial se conservan.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetSubscriptionDemo();
                        setConfirmResetSub(false);
                      }}
                      className="flex-1 rounded-lg bg-amber-600 hover:bg-amber-700 py-1.5 font-extrabold text-white cursor-pointer"
                    >
                      Sí, volver a Free
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetSub(false)}
                      className="flex-1 rounded-lg bg-white border border-slate-200 py-1.5 font-bold text-slate-700 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section: CTA Entrenador */}
        <div className="rounded-2xl bg-gradient-to-r from-[#1E2B45] to-[#273758] p-4 text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ACD638] text-[#16223B] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-white">¿Eres entrenador de tenis?</h3>
              <p className="text-[11px] text-white/80">Imparte clases en el club sin comisiones por hora</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowApplyCoach(true)}
            className="rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] px-3.5 py-2 text-xs font-extrabold text-[#16223B] cursor-pointer shrink-0 transition"
          >
            Aplica aquí
          </button>
        </div>

        {/* Demo Profile & Role Switcher */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-2.5">
          <div className="flex items-center gap-2">
            <UserCog className="w-4 h-4 text-[#273758]" />
            <h2 className="text-sm font-extrabold text-[#1E2B45]">
              Cambiar perfil de demostración
            </h2>
          </div>
          <p className="text-[11px] text-slate-500">
            Todas las acciones se sincronizan sobre el mismo estado compartido.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['jugador', 'Jugador (Julio)'],
                ['admin', 'Admin de Club'],
                ['instructor', 'Instructor (Coach)'],
                ['superadmin', 'Operador Nacional'],
              ] as [Role, string][]
            ).map(([rol, label]) => (
              <button
                key={rol}
                type="button"
                onClick={() => switchRole(rol)}
                className={`rounded-xl py-2.5 px-3 text-xs font-bold text-left border cursor-pointer ${
                  currentUser.rol === rol
                    ? 'border-[#ACD638] bg-[#F7FCEB] text-[#16223B]'
                    : 'border-slate-200 bg-white text-[#1E2B45] hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const juniorUser = state.usuarios.find((u) => u.esMenor);
              if (juniorUser) {
                showToast(`Perfil Junior visible en Ranking: ${juniorUser.nombre} (con tutor)`, 'info');
              }
            }}
            className="w-full rounded-xl bg-[#F4F6F9] py-2 text-[11px] font-bold text-[#273758]"
          >
            Modo demostración · Integraciones reales pendientes (pagos, push externo, auth)
          </button>
        </div>

        {/* Centro de ayuda */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#F4F6F9] text-[#273758] flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs font-extrabold text-[#1E2B45]">Centro de ayuda</h3>
              <p className="text-[11px] text-slate-500 truncate">
                Guía rápida sobre reservas, pagos y suscripción
              </p>
            </div>
          </div>
          <VideoAccessButton
            locationId="centro_ayuda"
            variant="light-card"
            bypassOrgModuleCheck
            className="shrink-0"
          />
        </div>

        {/* Actions: Reset & Logout */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={resetDemoData}
            className="rounded-2xl bg-white border border-slate-200 py-3 text-xs font-bold text-[#273758] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar datos demo
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-2xl bg-white border border-rose-200 py-3 text-xs font-bold text-rose-700 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>

        <p className="text-center text-[10.5px] text-slate-400 flex items-center justify-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          Tenis Club Panamá PWA · Datos ficticios de demostración
        </p>
      </div>

      <InstructorApplicationModal
        isOpen={showApplyCoach}
        onClose={() => setShowApplyCoach(false)}
      />

      <SubscriptionPaywallModal
        moduleName="Membresía Tenis Club Premium"
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
      />
    </div>
  );
};
