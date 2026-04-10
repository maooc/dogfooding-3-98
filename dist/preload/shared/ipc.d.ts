import type { NoteFile, NoteContent, OutlineItem, FileOperationResult, FileTreeChangeEvent } from './types.js';
export declare const IPC_CHANNELS: {
    readonly GET_FILE_TREE: "notes:get-file-tree";
    readonly GET_NOTE_CONTENT: "notes:get-note-content";
    readonly SAVE_NOTE_CONTENT: "notes:save-note-content";
    readonly CREATE_NOTE: "notes:create-note";
    readonly DELETE_NOTE: "notes:delete-note";
    readonly RENAME_NOTE: "notes:rename-note";
    readonly GET_OUTLINE: "notes:get-outline";
    readonly ON_FILE_TREE_CHANGE: "notes:on-file-tree-change";
};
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
//# sourceMappingURL=ipc.d.ts.map