import { contextBridge, ipcRenderer } from 'electron'
import { FileSystemAPI, FileNodeType } from '../shared/types.js'

const fileSystemAPI: FileSystemAPI = {
  getFileTree: () => ipcRenderer.invoke('getFileTree'),
  getRootPath: () => ipcRenderer.invoke('getRootPath'),
  createFile: (name: string, parentPath: string) => ipcRenderer.invoke('createFile', name, parentPath),
  createFolder: (name: string, parentPath: string) => ipcRenderer.invoke('createFolder', name, parentPath),
  readFile: (path: string) => ipcRenderer.invoke('readFile', path),
  saveFile: (path: string, content: string) => ipcRenderer.invoke('saveFile', path, content),
  renameNode: (oldPath: string, oldId: string, newName: string) =>
    ipcRenderer.invoke('renameNode', oldPath, oldId, newName),
  deleteNode: (path: string, type: FileNodeType) => ipcRenderer.invoke('deleteNode', path, type)
}

contextBridge.exposeInMainWorld('fileSystem', fileSystemAPI)