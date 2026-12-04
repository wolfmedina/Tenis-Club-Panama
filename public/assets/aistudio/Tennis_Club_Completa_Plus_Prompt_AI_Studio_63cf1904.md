# TENNIS CLUB — PROMPT DE AMPLIACIÓN COMPLETA / PLUS

Actúa como arquitecto de producto, diseñador UX/UI y desarrollador full-stack. **Trabaja sobre el prototipo existente de Tennis Club en Google AI Studio (modo Build)**. No generes una landing page, una presentación ni pantallas aisladas. Implementa la ampliación directamente en el proyecto actual y genera una vista previa navegable y operativa.

## Reglas obligatorias de modificación
- Antes de cambiar código, inspecciona estructura, rutas, modelos, componentes, estilo y funcionalidades actuales. Conserva el nombre, logotipo, paleta, navegación, flujos y datos existentes. No reemplaces ni elimines módulos previos. Si hay una función equivalente, amplíala y reutiliza su fuente de datos.
- Guarda un punto de restauración o rama si el entorno lo permite. No sobrescribas un despliegue publicado ni la otra versión. No borres registros, no reinicies bases sin autorización.
- El producto tiene app de jugadores, Manager PC/móvil, instructor y superadministración. Si viven en proyectos separados, implementa lo correspondiente al proyecto abierto y deja contratos/rutas/modelos documentados para el otro; no afirmes que hay sincronización entre proyectos hasta conectarlos.
- Mantén un modelo modular común y configuración de edición `essential` / `plus`. En Essential no añadir pantallas ni dependencias de módulos Plus. En Plus conservar todo Essential y activar también las ampliaciones propias. Las configuraciones comerciales no deben eliminar información.
- Trabaja en español, mobile-first desde 360 px, escritorio y tablet. Mantén identidad actual; solo como fallback usa verde #153D34, #176E57, lima #C5E85C y fondo #F5F7F6, Inter o equivalente. USD y zona America/Panama. Mantén navegación inferior compacta. Incluye estados vacío, carga, error, éxito, accesibilidad, confirmaciones y formularios funcionales.
- No solicites credenciales ni realices pagos, envíos, publicaciones reales o cambios de facturación. Usa datos ficticios, modo demostración visible y reset de datos demo bajo confirmación. No uses IA generativa de pago. Prioriza Cloudflare Free para la infraestructura definitiva. No hagas llamadas a servicios externos en el prototipo.
- No te limites a escribir un plan: modifica el código, ejecuta compilación/pruebas disponibles y corrige errores. Si algo no puede implementarse en este entorno, identifícalo explícitamente como pendiente; no lo presentes como completado.

## Objetivo de esta edición

Construir la versión integral (Plus), que incluye toda la base Essential, los nuevos controles deportivos personales y todos los módulos avanzados propuestos. Los conectores externos futuros se representan como demo o adaptadores, sin costos reales.

## Prioridad de implementación

1. Inspeccionar y preservar el prototipo; revisar cobertura de los módulos base que siguen.
2. Añadir Mi Tennis Club y las funciones E01–E12, integradas al modelo existente.
3. Añadir P01–P22 por bloques: deporte, torneos/academia, comunidad/comercio, configuración.
4. Preparar persistencia central y contratos de módulos; dejar integraciones futuras explícitas.
5. Ejecutar las pruebas y entregar reporte.

## Base obligatoria existente (no reconstruir si ya funciona)

## Plataforma y experiencia del jugador

Conservar íntegramente el alcance anterior. Los siguientes módulos son la base común de las dos versiones.

