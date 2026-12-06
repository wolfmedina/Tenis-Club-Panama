import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultSplashConfig,
  DEFAULT_SPLASH_DURATION_MS,
  DEFAULT_SPLASH_GIF_PATH,
  DEFAULT_SPLASH_MP4_PATH,
  DEFAULT_SPLASH_WEBM_PATH,
  isCustomVideoAsset,
  shouldShowSplashOnLaunch,
} from './splashConfig.ts';

test('default splash config is active on launch with official local assets', () => {
  const cfg = createDefaultSplashConfig();
  assert.equal(cfg.activo, true);
  assert.equal(cfg.frecuencia, 'siempre_inicio');
  assert.equal(cfg.duracionMs, DEFAULT_SPLASH_DURATION_MS);
  assert.ok(DEFAULT_SPLASH_GIF_PATH.endsWith('.gif'));
  assert.ok(DEFAULT_SPLASH_WEBM_PATH.endsWith('.webm'));
  assert.ok(DEFAULT_SPLASH_MP4_PATH.endsWith('.mp4'));
});

test('shouldShowSplashOnLaunch enforces enabled flag, autostart bypass, and frequencies', () => {
  const cfg = createDefaultSplashConfig();

  assert.equal(shouldShowSplashOnLaunch(cfg, false), true);
  assert.equal(shouldShowSplashOnLaunch(cfg, true), false);
  assert.equal(shouldShowSplashOnLaunch({ ...cfg, activo: false }, false), false);

  assert.equal(
    shouldShowSplashOnLaunch(
      { ...cfg, frecuencia: 'una_vez_sesion' },
      false,
      { sessionShown: null, lastDate: null, todayKey: '2026-12-06' }
    ),
    true
  );
  assert.equal(
    shouldShowSplashOnLaunch(
      { ...cfg, frecuencia: 'una_vez_sesion' },
      false,
      { sessionShown: '1', lastDate: null, todayKey: '2026-12-06' }
    ),
    false
  );

  assert.equal(
    shouldShowSplashOnLaunch(
      { ...cfg, frecuencia: 'una_vez_dia' },
      false,
      { sessionShown: null, lastDate: '2026-12-05', todayKey: '2026-12-06' }
    ),
    true
  );
  assert.equal(
    shouldShowSplashOnLaunch(
      { ...cfg, frecuencia: 'una_vez_dia' },
      false,
      { sessionShown: null, lastDate: '2026-12-06', todayKey: '2026-12-06' }
    ),
    false
  );
});

test('isCustomVideoAsset identifies mp4/webm assets vs gif/image assets', () => {
  assert.equal(isCustomVideoAsset('/assets/splash/custom.mp4'), true);
  assert.equal(isCustomVideoAsset('/assets/splash/custom.webm?v=1'), true);
  assert.equal(isCustomVideoAsset('data:video/mp4;base64,AAAA'), true);
  assert.equal(isCustomVideoAsset('/assets/splash/custom.gif'), false);
  assert.equal(isCustomVideoAsset('data:image/gif;base64,R0lGOD'), false);
});
