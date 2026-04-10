import type { NoteFile, NoteContent, OutlineItem, FileOperationResult, FileTreeChangeEvent } from '../shared/types.js';
export declare class FileService {
    private notesDir;
    private watchers;
    private onFileTreeChangeCallback;
    constructor();
    private ensureNotesDir;
    setOnFileTreeChange(callback: (event: FileTreeChangeEvent) => void): void;
    private setupWatcher;
    getFileTree(): Promise<NoteFile[]>;
    private buildFileTree;
    getNoteContent(noteId: string): Promise<NoteContent | null>;
    saveNoteContent(noteId: string, content: string): Promise<FileOperationResult>;
    createNote(parentPath: string | null, name: string, isDirectory: boolean): Promise<FileOperationResult>;
    deleteNote(notePath: string): Promise<FileOperationResult>;
    renameNote(notePath: string, newName: string): Promise<FileOperationResult>;
    getOutline(content: string): OutlineItem[];
    cleanup(): void;
}
//# sourceMappingURL=file-service.d.ts.map