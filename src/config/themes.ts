import { Mode } from './modeEnum';

export type ThemeName = 'light' | 'dark' | 'highContrast';

export interface ColorScheme {
  [key: string]: string; // mode name to hex color
}

export interface ThemePresets {
  [key: string]: ColorScheme;
}

export const THEME_PRESETS: ThemePresets = {
  light: {
    Normal: '#1e1e1e',
    Insert: '#0066ff',
    Visual: '#ff9500',
    VisualBlock: '#ff9500',
    VisualLine: '#ff9500',
    Replace: '#ff0000',
  },
  dark: {
    Normal: '#cccccc',
    Insert: '#569cd6',
    Visual: '#ffa500',
    VisualBlock: '#ffa500',
    VisualLine: '#ffa500',
    Replace: '#ff6b6b',
  },
  highContrast: {
    Normal: '#ffffff',
    Insert: '#00ff00',
    Visual: '#ffff00',
    VisualBlock: '#ffff00',
    VisualLine: '#ffff00',
    Replace: '#ff0000',
  },
};

/**
 * Get the appropriate theme based on VS Code's color theme
 */
export function getThemePreset(themeName: string): ColorScheme {
  if (themeName.includes('Light')) {
    return THEME_PRESETS.light;
  } else if (themeName.includes('Dark')) {
    return THEME_PRESETS.dark;
  } else if (themeName.includes('High Contrast')) {
    return THEME_PRESETS.highContrast;
  }
  // Default to dark
  return THEME_PRESETS.dark;
}

/**
 * Get color for a specific mode
 */
export function getModeColor(
  mode: Mode,
  colorScheme: ColorScheme
): string {
  const modeStr = Mode[mode];
  return colorScheme[modeStr] || '#cccccc';
}
