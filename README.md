# Clibar

Clibar is a compact macOS menubar terminal built with Electron, `node-pty`, and `xterm.js`.

## Demo

[![Clibar demo](./assets/promo/clibar-readme-preview.gif)](./assets/promo/clibar-readme-demo.mp4)

Short walkthrough: dropdown terminal, sticky mode, and tabbed agent workflows.

It opens as a dropdown from the menu bar and provides:

- multiple terminal tabs with inline rename and close controls
- native completion notifications when commands finish
- a configurable repo finder opened with `Cmd+K`
- project scanning across `~/Projects`, `~/Developer`, `~/code`, `~/src`, and `~/repos` by default
- optional extra project directories via `CLIBAR_PROJECTS`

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
- The repo finder scans the default project directories and any extra paths supplied in `CLIBAR_PROJECTS`.
- The scan includes one level of nesting beneath each configured project root.

## Docs

- [LAUNCH.md](./LAUNCH.md) for local run notes
- [RELEASE_NOTES.md](./RELEASE_NOTES.md) for the current release summary
