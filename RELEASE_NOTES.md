# Release Notes

## 0.2.0

This release turns Clibar into a terminal-first macOS menubar app.

### Added

- multi-tab terminal sessions backed by `node-pty`
- `xterm.js` renderer with fit support
- native completion notifications and tray alert state
- repo finder for projects under `~/Projects`
- Helper shortcut for `~/Projects/sam-helper`
- menubar icons for normal and alert states

### Changed

- replaced the earlier task-runner UI with a real terminal workflow
- moved the renderer UI into a single `ui/index.html` entrypoint
- updated dependencies for Electron terminal usage
- ignored the local `state/` runtime directory so task data stays out of Git

### Removed

- simulated task runner abstraction
- legacy state manager
- old split renderer assets (`ui/renderer.js`, `ui/styles.css`)

### Verification

- `npm run build`
