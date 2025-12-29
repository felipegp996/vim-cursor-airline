import * as assert from 'assert';
import { Mode } from '../config/modeEnum';
import {
  THEME_PRESETS,
  getThemePreset,
  getModeColor,
  ThemeName,
} from '../config/themes';

suite('Theme Presets', () => {
  test('THEME_PRESETS should contain all required themes', () => {
    assert.ok(THEME_PRESETS.light);
    assert.ok(THEME_PRESETS.dark);
    assert.ok(THEME_PRESETS.highContrast);
  });

  test('Each theme should have colors for all modes', () => {
    const modes = ['Normal', 'Insert', 'Visual', 'VisualBlock', 'VisualLine', 'Replace'];

    Object.values(THEME_PRESETS).forEach((theme) => {
      modes.forEach((mode) => {
        assert.ok(theme[mode], `Theme should have color for ${mode}`);
        assert.ok(/^#[0-9a-f]{6}$/i.test(theme[mode]), `Color should be valid hex: ${theme[mode]}`);
      });
    });
  });

  test('getThemePreset should return correct theme for Light', () => {
    const preset = getThemePreset('Light');
    assert.deepStrictEqual(preset, THEME_PRESETS.light);
  });

  test('getThemePreset should return correct theme for Dark', () => {
    const preset = getThemePreset('Dark');
    assert.deepStrictEqual(preset, THEME_PRESETS.dark);
  });

  test('getThemePreset should return correct theme for High Contrast', () => {
    const preset = getThemePreset('High Contrast');
    assert.deepStrictEqual(preset, THEME_PRESETS.highContrast);
  });

  test('getThemePreset should default to dark for unknown theme', () => {
    const preset = getThemePreset('UnknownTheme');
    assert.deepStrictEqual(preset, THEME_PRESETS.dark);
  });

  test('getModeColor should return color for given mode', () => {
    const colorScheme = THEME_PRESETS.dark;
    const color = getModeColor(Mode.Insert, colorScheme);

    assert.strictEqual(color, colorScheme.Insert);
  });

  test('getModeColor should return fallback color if mode not found', () => {
    const colorScheme = { Normal: '#ffffff' };
    const color = getModeColor(Mode.Insert, colorScheme);

    assert.strictEqual(color, '#cccccc'); // fallback color
  });
});
