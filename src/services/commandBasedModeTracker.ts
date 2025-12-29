import * as vscode from 'vscode';
import { Mode } from '../config/modeEnum';
import { EventEmitter } from 'events';

/**
 * Alternative mode tracker that monitors Vim commands and editor activity
 * since VSCodeVim doesn't export a public API
 */
export class CommandBasedModeTracker extends EventEmitter {
  private disposables: vscode.Disposable[] = [];
  private lastKnownMode: Mode = Mode.Normal;
  private commandExecutionTime: number = 0;

  constructor() {
    super();
  }

  /**
   * Start tracking mode changes by monitoring commands and editor state
   */
  public start(): void {
    console.log('CommandBasedModeTracker: Starting');
    
    // Monitor common Vim commands to detect mode changes
    const vimCommands = [
      'vim.action.motionWord',
      'vim.action.enterInsertMode',
      'vim.action.enterInsertModeAppend',
      'vim.action.enterInsertModeLineStart',
      'vim.action.enterInsertModeLineEnd',
      'vim.action.enterInsertModeNewlineAbove',
      'vim.action.enterInsertModeNewlineBelow',
      'vim.action.enterInsertModePaste',
      'vim.action.enterReplaceMode',
      'vim.action.enterVisualMode',
      'vim.action.enterVisualBlockMode',
      'vim.action.enterVisualLineMode',
      'vim.action.exitVisualMode',
    ];

    // Register command monitors
    vimCommands.forEach((cmd) => {
      const disposable = vscode.commands.registerCommand(cmd, () => {
        console.log('CommandBasedModeTracker: Command detected:', cmd);
        this.updateModeFromCommand(cmd);
      });
      this.disposables.push(disposable);
    });

    console.log('CommandBasedModeTracker: Registered', vimCommands.length, 'commands');

    // Monitor editor selection changes (cursor movement)
    const selectionChangedDisposable = vscode.window.onDidChangeTextEditorSelection(
      () => {
        this.checkModeFromContext();
      }
    );
    this.disposables.push(selectionChangedDisposable);

    // Initial check
    this.checkModeFromContext();

    console.log('CommandBasedModeTracker: Started');
  }

  /**
   * Update mode based on Vim command execution
   */
  private updateModeFromCommand(command: string): void {
    let newMode: Mode | undefined;

    if (command.includes('Insert')) {
      newMode = Mode.Insert;
    } else if (command.includes('VisualBlock')) {
      newMode = Mode.VisualBlock;
    } else if (command.includes('VisualLine')) {
      newMode = Mode.VisualLine;
    } else if (command.includes('Visual')) {
      newMode = Mode.Visual;
    } else if (command.includes('Replace')) {
      newMode = Mode.Replace;
    } else if (command.includes('exitVisual')) {
      newMode = Mode.Normal;
    }

    if (newMode !== undefined && newMode !== this.lastKnownMode) {
      this.lastKnownMode = newMode;
      console.log('Mode inferred from command:', command, '→', Mode[newMode]);
      this.emit('modeChanged', newMode);
    }
  }

  /**
   * Try to determine mode from context
   * Falls back to Normal mode if detection fails
   */
  private checkModeFromContext(): void {
    // In Normal mode, we're not actively typing
    // If we recently executed an insert command, we're likely in Insert mode
    const timeSinceLastCommand = Date.now() - this.commandExecutionTime;

    // If no Vim command in the last 100ms, likely in Normal mode
    if (timeSinceLastCommand > 100 && this.lastKnownMode !== Mode.Normal) {
      this.lastKnownMode = Mode.Normal;
      console.log('Mode inferred: Normal (timeout)');
      this.emit('modeChanged', Mode.Normal);
    }
  }

  /**
   * Get the current mode
   */
  public getCurrentMode(): Mode {
    return this.lastKnownMode;
  }

  /**
   * Dispose of resources
   */
  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
    this.removeAllListeners();
  }
}
