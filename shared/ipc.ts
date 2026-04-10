import type { NoteFile, NoteContent, OutlineItem, FileOperationResult, FileTreeChangeEvent } from './types.js';

export const IPC_CHANNELS = {
  GET_FILE_TREE: 'notes:get-file-tree',
  GET_NOTE_CONTENT: 'notes:get-note-content',
  SAVE_NOTE_CONTENT: 'notes:save-note-content',
  CREATE_NOTE: 'notes:create-note',
  DELETE_NOTE: 'notes:delete-note',
  RENAME_NOTE: 'notes:rename-note',
  GET_OUTLINE: 'notes:get-outline',
  ON_FILE_TREE_CHANGE: 'notes:on-file-tree-change',
} as const;

export interface IpcApi {
  getFileTree: () => Promise<NoteFile[]>;
  getNoteContent: (noteId: string) => Promise<NoteContent | null>;
  saveNoteContent: (noteId: string, content: string) => Promise<FileOperationResult>;
  createNote: (parentPath: string | null, name: string, isDirectory: boolean) => Promise<FileOperationResult>;
  deleteNote: (notePath: string) => Promise<FileOperationResult>;
  renameNote: (notePath: string, newName: string) => Promise<FileOperationResult>;
  getOutline: (content: string) => Promise<OutlineItem[]>;
  onFileTreeChange: (callback: (event: FileTreeChangeEvent) => void) => () => void;
}

declare global {
  interface Window {
    ipcApi: IpcApi;
  }
}
