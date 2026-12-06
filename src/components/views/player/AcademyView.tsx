import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  FileText,
  HelpCircle,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { HeaderBar } from '../../HeaderBar';
import { VideoAccessButton } from '../../VideoAccessButton';

interface AcademyViewProps {
  onBack: () => void;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onOpenChat: () => void;
}

interface Lesson {
  id: string;
  titulo: string;
  duracionMin: number;
  objetivo: string;
  explicacion: string;
  pasos: string[];
  erroresFrecuentes: string[];
  practica: string;
  seguridad: string;
}

interface Course {
  id: string;
  titulo: string;
  nivel: 'Principiante' | 'Intermedio' | 'Avanzado';
  categoria: string;
  descripcion: string;
  lecciones: Lesson[];
}

const ACADEMY_COURSES: Course[] = [
  {
    id: 'c_fundamentos',
    titulo: '1. Fundamentos y Reglas del Tenis',
    nivel: 'Principiante',
    categoria: 'Reglas y Puntuación',
    descripcion: 'Aprende el sistema de puntuación, conteo de sets, tie-break y normas básicas de comportamiento en cancha.',
    lecciones: [
      {
        id: 'l_punt_1',
        titulo: 'Sistema de Puntuación (15, 30, 40, Deuce)',
        duracionMin: 8,
        objetivo: 'Comprender cómo se estructuran los puntos, juegos y sets en un partido reglamentario.',
        explicacion: 'El tenis se juega por puntos que suman 15, 30, 40 y juego. Al llegar a 40-40 se produce el Deuce (empate), donde se requiere ganar dos puntos consecutivos.',
        pasos: [
          'El marcador del servidor siempre se anuncia primero.',
          'Primer punto: 15-0, segundo: 30-0, tercero: 40-0.',
          'En Deuce, ventaja significa que el jugador necesita un punto más para ganar el juego.',
        ],
        erroresFrecuentes: ['Confundir el orden del marcador al servir.', 'Olvidar el cambio de lado en juegos impares.'],
        practica: 'Practica cantando el marcador en voz alta antes de cada servicio en tus partidos amistosos.',
        seguridad: 'Mantén la deportividad y respeta las decisiones de los oponentes en partidos sin juez.',
      },
      {
        id: 'l_punt_2',
        titulo: 'El Tie-Break de 7 Puntos',
        duracionMin: 10,
        objetivo: 'Dominar la regla del desempate cuando el marcador llega a 6-6 en games.',
        explicacion: 'El tie-break se disputa al mejor de 7 puntos (ganando por 2 de diferencia). El primer jugador saca 1 punto, luego el rival saca 2, y así sucesivamente cambiando de lado cada 6 puntos.',
        pasos: [
          'Inicia con 6-6 en juegos.',
          'El jugador cuyo turno sea servir realiza el primer saque desde el lado derecho.',
          'Cambio de cancha cada 6 puntos jugados.',
        ],
        erroresFrecuentes: ['Equivocarse en el turno de saque.', 'No cambiar de lado en el múltiplo de 6.'],
        practica: 'Simula un mini tie-break de 7 puntos al finalizar tu sesión de entrenamiento.',
        seguridad: 'Hidrátate bien durante el desempate ya que la intensidad física aumenta.',
      },
    ],
  },
  {
    id: 'c_tecnica_base',
    titulo: '2. Agarres y Postura Base',
    nivel: 'Principiante',
    categoria: 'Técnica',
    descripcion: 'Domina la empuñadura Continental y Eastern, la postura de espera y la preparación temprana.',
    lecciones: [
      {
        id: 'l_grip_1',
        titulo: 'Empuñadura y Posición de Espera',
        duracionMin: 12,
        objetivo: 'Establecer una base biomecánica sólida antes de golpear la pelota.',
        explicacion: 'La empuñadura correcta permite controlar el ángulo de la raqueta. La postura de espera con split-step maximiza la capacidad de reacción.',
        pasos: [
          'Coloca la mano sobre el mango usando la referencia de los nudillos.',
          'Mantén las rodillas flexionadas y el peso en la parte delantera de los pies.',
          'Realiza un pequeño salto (split-step) justo cuando el rival golpea.',
        ],
        erroresFrecuentes: ['Estar completamente estático esperando la pelota.', 'Empuñadura demasiado cerrada.'],
        practica: 'Practica 50 repeticiones de split-step frente a una pared sin raqueta.',
        seguridad: 'Evita la tensión excesiva en el antebrazo para prevenir lesiones.',
      },
    ],
  },
  {
    id: 'c_saque',
    titulo: '3. Saque y Devolución Progresiva',
    nivel: 'Intermedio',
    categoria: 'Saque',
    descripcion: 'Construye un servicio consistente con lanzamiento preciso, posición de trofeo y terminación fluida.',
    lecciones: [
      {
        id: 'l_saque_1',
        titulo: 'Lanzamiento de Bola y Posición de Trofeo',
        duracionMin: 15,
        objetivo: 'Lograr un lanzamiento de pelota uniforme a la altura óptima de impacto.',
        explicacion: 'El lanzamiento (toss) es el 70% de un buen saque. La posición de trofeo acumula energía elástica antes de la aceleración hacia la bola.',
        pasos: [
          'Sostén la pelota con la yema de los dedos y eleva el brazo estirado.',
          'Suelta la pelota a la altura de los ojos, sin doblar la muñeca.',
          'Adopta la postura de trofeo con el codo apuntando hacia arriba y raqueta en la espalda.',
        ],
        erroresFrecuentes: ['Lanzar la pelota muy baja o detrás de la cabeza.', 'Doblar el brazo al soltar.'],
        practica: 'Practica soltar la pelota y dejarla caer sobre un cono en el suelo sin atraparla (5 series de 10).',
        seguridad: 'Calienta el hombro y manguito rotador antes de practicar saques completos.',
      },
    ],
  },
  {
    id: 'c_estrategia',
    titulo: '4. Estrategia en Singles y Dobles',
    nivel: 'Avanzado',
    categoria: 'Táctica',
    descripcion: 'Tácticas de cancha cruzada, control de profundidad, juego en la red y cobertura en pareja de dobles.',
    lecciones: [
      {
        id: 'l_tac_1',
        titulo: 'Geometría de Cancha y Margen de Error',
        duracionMin: 14,
        objetivo: 'Jugar por la zona más baja de la red y mantener tiros cruzados de alta seguridad.',
        explicacion: 'La red es más baja en el centro y la distancia diagonal es mayor, lo que permite mayor margen de error en los golpes cruzados.',
        pasos: [
          'Prioriza golpes cruzados durante intercambios neutrales.',
          'Busca profundidad antes que potencia desmedida.',
          'Sube a la red únicamente cuando el tiro previo obligue a una devolución corta.',
        ],
        erroresFrecuentes: ['Intentar tiros paralelos desde el fondo de cancha en situaciones defensivas.'],
        practica: 'Juega un partido de práctica donde solo valgan los puntos cruzados.',
        seguridad: 'Comunícate constantemente con tu pareja en dobles para evitar choques en la red.',
      },
    ],
  },
];

