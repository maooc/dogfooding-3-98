import { NoteFile, NoteContent, FileEvent } from './types';

export interface ElectronAPI {
  getNotesDir: () => Promise<string>;
  listNotes: () => Promise<NoteFile[]>;
  readNote: (filePath: string) => Promise<NoteContent>;
  saveNote: (filePath: string, content: string) => Promise<void>;
  createNote: (filePath: string, content?: string) => Promise<NoteFile>;
  deleteItem: (filePath: string) => Promise<void>;
  renameItem: (oldPath: string, newName: string) => Promise<NoteFile>;
  createFolder: (folderPath: string) => Promise<NoteFile>;
  onFileChange: (callback: (event: FileEvent) => void) => () => void;
  showItemInFolder: (filePath: string) => Promise<void>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
