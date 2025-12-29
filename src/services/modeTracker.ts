import * as vscode from 'vscode';
import { Mode } from '../config/modeEnum';
import { EventEmitter } from 'events';

interface VSCodeVimExtension {
  exports: {
    getAndUpdateModeHandler(): Promise<ModeHandler | undefined>;
  };
}

interface ModeHandler {
  vimState: {
    currentMode: number; // VSCodeVim's Mode enum value
  };
}

export class ModeTracker extends EventEmitter {
  private disposables: vscode.Disposable[] = [];
  private pollInterval: NodeJS.Timeout | undefined;
  private lastKnownMode: Mode | undefined;
  private vimExtension: VSCodeVimExtension | undefined;
  private pollingActive = false;

  constructor(private vimExtensionExports: VSCodeVimExtension['exports']) {
    super();
    this.vimExtension = { exports: vimExtensionExports };
  }

  /**
   * Start tracking mode changes via selection changes and polling
   */
  public start(): void {
    // Listen to selection changes
    const selectionChangedDisposable = vscode.window.onDidChangeTextEditorSelection(
      () => {
        this.checkModeChange();
      }
    );
    this.disposables.push(selectionChangedDisposable);

    // Start polling every 200ms
    this.startPolling();

    // Initial mode check
    this.checkModeChange();
  }

  /**
   * Start the polling interval
   */
  private startPolling(): void {
    if (this.pollingActive) {
      return;
    }
    this.pollingActive = true;
    this.pollInterval = setInterval(() => {
      this.checkModeChange();
    }, 200);
  }

  /**
   * Stop the polling interval
   */
  private stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = undefined;
    }
    this.pollingActive = false;
  }

  /**
   * Check if the mode has changed and emit event if so
   */
  private async checkModeChange(): Promise<void> {
    try {
      const modeHandler = await this.vimExtension?.exports.getAndUpdateModeHandler();
      
      if (!modeHandler) {
        console.log('Vim Airline: ModeHandler not available');
        return;
      }

      // VSCodeVim uses Mode enum values 0-5
      const vscodeVimMode = modeHandler.vimState.currentMode;
      const currentMode = vscodeVimMode as Mode;

      if (currentMode !== this.lastKnownMode) {
        console.log('Vim Airline: Mode detected:', currentMode, 'Previous:', this.lastKnownMode);
        this.lastKnownMode = currentMode;
        this.emit('modeChanged', currentMode);
      }
    } catch (error) {
      // Silent fail if mode handler is not available
      if (this.lastKnownMode !== undefined) {
        console.log('Vim Airline: Mode handler error:', error);
        this.lastKnownMode = undefined;
        this.emit('vimUnavailable');
      }
    }
  }

  /**
   * Get the current mode
   */
  public async getCurrentMode(): Promise<Mode | undefined> {
    try {
      const modeHandler = await this.vimExtension?.exports.getAndUpdateModeHandler();
      if (modeHandler) {
        return modeHandler.vimState.currentMode as Mode;
      }
    } catch (error) {
      // Silent fail
    }
    return undefined;
  }

  /**
   * Dispose of resources
   */
  public dispose(): void {
    this.stopPolling();
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
    this.removeAllListeners();
  }
}
