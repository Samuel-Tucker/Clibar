import { menubar } from 'menubar';
import { ipcMain, Notification, nativeImage, Tray } from 'electron';
import * as path from 'path';
import { TaskRunner } from './runner';
import { StateManager } from './state';

const ICON_PATH = path.join(__dirname, '..', 'assets', 'iconTemplate.svg');

const mb = menubar({
  index: `file://${path.join(__dirname, '..', 'ui', 'index.html')}`,
  browserWindow: {
    width: 480,
    height: 600,
    resizable: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  },
  icon: ICON_PATH,
  preloadWindow: true,
  showOnAllWorkspaces: false,
  tooltip: 'Clibar — TerminalX Task Runner',
});

const runner = new TaskRunner();
const state = new StateManager();

mb.on('ready', () => {
  console.log('[clibar] Ready. Click the menubar icon to open.');
  
  // Check for existing running tasks from state
  const running = state.getRunningTasks();
  if (running.length > 0) {
    console.log(`[clibar] Restored ${running.length} running task(s) from state`);
  }
});

mb.on('show', () => {
  // Notify renderer of current tasks
  mb.window?.webContents.send('tasks:update', state.getAllTasks());
});

// IPC handlers
ipcMain.handle('task:submit', async (_event, taskInput: string) => {
  const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  
  // Create task record
  state.createTask({
    id: taskId,
    input: taskInput,
    status: 'queued',
    createdAt: new Date().toISOString(),
  });

  // Start background work
  runner.execute(taskId, taskInput, {
    onStart: () => {
      state.updateTask(taskId, { status: 'running', startedAt: new Date().toISOString() });
      mb.window?.webContents.send('task:update', state.getTask(taskId));
    },
    onProgress: (progress: number, message: string) => {
      state.updateTask(taskId, { progress, progressMessage: message });
      mb.window?.webContents.send('task:update', state.getTask(taskId));
    },
    onComplete: (result: any) => {
      state.updateTask(taskId, { 
        status: 'completed', 
        completedAt: new Date().toISOString(),
        result 
      });
      mb.window?.webContents.send('task:update', state.getTask(taskId));
      showNotification('Task Complete', taskInput.slice(0, 50));
    },
    onError: (error: string) => {
      state.updateTask(taskId, { 
        status: 'failed', 
        failedAt: new Date().toISOString(),
        error 
      });
      mb.window?.webContents.send('task:update', state.getTask(taskId));
      showNotification('Task Failed', error.slice(0, 50));
    },
  });

  return taskId;
});

ipcMain.handle('tasks:list', () => {
  return state.getAllTasks();
});

ipcMain.handle('task:cancel', (_event, taskId: string) => {
  runner.cancel(taskId);
  state.updateTask(taskId, { status: 'cancelled', cancelledAt: new Date().toISOString() });
  return true;
});

ipcMain.handle('app:hide', () => {
  mb.hideWindow();
});

function showNotification(title: string, body: string) {
  // In-app notification already sent via IPC
  // Native notification as fallback
  if (Notification.isSupported()) {
    new Notification({
      title,
      body: body.length > 50 ? body.slice(0, 50) + '...' : body,
      silent: false,
    }).show();
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  runner.cleanup();
  process.exit(0);
});
