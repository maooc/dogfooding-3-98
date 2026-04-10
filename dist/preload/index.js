import { contextBridge, ipcRenderer } from 'electron';
const fileSystemAPI = {
    getFileTree: () => ipcRenderer.invoke('getFileTree'),
    getRootPath: () => ipcRenderer.invoke('getRootPath'),
    createFile: (name, parentPath) => ipcRenderer.invoke('createFile', name, parentPath),
    createFolder: (name, parentPath) => ipcRenderer.invoke('createFolder', name, parentPath),
    readFile: (path) => ipcRenderer.invoke('readFile', path),
    saveFile: (path, content) => ipcRenderer.invoke('saveFile', path, content),
    renameNode: (oldPath, oldId, newName) => ipcRenderer.invoke('renameNode', oldPath, oldId, newName),
    deleteNode: (path, type) => ipcRenderer.invoke('deleteNode', path, type)
};
contextBridge.exposeInMainWorld('fileSystem', fileSystemAPI);
