import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';

// In sandboxed preload, require('os') is unavailable. Use process.env instead.
const homedir = process.env.HOME || process.env.USERPROFILE || '/';

const INVOKE_CHANNELS = new Set([
  'tabs:get-state',
  'tabs:create',
  'tabs:set-active',
  'tabs:rename',
  'tabs:close',
  'window:get-sticky',
  'window:set-sticky',
  'repos:get-index',
  'repos:cd',
  'git:info',
]);

const SEND_CHANNELS = new Set([
  'terminal-input',
  'command-submitted',
  'terminal-resize',
  'hide-window',
  'reveal-in-finder',
]);

const ON_CHANNELS = new Set([
  'tabs-updated',
  'terminal-data',
  'terminal-exit',
  'focus-terminal',
  'command-done',
]);

contextBridge.exposeInMainWorld('clibar', {
  invoke(channel: string, ...args: any[]) {
    if (!INVOKE_CHANNELS.has(channel)) {
      throw new Error(`Unsupported invoke channel: ${channel}`);
    }

    return ipcRenderer.invoke(channel, ...args);
  },
  send(channel: string, ...args: any[]) {
    if (!SEND_CHANNELS.has(channel)) {
      throw new Error(`Unsupported send channel: ${channel}`);
    }

    ipcRenderer.send(channel, ...args);
  },
  on(channel: string, callback: (...args: any[]) => void) {
    if (!ON_CHANNELS.has(channel)) {
      throw new Error(`Unsupported on channel: ${channel}`);
    }

    const listener = (_event: IpcRendererEvent, ...args: any[]) => callback(...args);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  },
  homedir,
});
