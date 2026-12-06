import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Clock,
  GraduationCap,
  Info,
  MapPin,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Star,
  Ticket,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { DEMO_DATES } from '../../../data/seedData';
import type { ClaseProgramada, Instructor, PaymentMethod } from '../../../types/tennis';
import { formatHour12, isInstructorAvailable, isSlotAvailable } from '../../../utils/tennisLogic';
import { HeaderBar } from '../../HeaderBar';
import { InstructorApplicationModal } from '../../InstructorApplicationModal';
import { VideoAccessButton } from '../../VideoAccessButton';
import { PlayerAvatar, resolveAvatarPhoto } from '../../VisualAssets';

interface ClassesViewProps {
  initialTab?: 'instructores' | 'misclases' | 'academia';
  onBack: () => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
}

export const ClassesView: React.FC<ClassesViewProps> = ({
  initialTab = 'instructores',
  onBack,
  onOpenMenu,
  onOpenNotifications,
  onOpenChat,
}) => {
  const {
    state,
    currentUser,
    isModuleEnabled,
    bookClass,
    enrollInExistingClass,
    toggleDrillCompletion,
  } = useApp();
  const [tab, setTab] = useState<'instructores' | 'misclases' | 'academia'>(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [query, setQuery] = useState('');
  const [sedeFilter, setSedeFilter] = useState('Todas');
  const [selectedInstructor, setSelectedInstructor] = useState<Instructor | null>(null);
  const [profileInstructor, setProfileInstructor] = useState<Instructor | null>(null);

  // Simultaneous cross-booking modal state
  const [bookSedeId, setBookSedeId] = useState('');
  const [bookCanchaId, setBookCanchaId] = useState('');
  const [bookFecha, setBookFecha] = useState(DEMO_DATES[0].iso);
  const [bookHora, setBookHora] = useState('');
  const [bookTipo, setBookTipo] = useState<ClaseProgramada['tipo']>('Individual');
  const [bookMetodo, setBookMetodo] = useState<PaymentMethod>('Transferencia bancaria');
  const [bookBonoId, setBookBonoId] = useState('');
  const [bookRef, setBookRef] = useState('');
  const [bookArchivo, setBookArchivo] = useState('');
  const [bookError, setBookError] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);

  const activeBonos = useMemo(
    () =>
      isModuleEnabled('membresias')
        ? state.bonosClase.filter(
            (b) => b.usuarioId === currentUser.id && b.sesionesTotales - b.sesionesUsadas > 0
          )
        : [],
    [state.bonosClase, currentUser.id, isModuleEnabled]
  );
  const myAcademiaPlans = useMemo(
    () =>
      isModuleEnabled('academia')
        ? state.planesAcademia.filter((p) => p.alumnoId === currentUser.id)
        : [],
    [state.planesAcademia, currentUser.id, isModuleEnabled]
  );

  const filteredInstructors = useMemo(() => {
    return state.instructores.filter((inst) => {
      if (sedeFilter !== 'Todas' && !inst.sedesAutorizadas.includes(sedeFilter)) {
        return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          inst.nombre.toLowerCase().includes(q) ||
          inst.especialidades.some((e) => e.toLowerCase().includes(q)) ||
          inst.titulo.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.instructores, sedeFilter, query]);

  const featured = filteredInstructors[0] || state.instructores[0];
  const others = filteredInstructors.filter((i) => i.id !== featured?.id);

  const openBookModal = (inst: Instructor) => {
    const defaultSede = inst.sedesAutorizadas[0] || state.sedes[0].id;
    const defaultCourt =
      state.canchas.find((c) => c.sedeId === defaultSede && c.estado === 'Disponible')?.id || '';
    setSelectedInstructor(inst);
    setBookSedeId(defaultSede);
    setBookCanchaId(defaultCourt);
    setBookFecha(DEMO_DATES[0].iso);
    setBookHora(inst.horariosDisponibles[0] || '09:00');
    setBookTipo(currentUser.esMenor ? 'Junior' : 'Individual');
    setBookError('');
  };

  const crossAvailability = useMemo(() => {
    if (!selectedInstructor || !bookCanchaId) return [];
    return selectedInstructor.horariosDisponibles.map((slot) => {
      const courtOk = isSlotAvailable(state, bookCanchaId, bookFecha, slot, 60);
      const instOk = isInstructorAvailable(state, selectedInstructor.id, bookFecha, slot, 60);
      return {
        slot,
        available: courtOk.available && instOk.available,
        reason: !courtOk.available ? courtOk.reason : !instOk.available ? instOk.reason : undefined,
      };
    });
  }, [selectedInstructor, bookCanchaId, bookFecha, state]);

  const myClasses = state.clases.filter((cl) => cl.alumnosIds.includes(currentUser.id));
  const openGroupClasses = state.clases.filter(
    (cl) => (cl.tipo === 'Grupal' || cl.tipo === 'Junior') && cl.estado === 'Abierta'
  );

  return (
    <div className="flex flex-col min-h-full bg-[#F4F6F9]">
      <HeaderBar
        variant="net"
        onBack={onBack}
        onOpenMenu={onOpenMenu}
        onOpenNotifications={onOpenNotifications}
        onOpenChat={onOpenChat}
      >
        <div className="pb-1">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-white">Clases / Instructores</h1>
              <p className="text-xs text-white/85 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#ACD638]" />
                {currentUser.distrito}, {currentUser.provincia}
              </p>
              <div className="mt-1.5">
                <VideoAccessButton locationId="clases" variant="dark-header" />
              </div>
            </div>
            <div className="bg-white/10 p-1 rounded-xl flex gap-1">
              <button
                type="button"
                onClick={() => setTab('instructores')}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                  tab === 'instructores' ? 'bg-[#B6E22E] text-[#16223B]' : 'text-white'
                }`}
              >
                Profs
              </button>
              <button
                type="button"
                onClick={() => setTab('misclases')}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                  tab === 'misclases' ? 'bg-[#B6E22E] text-[#16223B]' : 'text-white'
                }`}
              >
                Clases ({myClasses.length})
              </button>
              {isModuleEnabled('academia') && (
                <button
                  type="button"
                  onClick={() => setTab('academia')}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    tab === 'academia' ? 'bg-[#B6E22E] text-[#16223B]' : 'text-white'
                  }`}
                >
                  Academia
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center rounded-full bg-white px-4 py-2.5 shadow-sm">
            <Search className="w-4 h-4 text-[#273758] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar instructores, clases o especialidades..."
              aria-label="Buscar instructores"
              className="ml-2.5 w-full bg-transparent text-sm text-[#1E2B45] placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="mt-2.5 flex gap-2 overflow-x-auto no-scrollbar">
            <select
              aria-label="Filtrar instructores por club"
              value={sedeFilter}
              onChange={(e) => setSedeFilter(e.target.value)}
              className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#1E2B45]"
            >
              <option value="Todas">Club: Todos</option>
              {state.sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </HeaderBar>

      <div className="flex-1 p-4 space-y-4 pb-8">
        {/* CTA: Coach Application */}
        <div className="rounded-2xl bg-gradient-to-r from-[#1E2B45] to-[#273758] p-3.5 text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#ACD638] text-[#16223B] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-white">¿Eres entrenador de tenis?</h4>
              <p className="text-[10.5px] text-white/80">Aplica para impartir clases sin comisión sobre tus tarifas</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowApplyModal(true)}
            className="rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] px-3 py-1.5 text-xs font-extrabold text-[#16223B] cursor-pointer shrink-0 transition"
          >
            Aplica aquí
          </button>
        </div>

        {tab === 'instructores' ? (
          <>
            {featured && (
              <div className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-hidden flex min-h-[196px]">
                <div className="w-[62%] p-3.5 space-y-1.5 z-10 flex flex-col justify-between bg-white">
                  <div>
                    <span className="text-[10.5px] font-extrabold text-[#273758]/70 flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5" /> INSTRUCTOR DESTACADO
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <h2 className="text-base font-extrabold text-[#1E2B45]">{featured.nombre}</h2>
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1E2B45]">
                        <Star className="w-3.5 h-3.5 fill-[#ACD638] text-[#ACD638]" />
                        {featured.rating}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{featured.titulo}</p>
                    <p className="text-[11px] text-slate-600 mt-1">
                      <strong>Especialidades:</strong> {featured.especialidades.join(' · ')}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      <strong>Tipos:</strong> {featured.tiposClase.join(' | ')}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                      <span className="text-xs font-extrabold text-[#1E2B45] tabular-nums">
                        Desde B/. {featured.precioBase.toFixed(2)} / clase
                      </span>
                      <span className="rounded-lg bg-[#ECFCCB] px-2 py-0.5 text-[10px] font-bold text-[#4E7006]">
                        {featured.proximaSlotTexto}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => openBookModal(featured)}
                      className="rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] px-3 py-2 text-xs font-extrabold text-[#16223B] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Reservar clase
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileInstructor(featured)}
                      className="rounded-xl bg-[#F4F6F9] hover:bg-slate-200 px-2.5 py-2 text-xs font-bold text-[#273758] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Info className="w-3.5 h-3.5" />
                      Ver perfil
                    </button>
                  </div>
                </div>
                <div
                  className="w-[42%] -ml-4 relative overflow-hidden bg-[#1D2D4E]"
                  style={{ clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0% 100%)' }}
                >
                  <img
                    src={resolveAvatarPhoto(featured.nombre, featured.avatarSeed, undefined, true)}
                    alt={featured.nombre}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-cover object-top block select-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <h3 className="text-base font-extrabold text-[#1E2B45]">
                Todos los instructores ({filteredInstructors.length})
              </h3>
              {others.map((inst) => (
                <div
                  key={inst.id}
                  className="rounded-2xl bg-white p-3 shadow-sm border border-slate-100 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <PlayerAvatar
                      nombre={inst.nombre}
                      seed={inst.avatarSeed}
                      size="lg"
                      shape="rounded"
                      isInstructor
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-extrabold text-[#1E2B45] truncate">
                          {inst.nombre}
                        </h4>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#1E2B45]">
                          <Star className="w-3 h-3 fill-[#ACD638] text-[#ACD638]" />
                          {inst.rating}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">{inst.titulo}</p>
                      <p className="text-[10.5px] text-slate-600 truncate mt-0.5">
                        {inst.especialidades.join(' · ')}
                      </p>
                      <p className="mt-1 text-[11px] font-extrabold text-[#273758] tabular-nums">
                        Desde B/. {inst.precioBase.toFixed(2)} ·{' '}
                        <span className="font-semibold text-[#5E8210]">{inst.proximaSlotTexto}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openBookModal(inst)}
                      className="rounded-xl bg-[#B6E22E] px-2.5 py-1.5 text-[11px] font-extrabold text-[#16223B] cursor-pointer"
                    >
                      Reservar clase
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileInstructor(inst)}
                      className="rounded-xl bg-[#F4F6F9] px-2.5 py-1.5 text-[11px] font-bold text-[#273758] cursor-pointer"
                    >
                      Ver perfil
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Open Group Classes */}
            <div className="space-y-2">
              <h3 className="text-base font-extrabold text-[#1E2B45]">Clases grupales abiertas</h3>
              {openGroupClasses.map((cl) => {
                const inst = state.instructores.find((i) => i.id === cl.instructorId);
                const sede = state.sedes.find((s) => s.id === cl.sedeId);
                const enrolled = cl.alumnosIds.includes(currentUser.id);
                return (
                  <div
                    key={cl.id}
                    className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlayerAvatar
                        nombre={inst?.nombre || 'Instructor'}
                        seed={inst?.avatarSeed}
                        size="md"
                        shape="rounded"
                        isInstructor
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs font-extrabold text-[#1E2B45] truncate">{cl.titulo}</h4>
                        <p className="text-[11px] text-slate-500 truncate">
                          {inst?.nombre} · {sede?.nombre}
                        </p>
                        <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                          {cl.fecha} · {formatHour12(cl.horaInicio)} · {cl.alumnosIds.length}/{cl.cupoMax} cupos · B/.{' '}
                          {cl.precioPorCupo.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={enrolled}
                      onClick={() => enrollInExistingClass(cl.id)}
                      className={`shrink-0 rounded-xl px-3 py-2 text-xs font-extrabold cursor-pointer ${
                        enrolled ? 'bg-[#273758] text-white' : 'bg-[#B6E22E] text-[#16223B]'
                      }`}
                    >
                      {enrolled ? 'Inscrito' : 'Inscribirme'}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : tab === 'misclases' ? (
          /* Mis clases */
          <div className="space-y-3">
            {myClasses.length === 0 ? (
              <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500">
                Aún no estás inscrito en ninguna clase.
              </div>
            ) : (
              myClasses.map((cl) => {
                const inst = state.instructores.find((i) => i.id === cl.instructorId);
                const sede = state.sedes.find((s) => s.id === cl.sedeId);
                const cancha = state.canchas.find((c) => c.id === cl.canchaId);
                return (
                  <div key={cl.id} className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-2">
                    <div className="flex justify-between items-start gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar
                          nombre={inst?.nombre || 'Instructor'}
                          seed={inst?.avatarSeed}
                          size="md"
                          shape="rounded"
                          isInstructor
                        />
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold text-[#5E8210]">{cl.tipo} · {cl.estado}</span>
                          <h3 className="text-sm font-extrabold text-[#1E2B45] truncate">{cl.titulo}</h3>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#273758] tabular-nums shrink-0">
                        B/. {cl.precioPorCupo.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Instructor: <strong>{inst?.nombre}</strong> · {sede?.nombre} ({cancha?.nombre})
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {cl.fecha} · {formatHour12(cl.horaInicio)} ({cl.duracionMin} min)
                    </p>
                    <p className="text-[11px] text-[#4E7006] flex items-center gap-1 pt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Cancha e instructor bloqueados simultáneamente en agenda
                    </p>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* P09 Academia Digital */
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-[#1E2B45]">
              Academia Digital · Plan de entrenamiento
            </h2>
            {myAcademiaPlans.length === 0 ? (
              <div className="rounded-2xl bg-white p-6 text-center text-xs text-slate-500">
                Tu entrenador aún no asigna un plan en esta sede.
              </div>
            ) : (
              myAcademiaPlans.map((plan) => {
                const inst = state.instructores.find((i) => i.id === plan.instructorId);
                const doneCount = plan.ejercicios.filter((e) => e.completado).length;
                return (
                  <div key={plan.id} className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10.5px] font-extrabold text-[#5E8210] uppercase">
                          {plan.titulo} · {plan.objetivo}
                        </span>
                        <h3 className="text-sm font-extrabold text-[#1E2B45]">
                          Coach {inst?.nombre}
                        </h3>
                      </div>
                      <span className="rounded-lg bg-[#ECFCCB] px-2.5 py-1 text-[11px] font-extrabold text-[#4E7006] tabular-nums">
                        {doneCount}/{plan.ejercicios.length}
                      </span>
                    </div>
                    <p className="rounded-xl bg-[#F4F6F9] p-2.5 text-xs text-slate-600">
                      <strong>Feedback:</strong> {plan.retroalimentacion}
                    </p>
                    <div className="space-y-1.5">
                      {plan.ejercicios.map((ej) => (
                        <button
                          key={ej.id}
                          type="button"
                          onClick={() => toggleDrillCompletion(plan.id, ej.id)}
                          className={`w-full rounded-xl p-2.5 text-left text-xs border flex items-center justify-between cursor-pointer ${
                            ej.completado
                              ? 'border-[#ACD638] bg-[#F7FCEB]'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div>
                            <span className="font-bold text-[#1E2B45] block">{ej.nombre}</span>
                            <span className="text-[10.5px] text-slate-500">
                              Foco: {ej.foco} · {ej.duracionMin} min
                            </span>
                          </div>
                          <span className="text-[11px] font-extrabold text-[#5E8210]">
                            {ej.completado ? '✓ Hecho' : 'Pendiente'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Instructor Profile Modal */}
      {profileInstructor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 space-y-3">
            <div className="flex items-center gap-3">
              <PlayerAvatar
                nombre={profileInstructor.nombre}
                seed={profileInstructor.avatarSeed}
                size="lg"
                isInstructor
              />
              <div>
                <h3 className="text-base font-extrabold text-[#1E2B45]">{profileInstructor.nombre}</h3>
                <p className="text-xs text-slate-500">{profileInstructor.titulo}</p>
                <p className="text-xs font-bold text-[#5E8210]">
                  ★ {profileInstructor.rating} ({profileInstructor.resenasCount} valoraciones)
                </p>
              </div>
            </div>
            <div className="text-xs space-y-1.5 text-slate-600">
              <p><strong>Certificaciones:</strong> {profileInstructor.certificaciones.join(', ')}</p>
              <p><strong>Especialidades:</strong> {profileInstructor.especialidades.join(', ')}</p>
              <p><strong>Tarifa base:</strong> B/. {profileInstructor.precioBase.toFixed(2)} / hora</p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProfileInstructor(null)}
                className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  const inst = profileInstructor;
                  setProfileInstructor(null);
                  openBookModal(inst);
                }}
                className="flex-1 rounded-xl bg-[#B6E22E] py-2.5 text-xs font-extrabold text-[#16223B]"
              >
                Reservar clase
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simultaneous Cross-Availability Class Booking Modal */}
      {selectedInstructor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-[400px] max-h-[88dvh] overflow-y-auto rounded-3xl bg-white p-5 space-y-3.5">
            <div className="flex items-center gap-3">
              <PlayerAvatar
                nombre={selectedInstructor.nombre}
                seed={selectedInstructor.avatarSeed}
                size="md"
                isInstructor
                ringLime
              />
              <div>
                <h3 className="text-base font-extrabold text-[#1E2B45]">
                  Reservar clase con {selectedInstructor.nombre}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Disponibilidad cruzada en tiempo real: se validan y bloquean instructor y cancha juntos.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E2B45] mb-1">Sede autorizada</label>
              <select
                value={bookSedeId}
                onChange={(e) => {
                  const sId = e.target.value;
                  setBookSedeId(sId);
                  const firstCourt = state.canchas.find(
                    (c) => c.sedeId === sId && c.estado === 'Disponible'
                  );
                  setBookCanchaId(firstCourt?.id || '');
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {selectedInstructor.sedesAutorizadas.map((sId) => {
                  const s = state.sedes.find((x) => x.id === sId);
                  return (
                    <option key={sId} value={sId}>
                      {s?.nombre}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">Cancha compatible</label>
                <select
                  value={bookCanchaId}
                  onChange={(e) => setBookCanchaId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  {state.canchas
                    .filter((c) => c.sedeId === bookSedeId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} ({c.estado})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E2B45] mb-1">Tipo de clase</label>
                <select
                  value={bookTipo}
                  onChange={(e) => setBookTipo(e.target.value as ClaseProgramada['tipo'])}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  <option value="Individual">Individual</option>
                  <option value="Pareja">En pareja</option>
                  <option value="Grupal">Grupal</option>
                  <option value="Junior">Junior</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E2B45] mb-1">Fecha</label>
              <select
                value={bookFecha}
                onChange={(e) => setBookFecha(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {DEMO_DATES.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#1E2B45] mb-1.5">
                Horarios disponibles (Instructor + Cancha)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {crossAvailability.map((item) => (
                  <button
                    key={item.slot}
                    type="button"
                    disabled={!item.available}
                    title={item.reason}
                    onClick={() => setBookHora(item.slot)}
                    className={`rounded-xl py-2 text-xs font-bold tabular-nums ${
                      !item.available
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                        : bookHora === item.slot
                          ? 'bg-[#273758] text-white'
                          : 'bg-[#F7FCEB] border border-[#ACD638] text-[#1E2B45]'
                    }`}
                  >
                    {formatHour12(item.slot)}
                  </button>
                ))}
              </div>
            </div>

            {activeBonos.length > 0 && (
              <div className="rounded-xl bg-[#F7FCEB] border border-[#ACD638] p-2.5 space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#1E2B45]">
                  <Ticket className="w-3.5 h-3.5 text-[#5E8210]" />
                  Usar bono de clases disponible (Opcional)
                </label>
                <select
                  value={bookBonoId}
                  onChange={(e) => setBookBonoId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="">Pagar clase normal</option>
                  {activeBonos.map((b) => (
                    <option key={b.id} value={b.id}>
                      Paquete {b.paquete} clases ({b.sesionesTotales - b.sesionesUsadas} restantes)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!bookBonoId && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-[#1E2B45] mb-1">
                    Método de pago directo al instructor
                  </label>
                  <select
                    value={bookMetodo}
                    onChange={(e) => setBookMetodo(e.target.value as PaymentMethod)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E2B45]"
                  >
                    <option value="Transferencia bancaria">Transferencia bancaria (Banco General)</option>
                    <option value="Yappy directo">Yappy directo al instructor</option>
                    <option value="Depósito bancario">Depósito bancario</option>
                    <option value="Pago en recepción">Pago presencial en cancha</option>
                  </select>
                </div>

                <div className="rounded-xl bg-[#F4F6F9] p-3 text-xs space-y-1.5 text-slate-700">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Instructor receptor:</span>
                    <strong className="text-[#1E2B45]">{selectedInstructor.nombre}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Cuenta / Yappy directo:</span>
                    <strong className="font-mono text-[#273758]">+507 6900-1120 / Banco General</strong>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                    <span className="font-bold text-[#1E2B45]">Total clase (60 min):</span>
                    <strong className="text-sm font-extrabold text-[#1E2B45] tabular-nums">
                      B/. {selectedInstructor.precioBase.toFixed(2)}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-[#1E2B45]">
                      Referencia del comprobante <span className="text-rose-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setBookRef(`BG-CL-${Math.floor(100000 + Math.random() * 900000)}`);
                        setBookArchivo('comprobante_clase_demo.pdf');
                      }}
                      className="text-[11px] font-extrabold text-[#5E8210] flex items-center gap-1 underline cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Generar ejemplo
                    </button>
                  </div>
                  <input
                    type="text"
                    value={bookRef}
                    onChange={(e) => setBookRef(e.target.value)}
                    placeholder="Ej. BG-CL-482910 o Ref Yappy 9831"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-[#1E2B45]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1E2B45] mb-1">
                    Adjuntar comprobante (imagen o PDF)
                  </label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setBookArchivo(file.name);
                    }}
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-[#273758] file:text-white cursor-pointer"
                  />
                  {bookArchivo && (
                    <p className="text-[11px] font-bold text-emerald-700 mt-1">
                      ✓ Archivo listo: {bookArchivo}
                    </p>
                  )}
                </div>

                <a
                  href={`https://wa.me/50769001120?text=${encodeURIComponent(
                    `Hola ${selectedInstructor.nombre}, adjunto comprobante de pago para la clase de tenis el ${bookFecha} a las ${formatHour12(bookHora || '10:00')} por B/. ${selectedInstructor.precioBase.toFixed(2)} (Ref: ${bookRef || 'PENDIENTE'}). Quedo atento a la confirmación.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full rounded-xl bg-[#25D366] hover:bg-[#20ba5a] py-2 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Avisar al instructor por WhatsApp</span>
                </a>
              </div>
            )}

            {bookError && <p className="text-xs font-bold text-rose-600">{bookError}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedInstructor(null)}
                className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!bookBonoId && !bookRef.trim()) {
                    setBookError('Ingresa el número de referencia del comprobante.');
                    return;
                  }
                  const res = bookClass({
                    instructorId: selectedInstructor.id,
                    sedeId: bookSedeId,
                    canchaId: bookCanchaId,
                    tipo: bookTipo,
                    fecha: bookFecha,
                    horaInicio: bookHora,
                    duracionMin: 60,
                    metodoPago: bookMetodo,
                    usarBonoId: bookBonoId || undefined,
                  });
                  if (!res.ok) {
                    setBookError(res.error || 'No disponible');
                  } else {
                    setBookBonoId('');
                    setBookRef('');
                    setBookArchivo('');
                    setSelectedInstructor(null);
                    setTab('misclases');
                  }
                }}
                className="flex-1 rounded-xl bg-[#B6E22E] hover:bg-[#ACD638] py-2.5 text-xs font-extrabold text-[#16223B] flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {bookBonoId
                    ? 'Confirmar con bono'
                    : `Enviar comprobante — B/. ${selectedInstructor.precioBase.toFixed(2)}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Coach Application Modal */}
      <InstructorApplicationModal
        isOpen={showApplyModal}
        onClose={() => setShowApplyModal(false)}
      />
    </div>
  );
};
