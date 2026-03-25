# Clibar — Launch Guide

A compact toolbar/dropdown terminal-style app for TerminalX task execution.

## Quick Start

```bash
# Install dependencies (already done)
npm install

# Build and run
npm start
```

## What You'll See

1. **Menubar Icon** — Click the terminal icon in your macOS menubar
2. **Dropdown UI** — Compact 480×600 terminal-style interface
3. **Task Composer** — Type tasks and hit Enter
4. **Background Runner** — Tasks execute with progress updates
5. **Notifications** — Native notifications on completion

## Features

- **Central Task Input**: Terminal-like command entry
- **Background Runner**: Simulates async work (shaped for future Codex integration)
- **Progress Tracking**: Real-time progress bar and status
- **Task History**: Last 10 tasks with status
- **Native Notifications**: System notifications on completion/failure
- **State Compatibility**: Preserves existing `state/runtime/launches` structure

## Architecture

```
src/
  main.ts     # Electron menubar setup + IPC handlers
  runner.ts   # Task runner abstraction (simulated → future Codex)
  state.ts    # State manager (compatible with existing state/)
ui/
  index.html  # Dropdown UI
  styles.css  # Calm, premium terminal styling
  renderer.js # Frontend logic
```

## Keyboard Shortcuts

- `Enter` — Submit task
- `Esc` — Hide window

## Development

```bash
# Rebuild after changes
npm run build

# Run
npm start
```

## Future Integration Points

The `TaskRunner` class in `src/runner.ts` is designed for future Codex integration:
- Swap `simulateAsyncWork()` for actual Codex API calls
- Add provider-specific execution paths
- Maintain same callback interface for UI compatibility
