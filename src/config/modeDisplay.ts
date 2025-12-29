import { Mode, modeToString } from './modeEnum';

/**
 * Get short abbreviation for a Vim mode
 */
export function getModeAbbreviation(mode: Mode): string {
  const modeStr = modeToString(mode);
  const abbreviations: Record<string, string> = {
    Normal: 'N',
    Insert: 'I',
    Visual: 'V',
    VisualBlock: 'B',
    VisualLine: 'L',
    Replace: 'R',
  };
  return abbreviations[modeStr] || '?';
}

/**
 * Get full mode name
 */
export function getModeName(mode: Mode): string {
  return modeToString(mode);
}
