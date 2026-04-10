import { promises as fs, watch } from 'fs';
import path from 'path';
import { app } from 'electron';
const NOTES_DIR_NAME = '.markdown-notes';
export class FileService {
    notesDir;
    watchers = new Map();
    onFileTreeChangeCallback = null;
    constructor() {
        this.notesDir = path.join(app.getPath('home'), NOTES_DIR_NAME);
        this.ensureNotesDir();
    }
    async ensureNotesDir() {
        try {
            await fs.access(this.notesDir);
        }
        catch {
            await fs.mkdir(this.notesDir, { recursive: true });
        }
    }
    setOnFileTreeChange(callback) {
        this.onFileTreeChangeCallback = callback;
        this.setupWatcher();
    }
    setupWatcher() {
        if (this.watchers.has(this.notesDir)) {
            this.watchers.get(this.notesDir).close();
        }
        const watcher = watch(this.notesDir, { recursive: true }, (eventType, filename) => {
            if (!filename || filename.startsWith('.'))
                return;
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
    async getFileTree() {
        return this.buildFileTree(this.notesDir, null);
    }
    async buildFileTree(dirPath, parentPath) {
        const entries = await fs.readdir(dirPath, { withFileTypes: true });
        const files = [];
        for (const entry of entries) {
            if (entry.name.startsWith('.'))
                continue;
            const fullPath = path.join(dirPath, entry.name);
            const relativePath = path.relative(this.notesDir, fullPath);
            const isDirectory = entry.isDirectory();
            const noteFile = {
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
            if (a.isDirectory && !b.isDirectory)
                return -1;
            if (!a.isDirectory && b.isDirectory)
                return 1;
            return a.name.localeCompare(b.name);
        });
    }
    async getNoteContent(noteId) {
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
        }
        catch {
            return null;
        }
    }
    async saveNoteContent(noteId, content) {
        try {
            const fullPath = path.join(this.notesDir, noteId);
            // Security check
            if (!fullPath.startsWith(this.notesDir)) {
                return { success: false, error: 'Invalid path' };
            }
            await fs.writeFile(fullPath, content, 'utf-8');
            return { success: true };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
    async createNote(parentPath, name, isDirectory) {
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
            }
            catch {
                // File doesn't exist, continue
            }
            if (isDirectory) {
                await fs.mkdir(fullPath, { recursive: true });
            }
            else {
                // Ensure parent directory exists
                await fs.mkdir(path.dirname(fullPath), { recursive: true });
                await fs.writeFile(fullPath, '', 'utf-8');
            }
            const relativePath = path.relative(this.notesDir, fullPath);
            return {
                success: true,
                data: { path: relativePath }
            };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
    async deleteNote(notePath) {
        try {
            const fullPath = path.join(this.notesDir, notePath);
            // Security check
            if (!fullPath.startsWith(this.notesDir)) {
                return { success: false, error: 'Invalid path' };
            }
            const stats = await fs.stat(fullPath);
            if (stats.isDirectory()) {
                await fs.rmdir(fullPath, { recursive: true });
            }
            else {
                await fs.unlink(fullPath);
            }
            return { success: true };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
    async renameNote(notePath, newName) {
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
            }
            catch {
                // Target doesn't exist, continue
            }
            await fs.rename(fullPath, newFullPath);
            const newRelativePath = path.relative(this.notesDir, newFullPath);
            return {
                success: true,
                data: { newPath: newRelativePath }
            };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
    getOutline(content) {
        const lines = content.split('\n');
        const outline = [];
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
    cleanup() {
        for (const watcher of this.watchers.values()) {
            watcher.close();
        }
        this.watchers.clear();
    }
}
//# sourceMappingURL=file-service.js.map