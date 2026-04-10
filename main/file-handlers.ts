import { ipcMain } from 'electron';
import { homedir } from 'os';
import { join, dirname, basename } from 'path';
import {
  readdirSync,
  statSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  unlinkSync,
  renameSync,
  existsSync,
  rmSync,
} from 'fs';
import type { NoteFile, NoteContent } from '../shared/types.js';

const NOTES_DIR = join(homedir(), '.markdown-notes');

function ensureNotesDir(): void {
  if (!existsSync(NOTES_DIR)) {
    mkdirSync(NOTES_DIR, { recursive: true });
  }
}

function getNoteFileStats(filePath: string): NoteFile {
  const stats = statSync(filePath);
  return {
    name: basename(filePath),
    path: filePath,
    isDirectory: stats.isDirectory(),
    modifiedAt: stats.mtimeMs,
  };
}

function listAllFilesRecursively(dirPath: string, notesDir: string): NoteFile[] {
  const result: NoteFile[] = [];
  
  if (!existsSync(dirPath)) {
    return result;
  }
  
  const items = readdirSync(dirPath);
  
  for (const item of items) {
    if (item.startsWith('.')) continue;
    const itemPath = join(dirPath, item);
    try {
      const stats = getNoteFileStats(itemPath);
      result.push(stats);
      
      if (stats.isDirectory) {
        const children = listAllFilesRecursively(itemPath, notesDir);
        result.push(...children);
      }
    } catch {
      // skip files that can't be accessed
    }
  }
  
  return result;
}

export function setupFileHandlers(): void {
  ipcMain.handle('get-notes-dir', async (): Promise<string> => {
    ensureNotesDir();
    return NOTES_DIR;
  });

  ipcMain.handle('list-notes', async (): Promise<NoteFile[]> => {
    ensureNotesDir();
    return listAllFilesRecursively(NOTES_DIR, NOTES_DIR);
  });

  ipcMain.handle('read-note', async (_event, filePath: string): Promise<NoteContent> => {
    const content = readFileSync(filePath, 'utf-8');
    const stats = statSync(filePath);
    return {
      path: filePath,
      content,
      modifiedAt: stats.mtimeMs,
    };
  });

  ipcMain.handle('save-note', async (_event, filePath: string, content: string): Promise<void> => {
    const dir = dirname(filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(filePath, content, 'utf-8');
  });

  ipcMain.handle('create-note', async (_event, filePath: string, content = ''): Promise<NoteFile> => {
    const dir = dirname(filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(filePath, content, 'utf-8');
    return getNoteFileStats(filePath);
  });

  ipcMain.handle('delete-item', async (_event, filePath: string): Promise<void> => {
    if (!existsSync(filePath)) return;
    
    const stats = statSync(filePath);
    if (stats.isDirectory()) {
      rmSync(filePath, { recursive: true, force: true });
    } else {
      unlinkSync(filePath);
    }
  });

  ipcMain.handle(
    'rename-item',
    async (_event, oldPath: string, newName: string): Promise<NoteFile> => {
      const dir = dirname(oldPath);
      const newPath = join(dir, newName);
      if (existsSync(oldPath)) {
        renameSync(oldPath, newPath);
      }
      return getNoteFileStats(newPath);
    }
  );

  ipcMain.handle('create-folder', async (_event, folderPath: string): Promise<NoteFile> => {
    if (!existsSync(folderPath)) {
      mkdirSync(folderPath, { recursive: true });
    }
    return getNoteFileStats(folderPath);
  });
}
