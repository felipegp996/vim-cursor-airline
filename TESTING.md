# Testing Guide for Vim Airline Extension

## Overview

This document outlines how to test the Vim Airline extension for VS Code. Testing is divided into three categories:
1. **Unit Tests** - Individual component tests
2. **Manual Integration Tests** - Full extension behavior testing
3. **End-to-End Flow** - Complete Vim mode indicator workflow

---

## 1. Running Unit Tests

### Prerequisites
- `pnpm` installed
- Dependencies installed (`pnpm install`)

### Run All Tests
```bash
pnpm test
```

### Tests Included

#### Debounce Utility Tests (`src/test/debounce.test.ts`)
- ✅ Verifies debounce delays function execution
- ✅ Confirms timer resets on consecutive calls
- ✅ Validates arguments are passed correctly

#### Mode Enum Tests (`src/test/modeEnum.test.ts`)
- ✅ Checks all Mode enum values are correct
- ✅ Validates `modeToString()` conversion
- ✅ Validates `stringToMode()` conversion
- ✅ Confirms conversions are reversible
- ✅ Handles invalid mode strings gracefully

#### Theme Presets Tests (`src/test/themes.test.ts`)
- ✅ Verifies all themes exist (Light, Dark, High Contrast)
- ✅ Confirms each theme has colors for all modes
- ✅ Validates hex color format
- ✅ Tests `getThemePreset()` for each theme
- ✅ Tests fallback behavior for unknown themes
- ✅ Tests `getModeColor()` color retrieval

---

## 2. Manual Integration Testing

### Setup for Manual Testing

1. **Install Dependencies**
   ```bash
   pnpm install
   ```

2. **Install VSCodeVim Extension** in your test VS Code instance
   - Open VS Code Extensions (Ctrl+Shift+X)
   - Search for "Vim"
   - Install the official VSCodeVim extension by vscodevim

3. **Run the Extension in Debug Mode**
   - Press `F5` in VS Code (or use Run → Start Debugging)
   - A new VS Code window will open with the extension loaded
   - Check the Output panel (View → Output) for console logs
   - Look for: `"Vim Airline: Extension activated successfully"`

### Test Scenario 1: Mode Change Detection

**Steps:**
1. Open a file in the debug VS Code window
2. Make sure you're in Normal mode (press Escape if in Insert)
3. Check if you see a visual indicator (colored character at cursor)
4. Press `i` to enter Insert mode
5. Verify the indicator changes color/style
6. Press `Escape` to return to Normal mode
7. Verify the indicator changes back

**Expected Result:**
- Indicator should appear at cursor position with a slight offset (1 character ahead)
- Color should change when switching modes (default: blue for Insert, dark for Normal)
- No console errors in Output panel

### Test Scenario 2: Style Customization

**Steps:**
1. Open VS Code Settings (Ctrl+,)
2. Search for "vim-airline"
3. Test each style option:
   - Set `vim-airline.style` to `"background"` → should show colored background
   - Set `vim-airline.style` to `"underline"` → should show colored border/underline
   - Set `vim-airline.style` to `"textColor"` → should show colored text in bold
4. Verify each style renders correctly

**Expected Result:**
- Visual indicator should update immediately when style changes
- All three styles should be visible and distinct

### Test Scenario 3: Custom Colors

**Steps:**
1. Open VS Code Settings JSON (Ctrl+Shift+P → Preferences: Open Settings JSON)
2. Add custom colors:
   ```json
   "vim-airline.customColors": {
     "Normal": "#FF0000",
     "Insert": "#00FF00",
     "Visual": "#0000FF"
   }
   ```
3. Save settings
4. Switch through modes (Normal → Insert → Visual)
5. Verify colors match your custom configuration

**Expected Result:**
- Custom colors should override theme presets
- Colors should update immediately on file save

### Test Scenario 4: Theme Switching

**Steps:**
1. Open VS Code Settings (Ctrl+,)
2. Search for "Color Theme"
3. Switch between themes:
   - Light Theme
   - Dark Theme
   - High Contrast Theme
4. In each theme, switch Vim modes
5. Verify the indicator colors are appropriate for each theme

**Expected Result:**
- Colors should adjust automatically based on active theme
- Light theme colors should be dark/visible on light backgrounds
- Dark theme colors should be light/visible on dark backgrounds

