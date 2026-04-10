import { contextBridge, ipcRenderer } from 'electron';
const electronAPI = {
    getNotesDir: () => ipcRenderer.invoke('get-notes-dir'),
    listNotes: () => ipcRenderer.invoke('list-notes'),
    readNote: (filePath) => ipcRenderer.invoke('read-note', filePath),
    saveNote: (filePath, content) => ipcRenderer.invoke('save-note', filePath, content),
    createNote: (filePath, content) => ipcRenderer.invoke('create-note', filePath, content),
    deleteItem: (filePath) => ipcRenderer.invoke('delete-item', filePath),
    renameItem: (oldPath, newName) => ipcRenderer.invoke('rename-item', oldPath, newName),
    createFolder: (folderPath) => ipcRenderer.invoke('create-folder', folderPath),
    onFileChange: (callback) => {
        const handler = (_event, fileEvent) => {
            callback(fileEvent);
        };
        ipcRenderer.on('file-change', handler);
        return () => {
            ipcRenderer.removeListener('file-change', handler);
        };
    },
    showItemInFolder: (filePath) => ipcRenderer.invoke('show-item-in-folder', filePath),
};
contextBridge.exposeInMainWorld('electronAPI', electronAPI);
