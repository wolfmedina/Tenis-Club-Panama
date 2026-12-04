# Tenis Club Panamá — Plataforma Base + Essential + Plus

Aplicación web móvil vertical (`max-w-[480px]`) y PWA offline-ready para reserva pagada de canchas públicas y privadas en Panamá, gestión de clases, comunidad deportiva, ranking Elo, analítica personal **Mi Tennis Club**, torneos/ligas, tienda, monedero y configuración modular **Essential / Plus**.

> **Nota de estado actual:** Esta versión es un prototipo funcional 100 % navegable en navegador con persistencia local (`localStorage` clave `tenis_club_panama_state_v4`), datos de demostración y adaptadores externos tipados en modo demo (`src/integrations/contracts.ts`).

---

## Roles y cuentas de demostración

Puedes cambiar instantáneamente de perfil desde la pantalla de ingreso o desde el menú lateral (**Cambiar rol**):

- **Jugador (`u_carlos`)**: Julio Solórzano (`julio.solorzano@tenisclub.pa`) — categoría Amateur, nivel Intermedio, Elo `1624`.
- **Administrador de Club (`u_admin`)**: Administrador multi-sede para gestión de tarifas, reservas, bloqueos, clases, torneos, tienda, cafetería, alquileres y moderación.
- **Instructor (`u_inst_carlos`)**: Carlos Méndez — agenda de clases, asistencia y planes de **Academia Digital**.
- **Superadmin (`u_super`)**: Gobierno de organizaciones, activación granular de módulos **Essential / Plus** (`P18`), comparativa multi-sede (`P19`), patrocinios (`P17`) y estado de integraciones (`P20`).

Si necesitas restaurar los datos iniciales, utiliza **Restablecer datos demo** dentro de las vistas de administración o limpia la clave `tenis_club_panama_state_v4` del `localStorage`.

---

## Matriz modular Essential vs. Plus (`P18`)

Un único código base soporta ambas ediciones por organización (`Organizacion.planEdicion` + `modulosHabilitados`):

| Módulo (`AppModuleId`) | Edición | Capacidad principal |
| :--- | :--- | :--- |
| `partidos_ranking` | Essential | Resultados, confirmación rival/admin, ranking Elo por categoría |
| `comunidad_basica` | Essential | Partidos abiertos, cupos, planificación grupal sin reserva previa |
| `clases` | Essential | Instructores verificados, clases grupales/privadas y asistencia |
| `mi_club` | Essential | Analítica base, historial filtrable, H2H/dobles, agenda `.ics`, metas, equipamiento |
| `marcador_personal` | Essential | Marcador juego/set/tie-break con deshacer y tarjeta compartible |
| `lista_espera` | Essential | Lista de espera por sede/horario y reclamo cuando se libera un turno |
| `compatibilidad` | Plus | Emparejamiento por nivel, horarios, sede y privacidad (excluye bloqueos y menores) |
| `analitica` | Plus | Series mensuales, efectividad por superficie/modalidad y tie-breaks |
| `retos` | Plus | Retos directos 1v1 con reglas y conversión a reserva |
| `marcador_vivo` | Plus | Marcador en vivo demo con token y control de menores |
| `gamificacion` | Plus | Logros ampliados y recompensas |
| `torneos` | Plus | Cuadros de eliminación directa (4/8 jugadores) con avance automático |
| `ligas` | Plus | Tablas de liga, ladder e interclubes |
| `academia` | Plus | Planes de entrenamiento por alumno, ejercicios y feedback del instructor |
| `tennis_coach` | Plus | Recomendaciones deterministas basadas en reglas sobre datos reales del usuario |
| `actualidad` | Plus | Centro de noticias ATP/WTA/Grand Slam/Nacional con aviso de contenido demo |
| `comunidad_plus` | Plus | Muro social del club, visibilidad, seguidores, comentarios (bloqueados en menores) y reportes |
| `membresias` | Plus | Planes mensuales/familiares (descuento automático en reservas) y bonos de clases |
| `monedero` | Plus | Saldo demo para pagos en checkout, puntos de fidelidad y canje de cupones |
| `marketplace` | Plus | Compra/venta entre jugadores con moderación + tienda del club con inventario |
| `servicios_club` | Plus | Alquiler de raquetas/máquinas con stock por franja, cafetería y convenios |
| `patrocinios` | Plus | Banners no intrusivos en Home excluidos automáticamente para cuentas menores |

