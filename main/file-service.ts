import { promises as fs, watch, FSWatcher } from 'fs';
import path from 'path';
import { app } from 'electron';
import type { NoteFile, NoteContent, OutlineItem, FileOperationResult, FileTreeChangeEvent } from '../shared/types.js';

const NOTES_DIR_NAME = '.markdown-notes';

export class FileService {
  private notesDir: string;
  private watchers: Map<string, FSWatcher> = new Map();
  private onFileTreeChangeCallback: ((event: FileTreeChangeEvent) => void) | null = null;

  constructor() {
    this.notesDir = path.join(app.getPath('home'), NOTES_DIR_NAME);
    this.ensureNotesDir();
  }

  private async ensureNotesDir(): Promise<void> {
    try {
      await fs.access(this.notesDir);
    } catch {
      await fs.mkdir(this.notesDir, { recursive: true });
    }
  }

  setOnFileTreeChange(callback: (event: FileTreeChangeEvent) => void): void {
    this.onFileTreeChangeCallback = callback;
    this.setupWatcher();
  }

  private setupWatcher(): void {
    if (this.watchers.has(this.notesDir)) {
      this.watchers.get(this.notesDir)!.close();
    }

    const watcher = watch(this.notesDir, { recursive: true }, (eventType, filename) => {
      if (!filename || filename.startsWith('.')) return;
      
      const fullPath = path.join(this.notesDir, filename);
      
      if (this.onFileTreeChangeCallback) {
        this.onFileTreeChangeCallback({
          type: eventType === 'rename' ? 'deleted' : 'changed',
          path: fullPath,
        });
      }
    });

    this.watchers.set(this.notesDir, watcher);
  }

  async getFileTree(): Promise<NoteFile[]> {
    return this.buildFileTree(this.notesDir, null);
  }

  private async buildFileTree(dirPath: string, parentPath: string | null): Promise<NoteFile[]> {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const files: NoteFile[] = [];

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;

      const fullPath = path.join(dirPath, entry.name);
      const relativePath = path.relative(this.notesDir, fullPath);
      const isDirectory = entry.isDirectory();

      const noteFile: NoteFile = {
        id: relativePath,
        name: entry.name,
        path: relativePath,
        isDirectory,
        parentPath: parentPath ? path.relative(this.notesDir, parentPath) : null,
      };

      if (isDirectory) {
        noteFile.children = await this.buildFileTree(fullPath, fullPath);
      }

      files.push(noteFile);
    }

    return files.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });
  }

  async getNoteContent(noteId: string): Promise<NoteContent | null> {
    try {
      const fullPath = path.join(this.notesDir, noteId);
      
      // Security check: ensure the path is within notesDir
      if (!fullPath.startsWith(this.notesDir)) {
        return null;
      }

      const stats = await fs.stat(fullPath);
      const content = await fs.readFile(fullPath, 'utf-8');

      return {
        id: noteId,
        content,
        lastModified: stats.mtime.getTime(),
      };
    } catch {
      return null;
    }
  }

  async saveNoteContent(noteId: string, content: string): Promise<FileOperationResult> {
    try {
      const fullPath = path.join(this.notesDir, noteId);
      
      // Security check
      if (!fullPath.startsWith(this.notesDir)) {
        return { success: false, error: 'Invalid path' };
      }

      await fs.writeFile(fullPath, content, 'utf-8');
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async createNote(
    parentPath: string | null, 
    name: string, 
    isDirectory: boolean
  ): Promise<FileOperationResult> {
    try {
      const targetDir = parentPath 
        ? path.join(this.notesDir, parentPath)
        : this.notesDir;
      
      const fullPath = path.join(targetDir, name);
      
      // Security check
      if (!fullPath.startsWith(this.notesDir)) {
        return { success: false, error: 'Invalid path' };
      }

      // Check if file already exists
      try {
        await fs.access(fullPath);
        return { success: false, error: 'File already exists' };
      } catch {
        // File doesn't exist, continue
      }

      if (isDirectory) {
        await fs.mkdir(fullPath, { recursive: true });
      } else {
        // Ensure parent directory exists
        await fs.mkdir(path.dirname(fullPath), { recursive: true });
        await fs.writeFile(fullPath, '', 'utf-8');
      }

      const relativePath = path.relative(this.notesDir, fullPath);

      return { 
        success: true, 
        data: { path: relativePath } 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async deleteNote(notePath: string): Promise<FileOperationResult> {
    try {
      const fullPath = path.join(this.notesDir, notePath);
      
      // Security check
      if (!fullPath.startsWith(this.notesDir)) {
        return { success: false, error: 'Invalid path' };
      }

      const stats = await fs.stat(fullPath);
      
      if (stats.isDirectory()) {
        await fs.rmdir(fullPath, { recursive: true });
      } else {
        await fs.unlink(fullPath);
      }

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async renameNote(notePath: string, newName: string): Promise<FileOperationResult> {
    try {
      const fullPath = path.join(this.notesDir, notePath);
      const newFullPath = path.join(path.dirname(fullPath), newName);
      
      // Security check
      if (!fullPath.startsWith(this.notesDir) || !newFullPath.startsWith(this.notesDir)) {
        return { success: false, error: 'Invalid path' };
      }

      // Check if target already exists
      try {
        await fs.access(newFullPath);
        return { success: false, error: 'Target already exists' };
      } catch {
        // Target doesn't exist, continue
      }

      await fs.rename(fullPath, newFullPath);

      const newRelativePath = path.relative(this.notesDir, newFullPath);

      return { 
        success: true, 
        data: { newPath: newRelativePath } 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  getOutline(content: string): OutlineItem[] {
    const lines = content.split('\n');
    const outline: OutlineItem[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(/^(#{1,6})\s+(.+)$/);
      
      if (match) {
        outline.push({
          level: match[1].length,
          text: match[2].trim(),
          line: i,
        });
      }
    }

    return outline;
  }

  cleanup(): void {
    for (const watcher of this.watchers.values()) {
      watcher.close();
    }
    this.watchers.clear();
  }
}