### Test Scenario 5: Multiple Cursors

**Steps:**
1. Create multiple cursors (Ctrl+D or Ctrl+Alt+Down)
2. Switch Vim modes
3. Verify decorations appear at all cursor positions (or just primary, depending on implementation)

**Expected Result:**
- Indicator should appear at primary cursor position at minimum
- No errors in console

### Test Scenario 6: VSCodeVim Unavailable

**Steps:**
1. Open the debug VS Code instance
2. Disable VSCodeVim extension (Extensions → VSCodeVim → Disable)
3. Open a file in the editor
4. Check the notification area

**Expected Result:**
- Warning notification: "VSCodeVim extension not found..."
- Extension should deactivate gracefully
- No decorations should appear
- No console errors

### Test Scenario 7: Performance with Large Files

**Steps:**
1. Open a large file (10K+ lines)
2. Scroll through the file
3. Switch Vim modes frequently
4. Monitor the Output panel for performance

**Expected Result:**
- Debounce should prevent excessive decoration updates
- No noticeable lag when switching modes
- Extension should remain responsive

---

## 3. End-to-End Flow Checklist

Use this checklist to verify the complete workflow:

```
[ ] Prerequisites
  [ ] VSCodeVim extension is installed and enabled
  [ ] Extension compiles without errors (pnpm run compile)
  [ ] No TypeScript errors

[ ] Activation
  [ ] Extension activates on startup (F5 to debug)
  [ ] Console logs "Extension activated successfully"
  [ ] No warning notifications appear (unless VSCodeVim missing)

[ ] Mode Tracking
  [ ] Entering Insert mode shows indicator
  [ ] Leaving Insert mode removes/changes indicator
  [ ] Visual/VisualBlock/VisualLine modes work correctly
  [ ] Replace mode indicator displays
  [ ] Cursor position tracking is accurate with 1 char offset

[ ] Visual Feedback
  [ ] Indicator is visible in light theme
  [ ] Indicator is visible in dark theme
  [ ] Indicator is visible in high contrast theme
  [ ] All three styles render correctly
  [ ] Custom colors apply when configured
  [ ] No visual artifacts or overlapping text

[ ] Settings
  [ ] `vim-airline.enabled` true/false controls feature
  [ ] `vim-airline.style` changes visual appearance
  [ ] `vim-airline.useSystemTheme` toggles theme auto-detection
  [ ] `vim-airline.customColors` applies custom colors

[ ] Stability
  [ ] No console errors during normal operation
  [ ] Extension handles rapid mode switching
  [ ] Extension handles file switching
  [ ] No memory leaks (check after extended use)
  [ ] Graceful shutdown on window close

[ ] Edge Cases
  [ ] Empty files display correctly
  [ ] Files with no trailing newline display correctly
  [ ] Cursor at end of line displays correctly (offset not out of bounds)
  [ ] Multi-cursor scenarios work as expected
```

---

## 4. Debugging Tips

### Enable Debug Logging

Edit [src/extension.ts](src/extension.ts) and add more `console.log()` statements:

```typescript
console.log('Mode changed to:', Mode[mode]);
console.log('Current decorations:', decorations.length);
```

### Check VS Code Output

1. In debug VS Code window, open Output panel (Ctrl+`)
2. Select "Vim Airline" from the dropdown
3. Look for log messages and errors

### Inspect Configuration

In the debug console, run:
```typescript
const config = vscode.workspace.getConfiguration('vim-airline');
console.log(config);
```

### Check Active Editor

```typescript
const editor = vscode.window.activeTextEditor;
console.log('Active editor:', editor?.document.fileName);
console.log('Cursor position:', editor?.selection.active);
```

---

## 5. Known Limitations & Workarounds

| Issue | Workaround |
|-------|-----------|
| Indicator not visible | Increase custom color brightness, check theme-specific colors |
| Performance lag on huge files | This is a VS Code limitation with text decorations |
| Mode not detected | Ensure VSCodeVim is installed and enabled |
| Decorations flicker | Increase debounce delay if too aggressive |

---

## 6. Reporting Issues

When reporting issues, include:
1. Output log from extension (copy from Output panel)
2. Configuration settings (dump `vim-airline.*` settings)
3. Steps to reproduce
4. VS Code version (`Code --version`)
5. VSCodeVim version (from Extensions panel)
