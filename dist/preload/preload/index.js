import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipc.js';
const ipcApi = {
    getFileTree: () => ipcRenderer.invoke(IPC_CHANNELS.GET_FILE_TREE),
    getNoteContent: (noteId) => ipcRenderer.invoke(IPC_CHANNELS.GET_NOTE_CONTENT, noteId),
    saveNoteContent: (noteId, content) => ipcRenderer.invoke(IPC_CHANNELS.SAVE_NOTE_CONTENT, noteId, content),
    createNote: (parentPath, name, isDirectory) => ipcRenderer.invoke(IPC_CHANNELS.CREATE_NOTE, parentPath, name, isDirectory),
    deleteNote: (notePath) => ipcRenderer.invoke(IPC_CHANNELS.DELETE_NOTE, notePath),
    renameNote: (notePath, newName) => ipcRenderer.invoke(IPC_CHANNELS.RENAME_NOTE, notePath, newName),
    getOutline: (content) => ipcRenderer.invoke(IPC_CHANNELS.GET_OUTLINE, content),
    onFileTreeChange: (callback) => {
        const handler = (_, event) => callback(event);
        ipcRenderer.on(IPC_CHANNELS.ON_FILE_TREE_CHANGE, handler);
        return () => {
            ipcRenderer.removeListener(IPC_CHANNELS.ON_FILE_TREE_CHANGE, handler);
        };
    },
};
contextBridge.exposeInMainWorld('ipcApi', ipcApi);
//# sourceMappingURL=index.js.map