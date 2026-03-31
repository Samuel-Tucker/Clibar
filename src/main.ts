import { menubar } from 'menubar';
import { app, ipcMain, Notification } from 'electron';
import * as path from 'path';
import * as os from 'os';
import * as fs from 'fs/promises';
import * as pty from 'node-pty';

// Hide dock icon so macOS doesn't tie the app to a single desktop/Space.
app.dock?.hide();

const ICON_PATH = path.join(__dirname, '..', 'assets', 'iconTemplate.png');
const ICON_ALERT_PATH = path.join(__dirname, '..', 'assets', 'iconAlert.png');
const DEFAULT_COLS = 80;
const DEFAULT_ROWS = 24;
const PROMPT_PATTERNS = [/\$\s*$/, /❯\s*$/, />\s*$/, /\]\s*$/, /%\s*$/];

type TerminalSession = {
  id: string;
  title: string;
  ptyProcess: pty.IPty;
  commandRunning: boolean;
  lastCommand: string;
  outputBuffer: string;
  cols: number;
  rows: number;
};

type SessionSnapshot = {
  id: string;
  title: string;
  commandRunning: boolean;
};

type RepoEntry = {
  name: string;
  path: string;
};

const sessions = new Map<string, TerminalSession>();
let activeSessionId: string | null = null;
let alertActive = false;
let alertMessage = '';
let sessionCounter = 0;
let repoIndex: RepoEntry[] = [];

const mb = menubar({
  index: `file://${path.join(__dirname, '..', 'ui', 'index.html')}`,
  browserWindow: {
    width: 780,
    height: 520,
    resizable: true,
    transparent: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    roundedCorners: true,
    backgroundColor: '#00000000',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  },
  icon: ICON_PATH,
  preloadWindow: true,
  showOnAllWorkspaces: true,
  tooltip: 'Clibar',
});

function setAlertIcon(alert: boolean, message = '') {
  if (alert === alertActive && message === alertMessage) {
    return;
  }

  alertActive = alert;
  alertMessage = message;

  const tray = mb.tray;
  if (!tray) {
    return;
  }

  tray.setImage(alert ? ICON_ALERT_PATH : ICON_PATH);
  tray.setToolTip(alert ? `Clibar • done: ${message.slice(0, 40)}` : 'Clibar');
}

