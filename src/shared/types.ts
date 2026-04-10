export type FileNodeType = 'file' | 'folder'

export interface FileNode {
  id: string
  name: string
  type: FileNodeType
  path: string
  parentPath: string
  children?: FileNode[]
  content?: string
  expanded?: boolean
  createdAt: number
  updatedAt: number
}

export interface NoteOutlineItem {
  id: string
  text: string
  level: number
}

export interface AppState {
  fileTree: FileNode[]
  currentNoteId: string | null
  sidebarVisible: boolean
  outlineVisible: boolean
}

export type AppAction =
  | { type: 'SET_FILE_TREE'; payload: FileNode[] }
  | { type: 'SET_CURRENT_NOTE'; payload: string | null }
  | { type: 'ADD_NODE'; payload: FileNode }
  | { type: 'UPDATE_NODE'; payload: { id: string; content?: string; name?: string; path?: string; expanded?: boolean } }
  | { type: 'DELETE_NODE'; payload: string }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'TOGGLE_OUTLINE' }
  | { type: 'TOGGLE_FOLDER'; payload: string }

export interface FileSystemAPI {
  getFileTree: () => Promise<FileNode[]>
  getRootPath: () => Promise<string>
  createFile: (name: string, parentPath: string) => Promise<FileNode>
  createFolder: (name: string, parentPath: string) => Promise<FileNode>
  readFile: (path: string) => Promise<string>
  saveFile: (path: string, content: string) => Promise<void>
  renameNode: (oldPath: string, oldId: string, newName: string) => Promise<FileNode>
  deleteNode: (path: string, type: FileNodeType) => Promise<void>
}

declare global {
  interface Window {
    fileSystem: FileSystemAPI
  }
}