/**
 * Local Mode enum duplicating VSCodeVim's Mode for decoupling
 * and future independence from the VSCodeVim extension
 */
export enum Mode {
  Normal = 0,
  Insert = 1,
  Visual = 2,
  VisualBlock = 3,
  VisualLine = 4,
  Replace = 5,
}

export function modeToString(mode: Mode): string {
  return Mode[mode];
}

export function stringToMode(str: string): Mode | undefined {
  const key = Object.entries(Mode).find(
    ([, value]) => typeof value === 'number' && Mode[value] === str
  );
  return key ? (Number(key[1]) as Mode) : undefined;
}
