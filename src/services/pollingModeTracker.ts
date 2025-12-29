import * as vscode from 'vscode';
import { Mode } from '../config/modeEnum';
import { EventEmitter } from 'events';

/**
 * Mode tracker that detects Vim mode by monitoring document and selection changes
 * Event-driven only, no polling
 */
export class PollingModeTracker extends EventEmitter {
  private disposables: vscode.Disposable[] = [];
  private lastKnownMode: Mode = Mode.Normal;
  private lastSelectionState: string = '';
  private editTimeoutId: NodeJS.Timeout | undefined;
  private textChangeDisposable: vscode.Disposable | undefined;
  private selectionChangeDisposable: vscode.Disposable | undefined;
  private emitTimeout: NodeJS.Timeout | undefined;
  private insertModeStoppedTyping: boolean = false;

  constructor() {
    super();
  }

  /**
   * Temporarily disable event listeners to prevent feedback loops
   */
  private disableListeners(): void {
    if (this.textChangeDisposable) {
      this.textChangeDisposable.dispose();
      this.textChangeDisposable = undefined;
    }
    if (this.selectionChangeDisposable) {
      this.selectionChangeDisposable.dispose();
      this.selectionChangeDisposable = undefined;
    }
  }

  /**
   * Re-enable event listeners
   */
  private reEnableListeners(): void {
    // Re-enable after allowing pending events to settle
    this.emitTimeout = setTimeout(() => {
      this.setupListeners();
      this.emitTimeout = undefined;
    }, 50);
  }

  /**
   * Setup the event listeners
   */
  private setupListeners(): void {
    // Listen to text document changes - indicates Insert mode
    this.textChangeDisposable = vscode.workspace.onDidChangeTextDocument(() => {
      console.log('PollingModeTracker: Text changed - Insert mode');
      
      // Clear any pending timeout
      if (this.editTimeoutId) {
        clearTimeout(this.editTimeoutId);
        this.editTimeoutId = undefined;
      }
      this.insertModeStoppedTyping = false;
      
      // Switch to Insert mode
      if (this.lastKnownMode !== Mode.Insert) {
        this.lastKnownMode = Mode.Insert;
        
        // Disable listeners before emitting
        this.disableListeners();
        this.emit('modeChanged', Mode.Insert);
        console.log('PollingModeTracker: Mode → Insert');
        this.reEnableListeners();
      }

      // Set timeout to mark that typing has stopped (user can still be in Insert mode)
      // Exit only happens when cursor moves AFTER this timeout
      this.editTimeoutId = setTimeout(() => {
        console.log('PollingModeTracker: Typing stopped, waiting for cursor/selection change to exit Insert mode');
        this.insertModeStoppedTyping = true;
        this.editTimeoutId = undefined;
      }, 500);
    });
    this.disposables.push(this.textChangeDisposable);

    // Listen to selection changes to detect Visual mode and track cursor position
    this.selectionChangeDisposable = vscode.window.onDidChangeTextEditorSelection((event) => {
      const editor = event.textEditor;
      
      // Skip if no active editor
      if (!editor) {
        return;
      }

      // Get current selection state
      const selection = editor.selections[0];
      const newSelectionState = selection ? `${selection.start.line}:${selection.start.character}-${selection.end.line}:${selection.end.character}` : '';

      // Only process if selection actually changed
      if (newSelectionState === this.lastSelectionState) {
        return; // No actual change
      }

      // Always update selection state to track cursor position
      this.lastSelectionState = newSelectionState;

      // Determine mode based on selection
      let newMode = Mode.Normal;
      if (selection && !selection.isEmpty) {
        newMode = Mode.Visual;
      }

      // In Insert mode: only exit if typing has stopped (timeout fired)
      if (this.lastKnownMode === Mode.Insert) {
        if (!this.insertModeStoppedTyping) {
          console.log('PollingModeTracker: Cursor moved during active typing, staying in Insert mode');
          return;
        }
        // Only if typing stopped AND cursor changed, exit Insert mode
        console.log('PollingModeTracker: Typing stopped and cursor moved, exiting Insert mode');
      }

      // Only emit if mode actually changed
      if (newMode !== this.lastKnownMode) {
        this.lastKnownMode = newMode;
        
        // Disable listeners before emitting
        this.disableListeners();
        this.emit('modeChanged', newMode);
        console.log('PollingModeTracker: Mode →', Mode[newMode], '(selection/cursor changed)');
        this.reEnableListeners();
      }
    });
    this.disposables.push(this.selectionChangeDisposable);
  }

  /**
   * Start tracking mode using only events (no polling)
   */
  public start(): void {
    console.log('PollingModeTracker: Starting (event-driven only)');
    this.setupListeners();
    console.log('PollingModeTracker: Started');
  }

  /**
   * Get the current detected mode
   */
  public getCurrentMode(): Mode {
    return this.lastKnownMode;
  }

  /**
   * Dispose of resources
   */
  public dispose(): void {
    if (this.editTimeoutId) {
      clearTimeout(this.editTimeoutId);
    }
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
    this.removeAllListeners();
    console.log('PollingModeTracker: Disposed');
  }
}