- **01 · Roles y estructura territorial:** Jugador, administrador de instalación, instructor y superadministrador nacional. Roles secundarios: propietario, recepción, finanzas y mantenimiento. País > provincia > distrito/ciudad > organización > sede > cancha. Soportar organizaciones con varias sedes públicas y privadas, permisos por sede y expansión futura a otras disciplinas.
- **02 · Acceso y perfil:** Registro y acceso demostrativos, ubicación, nivel, categoría Junior / Amateur / Profesional, perfil deportivo, favoritos, preferencias, privacidad, notificaciones e historial. Selector de roles y sedes exclusivamente en modo demo. En producción, autenticación y permisos del servidor.
- **03 · Explorar instalaciones:** Buscar por nombre, ubicación, fecha, precio, superficie, iluminación, tipo de sede y disponibilidad. Ficha con fotos ilustrativas, dirección, servicios, reglamento, horarios, tarifas, valoraciones ficticias y canchas. Lista y mapa ilustrativo opcional.
- **04 · Reservas de canchas:** Calendario por cancha con horarios libres, ocupados y bloqueados; duración, singles/dobles, participantes, desglose del costo y política de cancelación. Bloqueo temporal de 5 minutos en demo; confirmación gratuita o checkout simulado Yappy/tarjeta, éxito o rechazo. Comprobante, código y QR demo.
- **05 · Mis reservas y asistencia:** Próximas, anteriores y canceladas; invitar jugadores, reprogramar, cancelar y consultar comprobantes. Check-in por código/QR demo, asistencia e inasistencia. Notificaciones de confirmación, 24 h y 30 min antes, inicio, 10 min antes de terminar y finalización; avisos de lluvia, cancelación y actividad voluntaria.
- **06 · Lista de espera:** Inscripción por sede, cancha o intervalo, con fecha y alternativas. Al liberarse un turno, avisar y permitir reclamarlo según orden y política configurable; caducidad, sin confirmación ni cobro automático. Mantener separada la espera de cupos de comunidad.

## Comunidad, clases y competencia

El jugador debe poder organizarse con otros socios aunque todavía no haya reservado una cancha.

- **07 · Convocatoria con reserva confirmada:** Crear desde una reserva vigente: fecha, sede, nivel, modalidad, cupos (ej. 2/4), visibilidad, costo compartido si aplica, participantes. Solicitar ingreso, aprobación manual o automática, invitar por enlace demo, abandonar, chat grupal, lista de espera y cierre al completar cupo. Evitar doble cobro. Cancelar convocatoria no cancela la reserva de forma silenciosa.
- **08 · Planificación sin reserva:** Proponer sedes, fechas y horarios; grupos, votación, confirmaciones, quórum y plazo. Antes de alcanzar el quórum no bloquear cancha ni cobrar. Al alcanzarlo, consultar disponibilidad, elegir opción, reservar y vincular partido; ofrecer alternativas si no hay espacio. Vencimiento sin cobro.
- **09 · Comunidad básica:** Buscar partidos por ubicación, nivel, fecha y cupo; amigos, grupos privados y regionales, invitaciones, chat por grupo, reportar y bloquear usuarios. Reputación de asistencia separada del ranking. Menores con tutor, sin chat abierto con adultos ni publicación de datos sensibles.
- **10 · Clases e instructores:** Ficha de instructor con especialidades, experiencia, certificaciones de ejemplo, tarifas, valoraciones y disponibilidad. Clases individuales, pareja, grupales y junior. Verificar disponibilidad cruzada cancha/instructor; bloquear ambos al confirmar. Una cancha por clase grupal y plazas hasta capacidad. Mis clases, asistencia, evaluación, cancelación y pago simulado. Paquetes recurrentes básicos cuando ya existan.
- **11 · Resultados y ranking:** Registrar sets de singles o dobles, amistoso o competitivo; contraparte confirma o disputa y administrador resuelve. Solo resultado competitivo confirmado modifica ranking una vez. Categorías Junior, Amateur y Profesional independientes, verificación simulada de profesional. Ranking por categoría, provincia, club, período y modalidad. Elo interno demo (1500 inicial, K=32 singles, promedio por equipo en dobles); no ranking federativo ni premios económicos.

## Administración y operación

