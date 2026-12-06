import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSafeYouTubeEmbedUrl,
  canShowVideoLocation,
  createDefaultVideoConfig,
  DEMO_VIDEO_DEFAULT_URL,
  extractYouTubeVideoId,
  isValidYouTubeUrl,
  VIDEO_LOCATIONS_SEED,
} from './videoLocations.ts';

test('defines all 18 contextual video locations with unique IDs', () => {
  const expectedIds = [
    'inicio',
    'bienvenida',
    'suscripcion_premium',
    'canchas',
    'clases',
    'mi_club',
    'academia_digital',
    'ranking',
    'tennis_coach',
    'marcador',
    'estadisticas_deportivas',
    'marketplace',
    'torneos',
    'actualidad_pro',
    'pro_shop',
    'afiliacion_instructores',
    'afiliacion_instalaciones',
    'centro_ayuda',
  ];

  const actualIds = VIDEO_LOCATIONS_SEED.map((loc) => loc.id);
  assert.equal(actualIds.length, 18);
  assert.equal(new Set(actualIds).size, 18);
  for (const id of expectedIds) {
    assert.ok(actualIds.includes(id as typeof actualIds[number]), `Missing location ${id}`);
  }
});

test('strictly validates official YouTube URLs and builds privacy-enhanced embed URL', () => {
  assert.equal(DEMO_VIDEO_DEFAULT_URL, 'https://youtu.be/ey2gi47e5Wg');
  assert.equal(extractYouTubeVideoId(DEMO_VIDEO_DEFAULT_URL), 'ey2gi47e5Wg');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=10'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');

  assert.equal(extractYouTubeVideoId(''), null);
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('https://vimeo.com/12345678'), null);
  assert.equal(extractYouTubeVideoId('https://evil-youtube.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(isValidYouTubeUrl('https://www.youtube.com/watch?v=bad'), false);

  const embedUrl = buildSafeYouTubeEmbedUrl('ey2gi47e5Wg');
  assert.ok(embedUrl.startsWith('https://www.youtube-nocookie.com/embed/ey2gi47e5Wg'));
  assert.ok(embedUrl.includes('autoplay=1'));
  assert.ok(embedUrl.includes('playsinline=1'));
});

test('enforces centralized DEMO fallback, individual override priority, toggles, and permissions', () => {
  const cfg = createDefaultVideoConfig();

  // Default DEMO mode serves centralized DEMO_VIDEO_DEFAULT_URL (ey2gi47e5Wg) for all unconfigured locations
  const inicioDemo = canShowVideoLocation(cfg, 'inicio', 'jugador');
  assert.equal(inicioDemo.visible, true);
  assert.equal(inicioDemo.isSimulation, true);
  assert.equal(inicioDemo.isUsingDemoDefault, true);
  assert.equal(inicioDemo.videoId, 'ey2gi47e5Wg');

  // Normal user mode hides locations without valid individual YouTube URL
  cfg.modoSimulacionDemo = false;
  const inicioNormalEmpty = canShowVideoLocation(cfg, 'inicio', 'jugador');
  assert.equal(inicioNormalEmpty.visible, false);

  // Individual YouTube URL takes priority over centralized DEMO URL in both DEMO and Normal mode
  cfg.ubicaciones = cfg.ubicaciones.map((u) =>
    u.id === 'inicio' ? { ...u, youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE' } : u
  );
  const inicioNormalValid = canShowVideoLocation(cfg, 'inicio', 'jugador');
  assert.equal(inicioNormalValid.visible, true);
  assert.equal(inicioNormalValid.isSimulation, false);
  assert.equal(inicioNormalValid.isUsingDemoDefault, false);
  assert.equal(inicioNormalValid.videoId, 'M7lc1UVf-VE');

  cfg.modoSimulacionDemo = true;
  const inicioDemoOverride = canShowVideoLocation(cfg, 'inicio', 'jugador');
  assert.equal(inicioDemoOverride.videoId, 'M7lc1UVf-VE');
  assert.equal(inicioDemoOverride.isUsingDemoDefault, false);

  // Role restriction: afiliacion_instalaciones only visible for admin/superadmin
  assert.equal(canShowVideoLocation(cfg, 'afiliacion_instalaciones', 'jugador').visible, false);
  assert.equal(canShowVideoLocation(cfg, 'afiliacion_instalaciones', 'admin').visible, true);
  assert.equal(canShowVideoLocation(cfg, 'afiliacion_instalaciones', 'superadmin').visible, true);

  // Module restriction: disabled module hides contextual video
  assert.equal(
    canShowVideoLocation(cfg, 'torneos', 'jugador', (mod) => mod !== 'torneos').visible,
    false
  );

  // Individual location deactivation hides access
  cfg.ubicaciones = cfg.ubicaciones.map((u) =>
    u.id === 'canchas' ? { ...u, activo: false } : u
  );
  assert.equal(canShowVideoLocation(cfg, 'canchas', 'jugador').visible, false);

  // Global disable hides all locations
  cfg.habilitadoGlobal = false;
  assert.equal(canShowVideoLocation(cfg, 'inicio', 'jugador').visible, false);
});

