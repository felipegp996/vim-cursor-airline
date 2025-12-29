# Vim Airline Status Indicator for VS Code - Implementation Plan

## Overview

Build a lightweight VS Code extension that displays a visual indicator at the primary cursor position showing the current Vim mode (Normal, Insert, Visual, VisualBlock, VisualLine, Replace) by accessing the VSCodeVim extension's `getAndUpdateModeHandler()` API. The indicator uses a background highlight by default with customizable presets for Light, Dark, and High Contrast themes, positioned with a 1 character offset from the cursor. Mode changes are monitored via editor selection events with a 200ms fallback poll. Decoration updates are debounced (50-100ms). If VSCodeVim isn't installed or becomes unavailable, all decorations are removed and a notification is shown.

## Key Features

- **VSCodeVim Integration**: Accesses the public `getAndUpdateModeHandler()` API from the VSCodeVim extension
- **Local Mode Enum**: Duplicates VSCodeVim's Mode enum for decoupling and future independence
- **Dual Mode Tracking**: Selection change events + 200ms fallback poll for reliable mode detection
- **Visual Customization**: Background highlight (default), underline, or text color styles with preset color schemes
- **Debounced Updates**: 50-100ms debounce to prevent excessive decoration rendering
- **Graceful Degradation**: Shows notification and disables feature if VSCodeVim is unavailable or disabled
- **User Settings**: Configurable via VS Code settings (enabled, style, theme, custom colors)

## File Structure
src/
├── extension.ts # Main activation, VSCodeVim integration, cleanup
├── services/
│ ├── modeTracker.ts # Selection changes, 200ms poll, mode detection
│ └── decorationService.ts # Decoration creation, styling, offset positioning
├── config/
│ ├── modeEnum.ts # Local Mode enum (Normal, Insert, Visual, etc.)
│ └── themes.ts # Preset colors (Light, Dark, High Contrast)
└── utils/
└── debounce.ts # Debounce utility for throttling updates


## Implementation Steps

### 1. Create Local Mode Enum
**File**: [src/config/modeEnum.ts](src/config/modeEnum.ts)

Create a local enum duplicating VSCodeVim's Mode values:
- Normal (0)
- Insert (1)
- Visual (2)
- VisualBlock (3)
- VisualLine (4)
- Replace (5)

This allows for decoupling from VSCodeVim's API in the future.

### 2. VSCodeVim Integration
**File**: [src/extension.ts](src/extension.ts)

- Get VSCodeVim extension reference using `vscode.extensions.getExtension('vscodevim.vim')`
- Activate VSCodeVim extension
- Retrieve exported `getAndUpdateModeHandler` function
- Implement error handling: show warning notification if VSCodeVim not found or activation fails
- Set up extension cleanup handlers to remove decorations and show notification if VSCodeVim becomes unavailable

### 3. Create Mode Tracking Service
**File**: [src/services/modeTracker.ts](src/services/modeTracker.ts)

- Subscribe to editor selection change events
- Implement 200ms fallback poll timer to detect mode changes when selection is static
- Call `getAndUpdateModeHandler()` to read `vimState.currentMode`
- Convert from VSCodeVim Mode enum to local Mode enum
- Emit events when mode changes
- Clean up subscriptions/timers on disposal

### 4. Build Decoration Service
**File**: [src/services/decorationService.ts](src/services/decorationService.ts)

- Support multiple visual styles: background highlight (default), underline, text color
- Load preset colors based on VS Code theme (Light, Dark, High Contrast)
- Apply 1 character offset positioning from cursor
- Create `TextEditorDecorationType` for each mode/style combination
- Apply decorations to the active editor at the primary cursor position
- Handle multi-editor scenarios (track decorations per editor)
- Provide methods to clear decorations

### 5. Implement Debounce Utility
**File**: [src/utils/debounce.ts](src/utils/debounce.ts)

- Create a simple debounce function
- Default delay: 50-100ms
- Used by decoration service to throttle update calls

### 6. Add Theme Presets
**File**: [src/config/themes.ts](src/config/themes.ts)

Define color mappings for each Vim mode in Light, Dark, and High Contrast themes:

**Example structure**:
```typescript
{
  light: {
    Normal: '#000000',
    Insert: '#0066FF',
    Visual: '#FF6600',
    VisualBlock: '#FF6600',
    VisualLine: '#FF6600',
    Replace: '#FF0000'
  },
  dark: { ... },
  highContrast: { ... }
}

7. Update Configuration Schema
File: package.json

Add to contributes.configuration:

{
  "title": "Vim Airline",
  "properties": {
    "vim-airline.enabled": {
      "type": "boolean",
      "default": true,
      "description": "Enable Vim mode indicator"
    },
    "vim-airline.style": {
      "type": "string",
      "enum": ["background", "underline", "textColor"],
      "default": "background",
      "description": "Visual style for the indicator"
    },
    "vim-airline.useSystemTheme": {
      "type": "boolean",
      "default": true,
      "description": "Use preset colors based on VS Code theme"
    },
    "vim-airline.customColors": {
      "type": "object",
      "default": {},
      "description": "Custom color mapping for modes (mode name to hex color)"
    }
  }
}

8. Update Activation Events
File: package.json

Add to activationEvents:

"activationEvents": ["onStartupFinished"]

9. Initialize Extension
File: extension.ts

Create instances of ModeTracker and DecorationService
Subscribe to mode change events from ModeTracker
Call DecorationService to render decorations on mode change
Load user settings and pass to services
Implement setting change listeners to update behavior dynamically

Data Flow
User switches Vim mode
    ↓
Selection change event OR 200ms poll detects change
    ↓
ModeTracker reads VSCodeVim's getAndUpdateModeHandler()
    ↓
Mode change emitted by ModeTracker
    ↓
Debounce utility delays update (50-100ms)
    ↓
DecorationService creates/updates TextEditorDecorationType
    ↓
Decoration applied to editor at cursor position (+1 offset)

Error Handling
VSCodeVim not installed: Show warning notification, disable feature gracefully
VSCodeVim not activated: Catch activation errors, show notification
ModeHandler unavailable: Return undefined, handle gracefully
Missing configuration: Use sensible defaults
Disposed editors: Clean up decorations, handle disposal events
Testing Considerations
Test with VSCodeVim installed and enabled
Test with VSCodeVim disabled (should show notification and disable)
Test with VSCodeVim uninstalled (should show notification and disable)
Test mode switching (Normal ↔ Insert ↔ Visual, etc.)
Test cursor movement with debounce (should see smooth updates, not excessive re-renders)
Test custom settings (style, colors, enable/disable)
Test on different VS Code themes (Light, Dark, High Contrast)
Future Enhancements (Out of Scope)
Terminal indicator support
Cursor IDE support
Multi-cursor indicators
Extended mode support (OperatorPending, SurroundInput, etc.)
Performance optimization for large files
Configurable offset distance
Animation effects