Toda operación de escritorio debe estar disponible también en móvil, con permisos y datos coherentes.

- **12 · Manager: agenda y canchas:** Dashboard con ocupación, reservas, ingresos y agenda diaria/semanal; crear reservas manuales, editar, reprogramar, cancelar, check-in y asistencia. CRUD de sedes/canchas, fotos, horarios, superficie, capacidad, estados y bloqueos de mantenimiento.
- **13 · Tarifas, políticas y clima:** Configurar precios por horarios, días, socios y residentes; gratuidad, duración, anticipación, límites, horarios pico, promociones, reservas recurrentes y cancelación. Públicas no necesariamente gratuitas. Suspender por lluvia, seleccionar reservas afectadas, notificar y reprogramar o iniciar devolución simulada.
- **14 · Finanzas y reportes:** Pagos simulados, cobros presenciales de ejemplo, devoluciones, comprobantes, conciliación, comisiones y CSV. Reportes de ocupación, ingresos, reservas, cancelaciones, inasistencias, demanda, actividad y clases por sede. Diferenciar importe del jugador, ingreso de sede, comisión y devolución.
- **15 · Clientes, personal y academia:** Gestión de socios/clientes, instructores, personal, roles, permisos, incidencias, alumnos, cupos, partidos y disputas. Portal instructor: agenda, disponibilidad, perfil, tarifas, especialidades, canchas autorizadas, asistencia, evaluaciones, alumnos, ingresos demo, cancelaciones y conflictos.
- **16 · Operador nacional:** Dashboard nacional de organizaciones, sedes, canchas públicas/privadas, jugadores, reservas, clases, ocupación, ingresos y comisiones. Alta/edición/suspensión de organizaciones y usuarios, asignación de administradores, verificación simulada, moderación, reclamos, disputas, auditoría, exportación CSV y reglas de clasificación.
- **17 · Configuración comercial base:** Políticas, categorías, ubicaciones, plantillas de avisos, comisiones por reserva y clase, suscripción/licenciamiento de clubes y configuración básica de espacios promocionales. Sin cobros reales ni anuncios intrusivos. USD, español y zona horaria America/Panama.

## Ampliaciones que se deben implementar ahora

## Mi Tennis Club · nuevos módulos Essential

Integrar en el perfil y el inicio del jugador. Aprovechar datos del sistema antes de crear procesos nuevos.

- **E01 · Dashboard y evolución:** Tarjetas calculadas de partidos finalizados confirmados, victorias, derrotas, efectividad (victorias / partidos con resultado válido), horas de juego registradas, posición y ranking interno. Filtro mes/temporada, gráfica mensual y últimos cinco resultados. Separar amistosos y competitivos; no contar reservas canceladas ni inferir tiempo jugado sin registro.
- **E02 · Historial y registro deportivo:** Lista con fecha, sede, superficie, modalidad, participantes, duración opcional, marcador, tipo y estado. Crear partido manual incluso fuera de la plataforma, con nota privada o invitación a validar; externo/no verificado no afecta ranking. Filtros, detalle y edición con auditoría; prevenir duplicados al vincular una reserva.
- **E03 · Mis rivales y parejas:** Ficha de enfrentamiento con partidos, ganados/perdidos y últimos marcadores contra un jugador. Dobles: seleccionar compañero habitual, total de partidos juntos, victorias y porcentaje. No inventar resultados; calcular solo sobre partidos confirmados y explicar cuando no hay datos.
- **E04 · Buscador de compañeros:** Directorio con filtros por nivel, categoría, sede/ubicación, horario disponible y singles/dobles. Perfil deportivo visible según privacidad, disponibilidad declarada, invitar a planificar o a una convocatoria existente. No generar porcentajes de compatibilidad ni publicar contactos privados.
- **E05 · Agenda personal:** Calendario/lista de reservas, partidos, clases y eventos personales; filtros, próximos eventos, avisos internos, exportación ICS o enlace si es viable. Mostrar conflicto de horario; no bloquear cancha por un evento personal.
- **E06 · Objetivos deportivos:** Crear meta semanal o mensual de partidos, horas o entrenamientos, avance calculado desde actividad registrada, editar, pausar o cerrar. Sin recomendaciones médicas ni métricas estimadas presentadas como reales.