Los cambios de módulos desde **Superadmin → Clubes** aplican validación en cascada (`validateModuleToggle`) y fallan cerrado tanto en la UI como en las mutaciones de `AppContext`, conservando el historial previo intacto.

---

## Reglas comerciales y de integridad

- **Tarifas obligatorias:** Todas las canchas públicas y privadas exigen `precioHora > 0`. No existen reservas gratuitas ni etiquetas «Gratis».
- **Bloqueo definitivo de cancha:** Un horario solo queda bloqueado de forma definitiva cuando `pagoEstado === 'Aprobado'` y la reserva está activa (`Confirmada`, `En curso` o `Finalizada`). Los holds temporales (`Temporal`) caducan si no se confirma el pago.
- **Elo idempotente:** `applyConfirmedMatchResult` procesa únicamente partidos competitivos confirmados no externos (`esExternoNoVerificado !== true`) exactamente una vez (`eloProcesado`).

---

## Arquitectura objetivo en producción (Cloudflare Free)

Cuando se lleve a backend real sin costos iniciales fijos, la arquitectura recomendada sobre el nivel gratuito de Cloudflare es:

- **Frontend estático + PWA:** Cloudflare Pages sirviendo el bundle generado con `npm run build` (`dist/`).
- **API y lógica autoritativa:** Cloudflare Workers (Hono / Router REST) ejecutando validación de disponibilidad, cálculo de tarifas, webhooks de pago y cálculo de Elo en servidor.
- **Base de datos relacional:** Cloudflare D1 (SQLite) con tablas dedicadas para:
  - `organizaciones`, `org_modulos`, `sedes`, `canchas`, `tarifas_cancha`
  - `usuarios`, `disponibilidad_usuario`, `relaciones_usuario` (amigos/seguidores/bloqueos)
  - `reservas`, `reservas_holds`, `esperas_cancha`, `bloqueos_cancha`
  - `instructores`, `clases`, `planes_academia`, `bonos_clase`
  - `partidos`, `marcadores`, `eventos_personales`, `objetivos`, `equipamiento`, `logros`
  - `retos`, `torneos`, `torneo_partidos`, `ligas`, `publicaciones_feed`
  - `membresias`, `movimientos_credito`, `movimientos_puntos`, `anuncios_marketplace`, `productos_tienda`, `pedidos_tienda`, `recursos_alquiler`, `reservas_alquiler`, `items_cafeteria`, `campanas_patrocinio`, `auditoria`
- **Caché y sesiones rápidas:** Cloudflare KV para sesiones, tokens temporales de holds y flags de módulos por organización.
- **Protección anti-bot:** Cloudflare Turnstile en login, registro y publicación de reportes.

---

## Comandos de desarrollo, pruebas y verificación

```bash
# Instalar dependencias
npm install

# Ejecutar en desarrollo (puerto 3000)
npm run dev

# Ejecutar pruebas unitarias (A01–A10 + reglas comerciales P1–P6)
npx tsx --test src/utils/tennisLogic.test.ts src/utils/plusLogic.test.ts

# Verificación de tipos TypeScript
npm run lint

# Build de producción + Service Worker PWA
npm run build
```

---

## Integraciones y capacidades NO implementadas en producción (Modo Demo)

De forma transparente, las siguientes capacidades operan actualmente simuladas localmente y requieren credenciales/backend real al pasar a producción:

1. **Pasarelas de pago reales:** Tarjeta, Yappy, Apple Pay y PayPal ejecutan flujos simulados sin cobro ni webhooks bancarios reales.
2. **Notificaciones externas:** Push web (VAPID), correo transaccional y WhatsApp/SMS solo generan entradas en el centro de notificaciones local.
3. **Autenticación y Turnstile reales:** Inicio de sesión por cambio de rol/correo demo sin OAuth2/JWT ni verificación Turnstile en servidor.
4. **Feeds deportivos externos:** Las noticias ATP/WTA/Grand Slam son editoriales de demostración etiquetadas explícitamente en la interfaz.
5. **IA generativa externa:** El módulo **Tennis Coach** usa reglas deterministas locales sobre los datos del jugador (sin llamadas pagas a LLM).
