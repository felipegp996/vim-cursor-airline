# Vim Airline Extension - Development Status

**Last Updated:** December 28, 2025  
**Status:** Core mode detection and visualization working, refinements needed

## Completed Features

✅ **Mode Detection (Heuristic-Based)**
- Insert Mode: Detected via `onDidChangeTextDocument` events
- Visual Mode: Detected via selection state (non-empty selection)
- Normal Mode: Default state when no Insert/Visual activity
- Note: Cannot detect Replace, OperatorPending, or other pseudo-modes (VSCodeVim doesn't expose public API)

✅ **Visual Indicators**
- Three style options: `background`, `underline`, `textColor`
- Theme-aware colors (Light, Dark, HighContrast)
- Custom color support via settings
- Mode abbreviations: `[N]`, `[I]`, `[V]`, `[B]`, `[L]`, `[R]`
- Full mode names optional

✅ **Cursor Following**
- Normal mode indicator follows cursor position as it moves
- Abbreviations disappear on mode switch (clears all decorations before applying new ones)

✅ **Architecture**
- Service-based design: `PollingModeTracker`, `DecorationService`
- Event-driven (no polling)
- Listener disable/re-enable to prevent feedback loops
- Configuration system with VS Code settings

✅ **Event Loop Prevention**
- Listeners are disabled during mode emission, then re-enabled after 50ms
- Prevents feedback loops where mode changes trigger the same events

## Current Mode Detection Logic

```
Text Change Event
  ↓
  Switch to Insert Mode
  Set 500ms timeout (insertModeStoppedTyping flag)
  
Selection Change Event
  ↓
  If Insert Mode AND typing still active → Stay in Insert
  If Insert Mode AND typing stopped → Allow exit on cursor/selection change
  If selection not empty → Visual Mode
  If selection empty → Normal Mode (only if typing stopped)
  
Normal Mode
  ↓
  On every cursor position change, emit mode update
  (Allows decoration to follow cursor)
```

## Known Issues / Limitations

⚠️ **Insert Mode Stickiness**
- **Issue:** Insert mode may need better exit conditions in real Vim usage
- **Current Behavior:** Insert mode only exits after typing stops (500ms) AND cursor moves
- **Test Case:** Fast cursor movements while typing may feel laggy in mode updates

⚠️ **Mode Detection Gaps**
- Cannot distinguish Replace mode (R vs Insert)
- Cannot detect OperatorPending mode (Vim motions)
- No way to detect Line/Block visual modes (would need VSCodeVim API)
- Multi-cursor support is basic

⚠️ **Selection/Cursor Interaction**
- Cursor-during-Insert detection may interfere with Vim plugin behavior
- Selection state changes while typing are ignored (by design, but could miss edge cases)

⚠️ **Performance**
- Every cursor movement in Normal mode triggers decoration update
- Large files with frequent selection changes could cause lag
- 75ms debounce on decoration updates (could be tuned)

## File Structure

```
src/
├── extension.ts                    # Main entry point, service initialization
├── config/
│   ├── modeEnum.ts                # Mode enum (N/I/V/B/L/R)
│   ├── themes.ts                  # Color presets (Light/Dark/HighContrast)
│   └── modeDisplay.ts             # Mode abbreviations and names
├── services/
│   ├── pollingModeTracker.ts       # Mode detection via events
│   └── decorationService.ts        # Decoration rendering (applies colors/text)
└── utils/
    └── debounce.ts                # Debounce utility (75ms for decoration updates)
```

## Configuration Schema

```json
{
  "vim-airline.style": "textColor|background|underline",
  "vim-airline.useSystemTheme": true,
  "vim-airline.customColors": {
    "Normal": "#FF0000",
    "Insert": "#00FF00",
    "Visual": "#0000FF"
  },
  "vim-airline.showModeText": "abbreviation|full|none"
}
```

## Next Steps / Future Development

### High Priority
1. **Test with actual Vim keybindings**
   - How does Insert mode detection interact with vim.insertModeKeyBindings?
   - Do cursor movements during active Vim operations get detected correctly?

2. **Refine Insert Mode Exit Conditions**
   - Current: 500ms pause + cursor movement
   - Consider: Escape key detection (if VSCodeVim exposes it), or adjust timing
   - Test case: Fast typers with frequent cursor movements

3. **Performance Optimization**
   - Add option to disable cursor-following (update only on mode change)
   - Consider debouncing decoration updates more aggressively
   - Test on large files (100k+ lines)

### Medium Priority
4. **Extended Mode Detection**
   - Investigate if VSCodeVim ever exports mode state (check on updates)
   - Look for alternative APIs (keybinding context detection)
   - Consider terminal extension for Vim awareness

5. **Visual Refinements**
   - Add position offset options (before/after/above/below cursor)
   - Configurable mode text size/padding
   - Blinking cursor option

6. **Terminal/Sidebar Support**
   - Extend to terminal mode (Vim in terminal integration)
   - Support for split editors

### Lower Priority
7. **Extended Modes**
   - Replace mode (R vs I)
   - OperatorPending mode
   - Visual Line / Visual Block distinction

8. **Marketplace Preparation**
   - Write comprehensive README with GIFs
   - Add keyboard shortcuts section
   - Performance benchmarks

## Key Code Areas to Watch

**[PollingModeTracker.ts](src/services/pollingModeTracker.ts) - Mode Detection**
- Lines: Text change handler (Insert mode logic)
- Lines: Selection change handler (Normal/Visual/Insert exit logic)
- Critical: `insertModeStoppedTyping` flag and 500ms timeout interaction

**[DecorationService.ts](src/services/decorationService.ts) - Visual Rendering**
- Lines: `applyDecorationsImmediate()` - clears all decorations before applying new ones
- Lines: `buildDecorations()` - positions indicator at cursor position
- Debounce: 75ms on decoration updates

**[extension.ts](src/extension.ts) - Wiring**
- Lines: PollingModeTracker lifecycle and event binding
- Lines: Configuration loading and updates

## Testing Checklist

- [ ] Type text continuously → Should show `[I]` consistently
- [ ] Stop typing and wait 500ms, then move cursor → Should switch to `[N]`
- [ ] Move cursor while actively typing → Should stay `[I]`
- [ ] Select text → Should show `[V]`
- [ ] Deselect text → Should show `[N]` with cursor following
- [ ] Move cursor in Normal mode → Decoration follows cursor
- [ ] Switch back to Insert → `[I]` appears at current cursor position
- [ ] Mode abbreviations disappear cleanly on mode switches
- [ ] Configuration changes (colors, style) apply immediately

## Emergency Fixes / Quick Wins

If issues arise during testing:

1. **Mode changes too aggressive?**
   - Increase `insertModeStoppedTyping` timeout from 500ms to 750ms+

2. **Decoration flickering?**
   - Increase debounce from 75ms to 150ms+ in DecorationService constructor

3. **Looping returns?**
   - Check that `disableListeners()` / `reEnableListeners()` in PollingModeTracker are being called consistently
   - Verify listener state in debug console

4. **Mode not updating on cursor movement?**
   - Check that selection change handler is emitting mode updates for Normal mode
   - Condition: `if (modeChanged || newMode === Mode.Normal)` must pass

## Notes for Next Developer

- The extension uses heuristics because VSCodeVim doesn't export a public API for mode state
- Event-driven architecture was chosen over polling for performance
- Listener disable/re-enable pattern prevents feedback loops but adds complexity
- The 500ms timeout is arbitrary - may need tuning for different use cases
- Large performance improvements possible with caching/memoization if needed later

---

**Questions or Issues?** Check the debug console (Ctrl+Shift+U) - extensive logging is enabled throughout the codebase.