## Herramientas personales y uso recurrente

Funciones ligeras de alto valor: no requieren IA generativa, proveedores deportivos ni procesamiento de video.

- **E07 · Mi equipamiento:** Registrar una o varias raquetas, marca/modelo, tipo de cuerda, tensión en lb o kg, fecha de encordado, intervalo de revisión definido por usuario y horas de uso asociadas manualmente. Editar, archivar, aviso interno de revisión. No imponer un plazo universal de cambio.
- **E08 · Logros básicos:** Desbloquear hitos simples de partidos jugados, primera victoria, actividad mensual y metas alcanzadas. Reglas transparentes, cálculo sin duplicados, sin dinero ni premios. Permitir desactivar avisos.
- **E09 · Marcador personal:** Controles grandes para registrar punto por jugador/equipo, 0/15/30/40, deuce, ventaja, games, sets y tie-break configurable. Elegir formato antes del inicio; deshacer último punto, pausar y reanudar. Guardar borrador local; al finalizar ofrecer guardar resultado pendiente de confirmación. No publicarlo en vivo en Essential.
- **E10 · Compartir resultado:** Generar tarjeta con marcador, fecha, modalidad y nombres visibles autorizados; compartir mediante mecanismo nativo del dispositivo o descargar/copiar enlace. WhatsApp mediante acción del usuario, sin envío automático ni publicación de datos de menores.
- **E11 · Avisos y privacidad:** Centro de notificaciones con leído/no leído, preferencias y recordatorios de agenda, lista de espera, equipamiento, logros y metas. Perfil público opcional y controles de visibilidad. En demo se simulan push y mensajes externos; no prometer entrega real.
- **E12 · Navegación integrada:** Conservar inicio, reservas, comunidad, ranking y perfil; agregar accesos rápidos a Mi Tennis Club y marcador. Perfil agrupa Rendimiento, Historial, Rivales, Dobles, Agenda, Objetivos, Equipo y Logros. No saturar navegación inferior ni duplicar registros.

## Ampliaciones exclusivas de la versión completa

## Inteligencia deportiva y experiencia Plus

Amplía las herramientas Essential, conservando los registros y flujos de la base común.

- **P01 · Compatibilidad inteligente:** Algoritmo propio, sin API de IA: nivel 40%, disponibilidad 25%, ubicación/club 15%, modalidad/preferencias 10%, historial de asistencia/participación 10%. Pesos iniciales configurables; filtros obligatorios de elegibilidad, edad/tutor y privacidad, horarios coincidentes. Explicar factores y mostrar datos insuficientes, sin porcentajes ficticios. Permitir invitación, rechazo y bloqueo.
- **P02 · Analítica deportiva avanzada:** Evolución del rating, rendimiento por superficie, modalidad, nivel del rival, sede, temporada, duración, sets y tie-breaks, rachas, actividad y tendencias. Comparativos Head-to-Head, parejas de dobles por efectividad y tamaño de muestra, filtros cruzados, gráficos y exportación. No calcular métricas sin datos reales registrados.
- **P03 · Retos competitivos:** Retar a un jugador/equipo elegible, definir modalidad, reglas, plazo, fecha y sede. Estados enviado, aceptado, rechazado, vencido, programado, finalizado y disputado. Reservar según disponibilidad y confirmar resultado con contraparte. Puntuar solo retos competitivos elegibles, una vez.
- **P04 · Marcador en vivo:** Extender marcador personal con enlace de solo lectura, permisos del anotador, eventos de puntos ordenados, reconexión, pausa, corrección y sincronización. En demo usar estado compartido; en producción servidor y actualización por intervalo o canal en tiempo real sujeto a cuotas. Publicación voluntaria, enlaces revocables y acceso restringido para menores.
- **P05 · Gamificación avanzada:** Insignias, hitos, rachas, desafíos de actividad, objetivos por temporada, colecciones y clasificaciones de participación separadas de ranking deportivo. Reglas visibles y deduplicación; no convertir logros en dinero ni incentivos de juego problemáticos.
- **P06 · Agenda y equipamiento Plus:** Disponibilidad recurrente, recordatorios configurables, propuestas de horarios, gestión de torneos y clases recurrentes. Equipamiento ampliado: cuerdas, tensión, calzado, superficie, uso por sesión, historial de mantenimiento y costos opcionales; alertas según intervalos personales.

