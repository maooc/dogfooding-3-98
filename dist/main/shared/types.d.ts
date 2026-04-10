export interface NoteFile {
    id: string;
    name: string;
    path: string;
    isDirectory: boolean;
    children?: NoteFile[];
    parentPath: string | null;
}
export interface NoteContent {
    id: string;
    content: string;
    lastModified: number;
}
export interface OutlineItem {
    level: number;
    text: string;
    line: number;
}
export interface FileOperationResult {
    success: boolean;
    error?: string;
    data?: {
        newPath?: string;
        path?: string;
    };
}
export interface FileTreeChangeEvent {
    type: 'created' | 'deleted' | 'renamed' | 'changed';
    path: string;
    oldPath?: string;
}
//# sourceMappingURL=types.d.ts.map