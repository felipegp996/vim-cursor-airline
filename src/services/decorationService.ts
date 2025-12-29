import * as vscode from 'vscode';
import { Mode, modeToString } from '../config/modeEnum';
import { getModeColor, getThemePreset, ColorScheme } from '../config/themes';
import { getModeAbbreviation, getModeName } from '../config/modeDisplay';
import { debounce } from '../utils/debounce';

export type IndicatorStyle = 'background' | 'underline' | 'textColor';
export type ModeDisplayMode = 'none' | 'abbreviation' | 'full';

export interface DecorationConfig {
  style: IndicatorStyle;
  useSystemTheme: boolean;
  customColors: Record<string, string>;
  showModeText: ModeDisplayMode;
}

export class DecorationService {
  private decorationTypes: Map<string, vscode.TextEditorDecorationType> = new Map();
  private activeDecorations: Map<string, vscode.DecorationOptions[]> = new Map();
  private debouncedUpdate: ReturnType<typeof debounce>;
  private currentMode: Mode | undefined;
  private config: DecorationConfig;

  constructor(initialConfig: DecorationConfig) {
    this.config = initialConfig;
    this.debouncedUpdate = debounce(
      () => this.applyDecorationsImmediate(),
      75 // 75ms debounce delay
    );
  }

  /**
   * Update configuration
   */
  public updateConfig(config: Partial<DecorationConfig>): void {
    this.config = { ...this.config, ...config };
    this.clearAllDecorations();
    this.decorationTypes.clear();
  }

  /**
   * Update the current mode and apply decorations
   */
  public updateMode(mode: Mode): void {
    this.currentMode = mode;
    this.debouncedUpdate();
  }

  /**
   * Clear all decorations
   */
  private clearAllDecorations(): void {
    for (const editor of vscode.window.visibleTextEditors) {
      editor.setDecorations(
        this.getOrCreateDecorationType(Mode.Normal),
        []
      );
    }
    this.activeDecorations.clear();
  }

  /**
   * Apply decorations immediately (called by debounced update)
   */
  private applyDecorationsImmediate(): void {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      console.log('Vim Airline: No active editor');
      return;
    }
    if (this.currentMode === undefined) {
      console.log('Vim Airline: No current mode');
      return;
    }

    // Clear ALL decoration types from all editors before applying new ones
    // This ensures abbreviations don't persist when switching modes
    for (const visibleEditor of vscode.window.visibleTextEditors) {
      for (const decorationType of this.decorationTypes.values()) {
        visibleEditor.setDecorations(decorationType, []);
      }
    }

    const modeStr = modeToString(this.currentMode);
    const decorationType = this.getOrCreateDecorationType(this.currentMode);
    const decorations = this.buildDecorations(editor, this.currentMode);