## Torneos, ligas y entrenamiento

El sistema debe cubrir la vida competitiva y formativa del tenista más allá de las reservas.

- **P07 · Torneos y competencias:** Crear evento por categoría/nivel, singles/dobles, sede, fechas, cupos, reglas, tarifa demo e inscripción. Lista de espera, elegibilidad, cabezas de serie y sorteo. Formatos eliminación directa, grupos y grupos + eliminación. Cuadros, calendario por cancha, resultados, desempates, avance automático y clasificación. Administrador publica, reprograma y resuelve disputas; impedir doble inscripción y conflictos.
- **P08 · Ligas internas, Ladder e interclubes:** Temporadas, divisiones, fixtures y tablas; configurar retos válidos, ventanas de respuesta, posiciones y ascensos/descensos. Resultados confirmados actualizan una vez. Interclubes con equipos, elegibilidad y sedes; distinguir Ladder, ranking Elo y puntos de torneo.
- **P09 · Academia digital:** Programas por nivel, objetivos, ejercicios, rutinas, calendario, contenidos propios y evaluaciones. Instructor asigna prácticas, registra asistencia y progreso y escribe retroalimentación. Jugador consulta plan, historial, metas y completitud. Videos mediante enlaces autorizados o demo; no almacenar video masivo en la fase gratuita.
- **P10 · Tennis Coach:** Asistente inicial basado en reglas y datos: resumen del mes, sugerencia de compañero, objetivo semanal, ejercicio de saque, respuesta a patrones de tie-break cuando hay muestra suficiente. Biblioteca editable, explicar por qué recomienda algo y reconocer ausencia de datos. No es IA generativa real en esta etapa. Diseñar adaptador futuro para IA opcional, sin credenciales ni consumo de APIs pagas.
- **P11 · Centro de actualidad:** Calendario de ATP, WTA, Grand Slams, torneos nacionales y locales; noticias mediante contenido editorial propio y enlaces oficiales, reglas del tenis, jugadores favoritos, calendario personal. Mostrar fecha y fuente de cada contenido; datos profesionales ficticios claramente identificados en demo. Sin scraping, feeds de pago ni resultados profesionales en tiempo real por ahora.

## Comunidad avanzada y ecosistema comercial

Módulos independientes que amplían el potencial de monetización de clubes y patrocinadores.

