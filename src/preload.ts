import { contextBridge, ipcRenderer, shell } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  getDiagnostics: () => ipcRenderer.invoke('get-diagnostics'),
  getHealth: () => ipcRenderer.invoke('get-health'),
  getLastCrash: () => ipcRenderer.invoke('get-last-crash'),
  clearLogs: () => ipcRenderer.invoke('clear-logs'),
  getLogDirectory: () => ipcRenderer.invoke('get-log-directory'),
  simulateCrash: () => ipcRenderer.invoke('simulate-crash'),
  openExternal: (url: string) => shell.openExternal(url)
});

// Log that preload script has loaded
console.log('Preload script loaded successfully');
