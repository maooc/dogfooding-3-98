import { contextBridge, ipcRenderer } from 'electron';
import type { ElectronAPI } from '../shared/api.js';
import type { NoteFile, NoteContent, FileEvent } from '../shared/types.js';

const electronAPI: ElectronAPI = {
  getNotesDir: () => ipcRenderer.invoke('get-notes-dir'),

  listNotes: () => ipcRenderer.invoke('list-notes'),

  readNote: (filePath: string) => ipcRenderer.invoke('read-note', filePath),

  saveNote: (filePath: string, content: string) =>
    ipcRenderer.invoke('save-note', filePath, content),

  createNote: (filePath: string, content?: string) =>
    ipcRenderer.invoke('create-note', filePath, content),

  deleteItem: (filePath: string) => ipcRenderer.invoke('delete-item', filePath),

  renameItem: (oldPath: string, newName: string) =>
    ipcRenderer.invoke('rename-item', oldPath, newName),

  createFolder: (folderPath: string) => ipcRenderer.invoke('create-folder', folderPath),

  onFileChange: (callback: (event: FileEvent) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, fileEvent: FileEvent) => {
      callback(fileEvent);
    };
    ipcRenderer.on('file-change', handler);
    return () => {
      ipcRenderer.removeListener('file-change', handler);
    };
  },

  showItemInFolder: (filePath: string) => ipcRenderer.invoke('show-item-in-folder', filePath),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
