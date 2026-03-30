# Clibar

Clibar is a compact macOS menubar terminal built with Electron, `node-pty`, and `xterm.js`.

It opens as a dropdown from the menu bar and gives you a fast terminal workspace with:

- multiple terminal tabs
- inline tab rename/close controls
- native completion notifications
- a repo finder for projects under `~/Projects`
- a one-click Helper shortcut that opens `~/Projects/sam-helper` and runs `claude`

## Requirements

- macOS
- Node.js
- npm

## Install

```bash
npm install
```

If native modules need rebuilding:

```bash
npm run rebuild
```

## Run

```bash
npm start
```

For a development launch:

```bash
npm run dev
```

## Build

```bash
npm run build
```

Compiled output is written to `dist/`.

## Keyboard Shortcuts

- `Cmd+K` opens the repo finder
- `Cmd+T` creates a new terminal tab
- `Esc` closes the repo finder or hides the window
- double-click a tab to rename it

## Project Layout

```text
src/
  main.ts
ui/
  index.html
assets/
```

## Notes

- Local runtime state is ignored via `.gitignore` and is not intended for GitHub.
- The repo finder scans one and two levels deep under `~/Projects`.
- The Helper button launches the `claude` CLI from `~/Projects/sam-helper`.

## Docs

- [LAUNCH.md](./LAUNCH.md) for local run notes
- [RELEASE_NOTES.md](./RELEASE_NOTES.md) for the current release summary