- **P12 · Comunidad avanzada:** Feed deportivo, publicaciones, fotografías de ejemplo, resultados compartidos, comentarios, reacciones, seguidores, grupos privados, conversaciones entre usuarios autorizados, reportes, bloqueo y moderación. Preferencias y visibilidad por publicación; restricciones estrictas para menores. Aplicar límites de carga y texto.
- **P13 · Membresías e invitados:** Planes individuales/familiares, vigencias, renovación simulada, dependientes/tutores, invitados y pases, beneficios, límites y tarifas diferenciadas. Estado activo/vencido/suspendido, historial y verificación al reservar. Bonos de clases de 5/10/20 sesiones, saldo, consumo y devolución según política.
- **P14 · Monedero y fidelización:** Libro de movimientos de créditos y consumos simulados, saldo calculado, recargas, ajustes y reversos auditados; nunca dinero real en demo. Puntos de fidelidad independientes, reglas de acumulación, canje de beneficios, vigencia y prevención de doble uso. Sin transferencias monetarias reales.
- **P15 · Marketplace y tienda:** Anuncios de compra/venta/intercambio entre socios, raquetas, calzado y accesorios; fotos demo, búsqueda, estado, favoritos, contacto dentro de la plataforma, moderación y reportes. Tienda del club con catálogo, variantes, stock y carrito, pedidos/pagos simulados. No publicar teléfonos o datos privados por defecto.
- **P16 · Servicios complementarios:** Menú de restaurante/cafetería, pedidos demo, alquiler de raquetas, máquinas lanzapelotas y accesorios con disponibilidad por horario, inventario y entrega/devolución. Evitar dobles asignaciones. Convenios comerciales con beneficios, vigencia y reglas de uso.
- **P17 · Patrocinadores:** Administración de campañas, espacios, vigencia, club/categoría objetivo, frecuencia, creatividad, enlaces y métricas de exposición/clic agregadas. Sin perfiles publicitarios de menores ni datos personales entregados a patrocinadores. Avisos identificados y no intrusivos.

## Gestión modular, integraciones y evolución

Construir una base única. Plus activa todo lo anterior; los servicios de pago o de terceros quedan como adaptadores opcionales.

- **P18 · Configurador por organización:** Superadministrador define planes Essential y Plus, activa/desactiva módulos por organización/sede, conserva datos al desactivar y controla dependencias (p. ej., torneos requieren partidos/resultados). Aplicar reglas en navegación, rutas y API, no solo ocultar menú. Registrar cambios, permisos y auditoría.
- **P19 · Multiempresa ampliada:** Mantener la capacidad multisede ya prevista en Essential. En Plus ampliar identidad visual por organización, configuración comercial, indicadores consolidados, comparativos de sedes, reportes y coordinación interclubes. Separar datos de cada organización y permitir actividad pública solo cuando sea autorizada.
- **P20 · Integraciones preparadas:** Crear interfaces para notificaciones push, correo, proveedores de pago, calendarios, feeds deportivos oficiales, relojes deportivos, video/análisis de técnica e IA generativa. En el prototipo mostrar estados demo, vistas de ejemplo o ajustes deshabilitados con etiqueta clara. No afirmar que están conectadas, ni activar facturación, ni pedir claves. Activación real solo con evaluación y aprobación posterior.
- **P21 · Gestión ampliada de Manager e instructores:** Incluir paneles operativos para torneos, retos, ligas, academia, membresías, monedero, tienda, marketplace, alquileres, pedidos, campañas y moderación; vistas PC/móvil con permisos. Instructor gestiona planes, ejercicios y evaluaciones; superadministrador consulta métricas consolidadas, incidencias, módulos y auditoría.
- **P22 · Experiencia visual:** Mantener diseño, marca, logotipo, rutas y componentes del prototipo actual. Añadir gráficos claros, agenda, brackets, tarjetas, estados y filtros. No rediseñar la aplicación desde cero. Menús agrupados por uso, no decenas de iconos principales.

## Requisitos técnicos

## Arquitectura, datos y reglas comunes

Prototipo funcional primero; producción gratuita inicialmente, con límites controlados y servicios externos opcionales.