    console.log('Vim Airline: Applying decorations for mode', modeStr, 'Count:', decorations.length);
    console.log('Vim Airline: Decoration options:', decorations);
    editor.setDecorations(decorationType, decorations);
  }

  /**
   * Build decoration options for the current cursor position
   */
  private buildDecorations(
    editor: vscode.TextEditor,
    mode: Mode
  ): vscode.DecorationOptions[] {
    const selections = editor.selections;
    const decorations: vscode.DecorationOptions[] = [];

    for (const selection of selections) {
      // Use the active cursor position (end of selection)
      let line = selection.active.line;
      let character = selection.active.character;

      // Apply 1 character offset
      if (character < editor.document.lineAt(line).text.length) {
        character += 1;
      }

      const range = new vscode.Range(
        new vscode.Position(line, character),
        new vscode.Position(line, character + 1)
      );

      decorations.push({
        range,
      });
    }

    return decorations;
  }

  /**
   * Get or create a decoration type for a mode
   */
  private getOrCreateDecorationType(mode: Mode): vscode.TextEditorDecorationType {
    const modeStr = modeToString(mode);
    const key = `${modeStr}-${this.config.style}`;

    if (!this.decorationTypes.has(key)) {
      const decorationType = vscode.window.createTextEditorDecorationType(
        this.buildDecorationType(mode)
      );
      this.decorationTypes.set(key, decorationType);
    }

    return this.decorationTypes.get(key)!;
  }

  /**
   * Build the decoration type based on style
   */
  private buildDecorationType(
    mode: Mode
  ): vscode.DecorationRenderOptions {
    const modeStr = modeToString(mode);
    const modeText = this.getModeDisplayText(mode);

    // Base options with text before cursor if enabled
    const baseOptions: vscode.DecorationRenderOptions = {
      isWholeLine: false,
      light: {
        backgroundColor: this.getBackgroundColor(mode, 'light'),
      },
      dark: {
        backgroundColor: this.getBackgroundColor(mode, 'dark'),
      },
    };

    // Add text rendering if enabled
    if (modeText) {
      const textColor = this.getTextColorForMode(mode);
      baseOptions.before = {
        contentText: modeText,
        margin: '0 2px 0 0',
        color: textColor,
        fontWeight: 'bold',
      };
    }

    switch (this.config.style) {
      case 'background':
        return baseOptions;

      case 'underline':
        return {
          ...baseOptions,
          light: {
            border: `2px solid ${this.getBackgroundColor(mode, 'light')}`,
            borderStyle: 'solid',
          },
          dark: {
            border: `2px solid ${this.getBackgroundColor(mode, 'dark')}`,
            borderStyle: 'solid',
          },
          before: baseOptions.before,
        };

      case 'textColor':
        return {
          isWholeLine: false,
          light: {
            color: this.getBackgroundColor(mode, 'light'),
            fontWeight: 'bold',
          },
          dark: {
            color: this.getBackgroundColor(mode, 'dark'),
            fontWeight: 'bold',
          },
          before: baseOptions.before,
        };

      default:
        return baseOptions;
    }
  }

  /**
   * Get the mode display text based on configuration
   */
  private getModeDisplayText(mode: Mode): string {
    switch (this.config.showModeText) {
      case 'abbreviation':
        return `[${getModeAbbreviation(mode)}]`;
      case 'full':
        return `[${getModeName(mode)}]`;
      case 'none':
      default:
        return '';
    }
  }

  /**
   * Get text color that contrasts well with the mode color
   */
  private getTextColorForMode(mode: Mode): string {
    // For light theme, use dark text
    // For dark theme, use light text
    const themeKind = vscode.window.activeColorTheme.kind;
    return themeKind === 1 ? '#000000' : '#ffffff';
  }

  /**
   * Get background color for a mode and theme
   */
  private getBackgroundColor(
    mode: Mode,
    theme: 'light' | 'dark' | 'highContrast'
  ): string {
    const modeStr = modeToString(mode);

    // Check custom colors first
    if (this.config.customColors[modeStr]) {
      return this.config.customColors[modeStr];
    }

    // Use system theme if enabled
    if (this.config.useSystemTheme) {
      // Detect theme based on color theme kind
      // ColorThemeKind: Light = 1, Dark = 2, HighContrast = 3
      const themeKind = vscode.window.activeColorTheme.kind;
      let colorScheme: Record<string, string>;

      if (themeKind === 1) {
        colorScheme = getThemePreset('light');
      } else if (themeKind === 3) {
        colorScheme = getThemePreset('highContrast');
      } else {
        // Default to dark for theme kind 2 and unknown
        colorScheme = getThemePreset('dark');
      }

      return getModeColor(mode, colorScheme);
    }

    // Fallback to dark theme
    const colorScheme = getThemePreset('dark');
    return getModeColor(mode, colorScheme);
  }

  /**
   * Dispose all decorations and resources
   */
  public dispose(): void {
    this.clearAllDecorations();
    this.decorationTypes.forEach((dt) => dt.dispose());
    this.decorationTypes.clear();
    this.activeDecorations.clear();
  }
}
