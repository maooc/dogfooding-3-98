import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipc.js';
import type { IpcApi } from '../shared/ipc.js';

const ipcApi: IpcApi = {
  getFileTree: () => ipcRenderer.invoke(IPC_CHANNELS.GET_FILE_TREE),
  getNoteContent: (noteId: string) => ipcRenderer.invoke(IPC_CHANNELS.GET_NOTE_CONTENT, noteId),
  saveNoteContent: (noteId: string, content: string) => 
    ipcRenderer.invoke(IPC_CHANNELS.SAVE_NOTE_CONTENT, noteId, content),
  createNote: (parentPath: string | null, name: string, isDirectory: boolean) => 
    ipcRenderer.invoke(IPC_CHANNELS.CREATE_NOTE, parentPath, name, isDirectory),
  deleteNote: (notePath: string) => ipcRenderer.invoke(IPC_CHANNELS.DELETE_NOTE, notePath),
  renameNote: (notePath: string, newName: string) => 
    ipcRenderer.invoke(IPC_CHANNELS.RENAME_NOTE, notePath, newName),
  getOutline: (content: string) => ipcRenderer.invoke(IPC_CHANNELS.GET_OUTLINE, content),
  onFileTreeChange: (callback) => {
    const handler = (_: unknown, event: unknown) => callback(event as Parameters<typeof callback>[0]);
    ipcRenderer.on(IPC_CHANNELS.ON_FILE_TREE_CHANGE, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.ON_FILE_TREE_CHANGE, handler);
    };
  },
};

contextBridge.exposeInMainWorld('ipcApi', ipcApi);