- **Prototipo de AI Studio:** Inspeccionar proyecto antes de editar; preservar componentes, rutas, datos y funciones. React/TypeScript si ya se utiliza; no migrar innecesariamente. Usar estado compartido persistente y datos ficticios; si existe backend conservarlo. Un cambio en jugador debe reflejarse en Manager e instructor. Selector de roles y reinicio solo en demo. No simular sincronización real entre dispositivos si no hay backend.
- **Cloudflare Free:** Preparar despliegue estático en Pages (o activos estáticos de Workers), API en Workers, D1 como base central y KV opcional para caché/configuración no transaccional. Turnstile donde aporte protección. GitHub Free y PWA instalable si procede. No activar plan de pago, R2 ni servicios con facturación sin autorización; usar recursos estáticos para imágenes demo. Verificar cuotas oficiales al desplegar, limitar peticiones, paginar y evitar polling excesivo. No garantizar costo cero fuera de cuotas.
- **Persistencia y modelo de datos:** Entidades base: Usuario, PerfilDeportivo, Tutor, Organización, Sede, Cancha, Horario, Bloqueo, Reserva, Participante, Pago, Devolución, Convocatoria, Grupo, Votación, Mensaje, Instructor, Disponibilidad, Clase, Inscripción, Partido, Resultado, Ranking, Notificación, Incidencia y Auditoría. Añadir DisponibilidadJugador, EsperaCancha, Objetivo, Equipamiento, UsoEquipo, Logro, Marcador, EventoPunto y EventoPersonal. IDs, tenant, relaciones, timestamps, estados e índices; migraciones no destructivas.
- **Integridad transaccional:** Reservas: temporal, confirmada, en curso, finalizada, cancelada, vencida, no asistió. Pago: pendiente, aprobado, rechazado, devolución pendiente, devuelto. Cancha: libre, reservada, en uso, bloqueada, mantenimiento. Convocatoria: abierta, completa, cerrada, cancelada. Planificación: abierta, quórum alcanzado, reservada, vencida, cancelada. Clase: abierta, completa, cancelada, finalizada. Resultado: pendiente, confirmado, disputado. Validar solapes de cancha e instructor en servidor con operación atómica; reprogramar sin perder turno anterior hasta confirmar; idempotencia de resultados, pagos y puntos.
- **Seguridad y entrega:** Autorización por rol y organización en servidor, sesiones seguras, validación de entradas, límites de peticiones, auditoría, privacidad de menores, exportación y copias de seguridad. Separar entornos demo/producción, variables de entorno sin secretos en frontend, accesibilidad y estados de carga/error/vacío. Incluir documentación de configuración, migraciones, pruebas y costos/límites pendientes.

## Modelo de datos adicional Plus

Extender sin duplicar las entidades de Essential.

- **Entidades deportivas:** PreferenciaCompatibilidad, Reto, Torneo, CategoríaTorneo, InscripciónTorneo, Llave, PartidoTorneo, Liga, Temporada, División, Equipo, Fixture, TablaPosiciones, PlanEntrenamiento, Ejercicio, Evaluación, RecomendaciónCoach, ContenidoEditorial, FavoritoProfesional. El Partido/Resultado base es la fuente de verdad; enlazar eventos competitivos al mismo registro.
- **Entidades comerciales y comunidad:** Publicación, Comentario, Reacción, Seguimiento, Moderación, Membresía, Plan, Dependiente, Invitado, BonoClase, MovimientoCrédito, MovimientoPuntos, Beneficio, Canje, AnuncioMarketplace, Producto, Inventario, Pedido, Alquiler, Convenio, Patrocinador, Campaña, MétricaAgregada, PlanComercial, Módulo, ActivaciónMódulo. Guardar trazabilidad y controlar permisos de lectura/escritura.
- **Procesos críticos:** Confirmaciones idempotentes, inscripciones con cupo, generación de llaves sin duplicar participantes, cambios de posición reproducibles, transacciones de saldo y stock auditadas, reserva de recursos de alquiler, estados de pedidos y vigencia de membresías. Asegurar que un módulo desactivado no permita operar mediante URL directa ni API.
- **Límites de prototipado:** Representar pagos, QR, clima, push, feeds ATP/WTA, video e integraciones con datos ficticios. Los módulos propios deben ser navegables y operativos sobre estado demo; los conectores futuros son solo interfaces y demostraciones etiquetadas. No certificar seguridad, concurrencia real, entrega externa, pagos ni disponibilidad de infraestructura antes de pruebas.

