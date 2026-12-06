import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSafeYouTubeEmbedUrl,
  canShowVideoLocation,
  createDefaultVideoConfig,
  extractYouTubeVideoId,
  isValidYouTubeUrl,
  VIDEO_LOCATIONS_SEED,
} from './videoLocations';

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

test('strictly validates official YouTube URLs and rejects unsafe or external URLs', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=10'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');

  assert.equal(extractYouTubeVideoId(''), null);
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('https://vimeo.com/12345678'), null);
  assert.equal(extractYouTubeVideoId('https://evil-youtube.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(isValidYouTubeUrl('https://www.youtube.com/watch?v=bad'), false);

  const embedUrl = buildSafeYouTubeEmbedUrl('dQw4w9WgXcQ');
  assert.ok(embedUrl.startsWith('https://www.youtube.com/embed/dQw4w9WgXcQ'));
  assert.ok(!embedUrl.includes('autoplay=1'), 'Must never include autoplay=1');
});

test('enforces global toggle, normal vs demo mode, role permissions, and module visibility', () => {
  const cfg = createDefaultVideoConfig();

  // Default DEMO simulation mode shows unconfigured locations as simulation
  const inicioDemo = canShowVideoLocation(cfg, 'inicio', 'jugador');
  assert.equal(inicioDemo.visible, true);
  assert.equal(inicioDemo.isSimulation, true);
  assert.equal(inicioDemo.videoId, null);

  // Normal user mode hides locations without valid YouTube URL
  cfg.modoSimulacionDemo = false;
  const inicioNormalEmpty = canShowVideoLocation(cfg, 'inicio', 'jugador');
  assert.equal(inicioNormalEmpty.visible, false);

  // Assign valid YouTube URL -> visible in Normal mode without simulation
  cfg.ubicaciones = cfg.ubicaciones.map((u) =>
    u.id === 'inicio' ? { ...u, youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE' } : u
  );
  const inicioNormalValid = canShowVideoLocation(cfg, 'inicio', 'jugador');
  assert.equal(inicioNormalValid.visible, true);
  assert.equal(inicioNormalValid.isSimulation, false);
  assert.equal(inicioNormalValid.videoId, 'M7lc1UVf-VE');

  // Role restriction: afiliacion_instalaciones only visible for admin/superadmin
  cfg.modoSimulacionDemo = true;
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