export const AcademyView: React.FC<AcademyViewProps> = ({
  onBack,
  onOpenMenu,
  onOpenNotifications,
  onOpenChat,
}) => {
  const { currentUser, showToast } = useApp();
  const [selectedNivel, setSelectedNivel] = useState<'Todos' | 'Principiante' | 'Intermedio' | 'Avanzado'>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<Record<string, boolean>>({});

  const filteredCourses = ACADEMY_COURSES.filter((c) => {
    if (selectedNivel !== 'Todos' && c.nivel !== selectedNivel) return false;
    if (searchQuery.trim() && !c.titulo.toLowerCase().includes(searchQuery.toLowerCase()) && !c.descripcion.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  const totalLessonsCount = ACADEMY_COURSES.reduce((acc, c) => acc + c.lecciones.length, 0);
  const completedCount = Object.values(completedLessons).filter(Boolean).length;
  const progressPct = Math.round((completedCount / totalLessonsCount) * 100);

  const toggleComplete = (lessonId: string) => {
    setCompletedLessons((prev) => {
      const next = { ...prev, [lessonId]: !prev[lessonId] };
      showToast(next[lessonId] ? 'Lección marcada como completada' : 'Lección pendiente');
      return next;
    });
  };

  return (
    <div className="flex flex-col min-h-full bg-[#F4F6F9]">
      <HeaderBar
        variant="lines"
        onBack={activeLesson ? () => setActiveLesson(null) : activeCourse ? () => setActiveCourse(null) : onBack}
        onOpenMenu={onOpenMenu}
        onOpenNotifications={onOpenNotifications}
        onOpenChat={onOpenChat}
      >
        <div className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-white">Academia Digital</h1>
              <p className="text-xs text-white/80">
                Escuela de tenis ilustrada · Rutas y lecciones por nivel
              </p>
              <div className="mt-1.5">
                <VideoAccessButton locationId="academia_digital" variant="dark-header" />
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 px-3 py-1.5 text-right">
              <span className="block text-[10px] font-bold text-[#B6E22E] uppercase">Progreso</span>
              <span className="text-sm font-extrabold text-white tabular-nums">{progressPct}%</span>
            </div>
          </div>
        </div>
      </HeaderBar>

      <div className="flex-1 p-4 space-y-4 pb-8">
        {activeLesson ? (
          // LESSON DETAIL VIEW
          <div className="space-y-4">
            <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-100 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-[#EEF2F6] px-2.5 py-1 font-bold text-[#273758]">
                  Lección interactiva
                </span>
                <span className="text-slate-400 flex items-center gap-1 font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  {activeLesson.duracionMin} min lectura
                </span>
              </div>
              <h2 className="text-base font-extrabold text-[#1E2B45]">{activeLesson.titulo}</h2>
              <div className="rounded-2xl bg-[#F7FCEB] border border-[#ACD638]/40 p-3 text-xs text-[#16223B] space-y-1">
                <span className="font-extrabold text-[#5E8210] block">Objetivo pedagógico</span>
                <p>{activeLesson.objetivo}</p>
              </div>

              {/* Schematic SVG Illustration */}
              <div className="rounded-2xl bg-[#16223B] p-4 text-white text-center space-y-2">
                <div className="h-28 rounded-xl bg-[#273758] flex items-center justify-center relative overflow-hidden border border-white/10">
                  <div className="absolute inset-x-0 top-1/2 h-0.5 bg-[#B6E22E]" />
                  <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/40" />
                  <div className="w-6 h-6 rounded-full bg-[#B6E22E] shadow-lg flex items-center justify-center text-[10px] font-black text-[#16223B] animate-pulse">
                    🎾
                  </div>
                </div>
                <p className="text-[10.5px] text-white/70">Esquema táctico y biomecánico original Tennis Club</p>
              </div>

              <div className="space-y-2 text-xs text-slate-700">
                <p className="font-semibold">{activeLesson.explicacion}</p>
                <div className="space-y-1.5 pt-2">
                  <span className="font-extrabold text-[#1E2B45] block">Pasos clave:</span>
                  {activeLesson.pasos.map((p, idx) => (
                    <div key={idx} className="flex items-start gap-2 bg-[#F4F6F9] rounded-xl p-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#273758] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-slate-700">{p}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 pt-2">
                  <span className="font-extrabold text-rose-700 block">Errores frecuentes a evitar:</span>
                  <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
                    {activeLesson.erroresFrecuentes.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-[#EEF2F6] p-3 space-y-1">
                  <span className="font-extrabold text-[#273758] block">Práctica recomendada en cancha:</span>
                  <p className="text-slate-600">{activeLesson.practica}</p>
                </div>

                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 space-y-1 text-amber-900">
                  <span className="font-extrabold block">Seguridad y salud:</span>
                  <p>{activeLesson.seguridad}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleComplete(activeLesson.id)}
                className={`w-full rounded-2xl py-3 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer ${
                  completedLessons[activeLesson.id]
                    ? 'bg-[#ACD638] text-[#16223B]'
                    : 'bg-[#273758] text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {completedLessons[activeLesson.id] ? 'Lección completada ✓' : 'Marcar lección como completada'}
              </button>
            </div>
          </div>
        ) : activeCourse ? (
          // COURSE DETAIL VIEW
          <div className="space-y-4">
            <div className="rounded-3xl bg-white p-5 shadow-sm border border-slate-100 space-y-3">
              <span className="rounded-full bg-[#B6E22E]/20 text-[#5E8210] px-3 py-1 text-[11px] font-extrabold">
                {activeCourse.nivel} · {activeCourse.categoria}
              </span>
              <h2 className="text-lg font-extrabold text-[#1E2B45]">{activeCourse.titulo}</h2>
              <p className="text-xs text-slate-600">{activeCourse.descripcion}</p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold text-[#1E2B45] uppercase tracking-wider px-1">
                Lecciones del curso ({activeCourse.lecciones.length})
              </h3>
              {activeCourse.lecciones.map((l, idx) => {
                const done = completedLessons[l.id];
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setActiveLesson(l)}
                    className="w-full rounded-2xl bg-white p-4 shadow-sm border border-slate-100 text-left flex items-center justify-between gap-3 hover:border-[#ACD638] transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 ${
                          done ? 'bg-[#ACD638] text-[#16223B]' : 'bg-[#F4F6F9] text-[#273758]'
                        }`}
                      >
                        {done ? '✓' : `#${idx + 1}`}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#1E2B45] truncate">{l.titulo}</p>
                        <p className="text-[11px] text-slate-500 truncate">{l.objetivo}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          // MAIN CATALOG VIEW
          <div className="space-y-4">
            {/* Search & Level filters */}
            <div className="rounded-2xl bg-white p-3.5 shadow-sm border border-slate-100 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar cursos, saques, táctica, reglas..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F4F6F9] pl-9 pr-3 py-2 text-xs font-semibold"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-1">
                {(['Todos', 'Principiante', 'Intermedio', 'Avanzado'] as const).map((niv) => (
                  <button
                    key={niv}
                    type="button"
                    onClick={() => setSelectedNivel(niv)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                      selectedNivel === niv
                        ? 'bg-[#273758] text-white border-[#273758]'
                        : 'bg-[#F4F6F9] text-slate-600 border-slate-200'
                    }`}
                  >
                    {niv}
                  </button>
                ))}
              </div>
            </div>

            {/* Courses List */}
            <div className="space-y-3">
              {filteredCourses.length === 0 ? (
                <div className="rounded-2xl bg-white p-6 text-center text-xs text-slate-500 border border-slate-100">
                  No se encontraron cursos con los filtros seleccionados.
                </div>
              ) : (
                filteredCourses.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setActiveCourse(c)}
                    className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-2.5 cursor-pointer hover:border-[#ACD638] transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#F7FCEB] text-[#5E8210] px-2.5 py-0.5 text-[10px] font-extrabold">
                        {c.nivel} · {c.categoria}
                      </span>
                      <span className="text-[10.5px] font-bold text-slate-400">
                        {c.lecciones.length} lecciones
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#1E2B45]">{c.titulo}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{c.descripcion}</p>
                    <div className="pt-2 flex items-center justify-between text-xs font-extrabold text-[#273758]">
                      <span>Continuar aprendiendo</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