## Datos demo y pruebas

Reutiliza datos existentes o crea sedes ficticias Centro Público Demo (Panamá), Club Demo Costa Verde, Club Demo David y Centro Demo Colón; 2–4 canchas por sede, 4 instructores, adultos y junior con tutor, tarifas demo $0/$12/$20, resultados confirmados/pendientes/disputados, dobles y horarios variados. Añade torneo de 8 jugadores, liga, Ladder, retos, academia, productos, membresías, pedidos, alquileres y campañas ficticias. Los indicadores deben derivarse del estado, no de valores estáticos.

- **A01 · Reserva y Manager:** Reservar cancha gratuita y de pago simulado, ver ambas en Manager, rechazar solapes, bloquear cancha desde móvil, reprogramar y cancelar sin inconsistencias.
- **A02 · Comunidad y clases:** Completar convocatoria 2/4 y cerrar cupo; planificar otro partido por votos sin bloquear ni pagar hasta reservar. Reservar clase y comprobar disponibilidad cruzada, cupo y reflejo en ambos portales.
- **A03 · Resultado y estadísticas:** Registrar, disputar y resolver resultado; ranking cambia una vez al confirmar un competitivo. Amistoso no altera rating. Dashboard, historial, rivales y dobles se recalculan; externo no verificado no altera ranking.
- **A04 · Herramientas personales:** Filtrar compañeros e invitar; crear meta y registrar actividad; guardar equipamiento y aviso; completar marcador con deuce y tie-break, deshacer punto, reanudar y registrar resultado; compartir tarjeta sin exponer datos restringidos.
- **A05 · Operación y continuidad:** Suspender por lluvia, notificar, simular devolución y actualizar indicadores; liberar cancha y activar aviso de lista de espera. Cambiar sede y comprobar aislamiento, recargar y conservar estado demo, probar reinicio, móvil desde 360 px y escritorio; comprobar todos los enlaces, formularios y permisos demo.
- **A06 · Compatibilidad y retos:** Filtrar elegibles, explicar score, invitar y aceptar reto; reservar sin conflicto, confirmar resultado y evitar doble puntuación.
- **A07 · Competencia y marcador:** Inscribir participantes, llenar cupos, generar cuadro y avanzar ganador; probar liga/Ladder e interclubes. Compartir marcador en vivo demo, restringir lector, deshacer y guardar resultado coherente.
- **A08 · Academia y contenido:** Instructor asigna rutina, alumno completa, progreso se actualiza; Tennis Coach explica regla y reconoce datos insuficientes. Contenido editorial muestra fecha/fuente y conectores futuros están etiquetados.
- **A09 · Comercio y comunidad:** Activar membresía demo, reservar con beneficio, consumir bono, canjear puntos sin duplicar; crear pedido y alquiler sin stock negativo ni solape; publicar anuncio y moderarlo; registrar campaña y métricas agregadas.
- **A10 · Módulos y regresión:** Desactivar marketplace en una organización, impedir ruta/API y conservar registros; reactivar sin perderlos. Comprobar rol, tenant, navegación móvil/PC, regresión A01-A05 y ausencia de APIs pagas o cobros reales.

## Entrega obligatoria

- Vista previa funcional con navegación completa, componentes reutilizados y acciones que actualicen estado compartido.
- Código compilable, listado de archivos modificados, módulos nuevos/reutilizados, cambios de datos y pruebas realizadas (resultado real de cada prueba).
- README con configuración demo, preparación para Cloudflare, variables de entorno sin secretos y límites o bloqueos identificados.
- No declares implementado un servicio externo ni una prueba que no ejecutaste. No publiques producción sin autorización.
- Si el entorno obliga a iterar, conserva lo ya funcional, prioriza los módulos operativos y enumera pendientes concretos.
