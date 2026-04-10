export interface NoteFile {
  name: string;
  path: string;
  isDirectory: boolean;
  modifiedAt: number;
}

export interface NoteContent {
  path: string;
  content: string;
  modifiedAt: number;
}

export interface OutlineItem {
  level: number;
  text: string;
  line: number;
}

export type FileEventType = 'create' | 'delete' | 'rename' | 'change';

export interface FileEvent {
  type: FileEventType;
  path: string;
  oldPath?: string;
}