mb.on('ready', () => {
  console.log('[clibar] Ready.');

  // Ensure the dropdown window is visible on every desktop/Space.
  const win = mb.window;
  if (win) {
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  createSession();
  buildRepoIndex().then(idx => { repoIndex = idx; });
});

mb.on('show', () => {
  setAlertIcon(false);
  mb.window?.webContents.send('focus-terminal', activeSessionId);
});

function createSession() {
  sessionCounter += 1;

  const shell = process.env.SHELL || '/bin/zsh';
  const cwd = process.cwd() || process.env.HOME || os.homedir();
  const id = `terminal-${Date.now()}-${sessionCounter}`;
  const title = `Terminal ${sessionCounter}`;

  const ptyProcess = pty.spawn(shell, ['-l'], {
    name: 'xterm-256color',
    cols: DEFAULT_COLS,
    rows: DEFAULT_ROWS,
    cwd,
    env: {
      ...process.env,
      TERM: 'xterm-256color',
      CLIBAR: '1',
    } as { [key: string]: string },
  });

  const session: TerminalSession = {
    id,
    title,
    ptyProcess,
    commandRunning: false,
    lastCommand: '',
    outputBuffer: '',
    cols: DEFAULT_COLS,
    rows: DEFAULT_ROWS,
  };

  sessions.set(id, session);
  activeSessionId = id;
  bindSession(session);
  broadcastTabState();

  return session;
}

function bindSession(session: TerminalSession) {
  session.ptyProcess.onData((data: string) => {
    mb.window?.webContents.send('terminal-data', {
      sessionId: session.id,
      data,
    });

    if (!session.commandRunning) {
      return;
    }

    session.outputBuffer += data;
    const lines = session.outputBuffer.split('\n');
    const lastVisibleLine = stripAnsi(lines[lines.length - 1] ?? '').trim();

    for (const pattern of PROMPT_PATTERNS) {
      if (!pattern.test(lastVisibleLine) || session.outputBuffer.length <= 10) {
        continue;
      }

      session.commandRunning = false;
      session.outputBuffer = '';
      broadcastTabState();

      if (!mb.window?.isVisible()) {
        setAlertIcon(true, session.lastCommand);
        if (Notification.isSupported()) {
          new Notification({
            title: 'Clibar',
            body: `Done: ${session.lastCommand.slice(0, 60)}`,
            silent: false,
          }).show();
        }
      }

      mb.window?.webContents.send('command-done', {
        sessionId: session.id,
        command: session.lastCommand,
      });
      break;
    }
  });

  session.ptyProcess.onExit(({ exitCode }) => {
    sessions.delete(session.id);
    mb.window?.webContents.send('terminal-exit', {
      sessionId: session.id,
      exitCode,
    });

    if (sessions.size === 0) {
      createSession();
      return;
    }

    if (activeSessionId === session.id) {
      activeSessionId = Array.from(sessions.keys())[0] ?? null;
      mb.window?.webContents.send('focus-terminal', activeSessionId);
    }

    broadcastTabState();
  });
}

function broadcastTabState() {
  mb.window?.webContents.send('tabs-updated', getTabState());
}

function getTabState() {
  return {
    activeSessionId,
    sessions: Array.from(sessions.values()).map((session): SessionSnapshot => ({
      id: session.id,
      title: session.title,
      commandRunning: session.commandRunning,
    })),
  };
}

function setActiveSession(sessionId: string) {
  if (!sessions.has(sessionId)) {
    return getTabState();
  }

  activeSessionId = sessionId;
  broadcastTabState();
  return getTabState();
}

ipcMain.handle('tabs:get-state', () => getTabState());

ipcMain.handle('tabs:create', () => {
  const session = createSession();
  return {
    ...getTabState(),
    createdSessionId: session.id,
  };
});

ipcMain.handle('tabs:set-active', (_event, sessionId: string) => setActiveSession(sessionId));

ipcMain.handle('tabs:rename', (_event, sessionId: string, title: string) => {
  const session = sessions.get(sessionId);
  if (!session) {
    return getTabState();
  }

  const trimmed = title.trim();
  if (trimmed) {
    session.title = trimmed;
    broadcastTabState();
  }

  return getTabState();
});

ipcMain.handle('tabs:close', (_event, sessionId: string) => {
  const session = sessions.get(sessionId);
  if (!session) {
    return getTabState();
  }

  sessions.delete(sessionId);
  session.ptyProcess.kill();

  if (sessions.size === 0) {
    const replacement = createSession();
    return {
      ...getTabState(),
      createdSessionId: replacement.id,
    };
  }

  if (activeSessionId === sessionId) {
    activeSessionId = Array.from(sessions.keys())[0] ?? null;
    mb.window?.webContents.send('focus-terminal', activeSessionId);
  }

  broadcastTabState();
  return getTabState();
});

ipcMain.on('terminal-input', (_event, payload: { sessionId: string; data: string }) => {
  sessions.get(payload.sessionId)?.ptyProcess.write(payload.data);
});

ipcMain.on('command-submitted', (_event, payload: { sessionId: string; command: string }) => {
  const session = sessions.get(payload.sessionId);
  const trimmed = payload.command.trim();

  if (!session || !trimmed) {
    return;
  }

  session.lastCommand = trimmed;
  session.commandRunning = true;
  session.outputBuffer = '';
  setAlertIcon(false);
  broadcastTabState();
});

ipcMain.on('terminal-resize', (_event, payload: { sessionId: string; cols: number; rows: number }) => {
  const session = sessions.get(payload.sessionId);
  if (!session) {
    return;
  }

  session.cols = payload.cols;
  session.rows = payload.rows;
  session.ptyProcess.resize(payload.cols, payload.rows);
});

ipcMain.on('hide-window', () => {
  mb.hideWindow();
});

/* ── Repo index ────────────────────────────────────────── */

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.build', '.Trash', '.DS_Store', 'archive']);

function expandHomeDir(inputPath: string) {
  if (inputPath === '~') {
    return os.homedir();
  }

  if (inputPath.startsWith('~/')) {
    return path.join(os.homedir(), inputPath.slice(2));
  }

  return inputPath;
}

function getRepoRoots() {
  const envRoots = process.env.CLIBAR_PROJECTS
    ?.split(',')
    .map(root => root.trim())
    .filter(Boolean);

  const roots = envRoots && envRoots.length > 0
    ? envRoots
    : [
        '~/Projects',
        '~/Developer',
        '~/code',
        '~/src',
        '~/repos',
      ];

  return Array.from(
    new Set(
      roots.map(root => path.resolve(expandHomeDir(root))),
    ),
  );
}

async function readDirectories(rootPath: string) {
  try {
    await fs.access(rootPath);
    return await fs.readdir(rootPath, { withFileTypes: true });
  } catch {
    return [];
  }
}

async function buildRepoIndex(): Promise<RepoEntry[]> {
  const entries: RepoEntry[] = [];
  const seenPaths = new Set<string>();

  for (const rootPath of getRepoRoots()) {
    const topLevel = await readDirectories(rootPath);
    for (const d of topLevel) {
      if (!d.isDirectory() || SKIP_DIRS.has(d.name) || d.name.startsWith('.')) continue;
      const fullPath = path.join(rootPath, d.name);

      if (!seenPaths.has(fullPath)) {
        seenPaths.add(fullPath);
        entries.push({ name: d.name, path: fullPath });
      }

      // Scan one level deeper for nested projects
      const subLevel = await readDirectories(fullPath);
      for (const sd of subLevel) {
        if (!sd.isDirectory() || SKIP_DIRS.has(sd.name) || sd.name.startsWith('.')) continue;
        const nestedPath = path.join(fullPath, sd.name);
        if (seenPaths.has(nestedPath)) {
          continue;
        }

        seenPaths.add(nestedPath);
        entries.push({
          name: `${d.name}/${sd.name}`,
          path: nestedPath,
        });
      }
    }
  }

  return entries;
}

ipcMain.handle('repos:get-index', async () => {
  // Re-scan each time the finder opens — fast enough (<50ms)
  repoIndex = await buildRepoIndex();
  return repoIndex;
});

ipcMain.handle('repos:cd', (_event, repoPath: string) => {
  if (!activeSessionId) return false;
  const session = sessions.get(activeSessionId);
  if (!session) return false;

  // Ctrl+U clears the current line, then cd into the repo.
  // Strip control characters to prevent PTY injection, then single-quote
  // to block command substitution ($(), backticks).
  const safe = repoPath.replace(/[\x00-\x1f\x7f]/g, '').replace(/'/g, "'\\''");
  session.ptyProcess.write('\x15');
  session.ptyProcess.write(`cd '${safe}'\r`);

  session.lastCommand = `cd ${path.basename(repoPath)}`;
  session.commandRunning = true;
  session.outputBuffer = '';
  broadcastTabState();
  return true;
});

/* ── Cleanup ──────────────────────────────────────────── */

mb.app.on('will-quit', () => {
  for (const session of sessions.values()) {
    session.ptyProcess.kill();
  }
});

function stripAnsi(input: string): string {
  return input.replace(/\x1B(?:[@-Z\-_]|\[[0-?]*[ -/]*[@-~])/g, '');
}
