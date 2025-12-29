# Debugging Guide: No Visual Indicator

If you're seeing the extension in settings but no visual indicator at the cursor, follow this diagnostic guide.

## Step 1: Check the Debug Output

1. Press `F5` to start debugging the extension
2. In the debug VS Code window, open the **Output panel** (Ctrl+` or View → Output)
3. Select **"Vim Airline"** from the dropdown
4. Look for these log messages:

```
Vim Airline: Extension activated successfully
Vim Airline: Config loaded: { style: 'background', ... }
Vim Airline: Mode changed to Insert
Vim Airline: Decoration updated for mode Insert
Vim Airline: Applying decorations for mode Insert Count: 1
```

## Step 2: Identify Where It Fails

Based on the logs, identify which step is missing:

### Issue 1: Extension doesn't activate
**Logs missing:** `"Vim Airline: Extension activated successfully"`

**Solutions:**
- Restart VS Code
- Check if VSCodeVim is installed: Extensions (Ctrl+Shift+X) → search "Vim"
- If VSCodeVim not installed, install it
- Reload VS Code window (Ctrl+Shift+P → Developer: Reload Window)

### Issue 2: Mode not being detected
**Logs show:** `"Vim Airline: ModeHandler not available"` or nothing after "Config loaded"

**This means:** VSCodeVim is not providing mode data

**Solutions:**
1. Verify VSCodeVim is **enabled** (not disabled in Extensions)
2. Open a file in the editor
3. Make sure you're **actually using Vim commands** - press `i` to enter Insert mode
4. Check that Vim mode indicator appears in VS Code status bar (bottom right)
   - Should show something like `-- INSERT --`
5. If no Vim status bar indicator, VSCodeVim is not active
   - Check VSCodeVim settings: is it enabled?
   - Try disabling and re-enabling VSCodeVim

### Issue 3: Mode detected but no decorations applied
**Logs show:** `"Vim Airline: Mode changed to Insert"` BUT NOT `"Vim Airline: Applying decorations"`

**This means:** The debounce or editor check is failing

**Solutions:**
- Make sure you have an **active editor window** with a file open
- Make sure the editor is **in focus** (click on it)
- Check if extension setting is enabled:
  - Settings (Ctrl+,)
  - Search "vim-airline.enabled"
  - Should be `true`

### Issue 4: Decorations applied but not visible
**Logs show:** `"Vim Airline: Applying decorations for mode Insert Count: 1"`

**This could be:**

1. **Color too similar to background**
   - Open Settings (Ctrl+,)
   - Search "vim-airline.customColors"
   - Set a bright, contrasting color:
   ```json
   {
     "vim-airline.customColors": {
       "Normal": "#FF0000",
       "Insert": "#00FF00",
       "Visual": "#0000FF"
     }
   }
   ```

2. **Text not showing because showModeText is "none"**
   - Settings → search "vim-airline.showModeText"
   - Change to "abbreviation" or "full"

3. **Theme incompatibility**
   - Try a different VS Code theme:
     - Settings (Ctrl+,) → search "Color Theme"
     - Switch to a different theme (e.g., "Dark+" or "Light+")
   - Check if indicator appears with different theme

4. **Offset issue - decoration outside visible area**
   - This shouldn't happen with 1-char offset, but if cursor is at EOL:
   - Check extension logs for: `"Range out of bounds"`

## Step 3: Check Configuration

Open the debug console and run:
```typescript
// Check if settings are loading
const config = vscode.workspace.getConfiguration('vim-airline');
console.log('Config:', {
  enabled: config.get('enabled'),
  style: config.get('style'),
  showModeText: config.get('showModeText'),
  customColors: config.get('customColors')
});
```

## Step 4: Enable Verbose Logging

To get even more debug info, you can temporarily add more `console.log()` calls.

Edit [src/services/decorationService.ts](src/services/decorationService.ts) and add:

```typescript
// In buildDecorations() method
console.log('Vim Airline: Building decorations', {
  lineCount: editor.document.lineCount,
  cursorLine: selections[0].active.line,
  cursorChar: selections[0].active.character,
});
```

Then recompile: `pnpm run compile`

## Common Solutions Checklist

- [ ] VSCodeVim is installed
- [ ] VSCodeVim is enabled (not grayed out in Extensions)
- [ ] You have a file open in editor
- [ ] Editor is in focus
- [ ] `vim-airline.enabled` is `true`
- [ ] `vim-airline.showModeText` is not `"none"`
- [ ] You are actually using Vim (press `i` to enter Insert mode)
- [ ] VS Code shows Vim mode indicator in status bar
- [ ] Custom colors are set to bright/contrasting values
- [ ] Theme is not causing color blending (try switching theme)

## Report the Issue

If it still doesn't work, include:
1. **Full output log** from the Output panel
2. **VS Code version**: Ctrl+Shift+P → "About"
3. **VSCodeVim version**: Extensions panel → right-click VSCodeVim → info
4. **Theme**: Settings → search "Color Theme"
5. **Steps to reproduce**: Exactly what you did before it failed
