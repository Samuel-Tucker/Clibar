import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';

const homedir = require('os').homedir() as string;

const INVOKE_CHANNELS = new Set([
  'tabs:get-state',
  'tabs:create',
  'tabs:set-active',
  'tabs:rename',
  'tabs:close',
  'repos:get-index',
  'repos:cd',
]);

const SEND_CHANNELS = new Set([
  'terminal-input',
  'command-submitted',
  'terminal-resize',
  'hide-window',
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
