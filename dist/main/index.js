import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const NOTES_DIR = path.join(os.homedir(), '.markdown-notes');
async function ensureNotesDir() {
    try {
        await fs.access(NOTES_DIR);
    }
    catch {
        await fs.mkdir(NOTES_DIR, { recursive: true });
        console.log('笔记根目录已创建:', NOTES_DIR);
    }
}
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
async function buildFileTree(dirPath, parentPath = '') {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const nodes = [];
    for (const entry of entries) {
        if (entry.name.startsWith('.'))
            continue;
        const fullPath = path.join(dirPath, entry.name);
        const stats = await fs.stat(fullPath);
        if (entry.isDirectory()) {
            const children = await buildFileTree(fullPath, fullPath);
            nodes.push({
                id: generateId(),
                name: entry.name,
                type: 'folder',
                path: fullPath,
                parentPath,
                children: children.length > 0 ? children : [],
                expanded: false,
                createdAt: stats.birthtimeMs,
                updatedAt: stats.mtimeMs
            });
        }
        else if (entry.isFile() && entry.name.endsWith('.md')) {
            const content = await fs.readFile(fullPath, 'utf-8');
            nodes.push({
                id: generateId(),
                name: entry.name,
                type: 'file',
                path: fullPath,
                parentPath,
                content,
                createdAt: stats.birthtimeMs,
                updatedAt: stats.mtimeMs
            });
        }
    }
    return nodes.sort((a, b) => {
        if (a.type === b.type)
            return a.name.localeCompare(b.name);
        return a.type === 'folder' ? -1 : 1;
    });
}
let mainWindow = null;
async function createWindow() {
    await ensureNotesDir();
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 900,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, '../preload/index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });
    const isDev = !app.isPackaged;
    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
    }
    else {
        mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }
}
ipcMain.handle('getRootPath', async () => {
    await ensureNotesDir();
    return NOTES_DIR;
});
ipcMain.handle('getFileTree', async () => {
    await ensureNotesDir();
    return buildFileTree(NOTES_DIR, NOTES_DIR);
});
ipcMain.handle('createFile', async (_, name, parentPath) => {
    await ensureNotesDir();
    const targetDir = parentPath || NOTES_DIR;
    const fileName = name.endsWith('.md') ? name : `${name}.md`;
    const filePath = path.join(targetDir, fileName);
    let finalPath = filePath;
    let counter = 1;
    while (true) {
        try {
            await fs.access(finalPath);
            finalPath = path.join(targetDir, `${fileName.replace('.md', '')} (${counter}).md`);
            counter++;
        }
        catch {
            break;
        }
    }
    const now = Date.now();
    const finalName = path.basename(finalPath);
    const defaultContent = `# ${finalName.replace('.md', '')}\n\n开始编写你的笔记...`;
    await fs.writeFile(finalPath, defaultContent, 'utf-8');
    return {
        id: generateId(),
        name: finalName,
        type: 'file',
        path: finalPath,
        parentPath: targetDir,
        content: defaultContent,
        createdAt: now,
        updatedAt: now
    };
});
ipcMain.handle('createFolder', async (_, name, parentPath) => {
    await ensureNotesDir();
    const targetDir = parentPath || NOTES_DIR;
    const folderPath = path.join(targetDir, name);
    let finalPath = folderPath;
    let counter = 1;
    while (true) {
        try {
            await fs.access(finalPath);
            finalPath = path.join(targetDir, `${name} (${counter})`);
            counter++;
        }
        catch {
            break;
        }
    }
    const now = Date.now();
    await fs.mkdir(finalPath, { recursive: true });
    return {
        id: generateId(),
        name: path.basename(finalPath),
        type: 'folder',
        path: finalPath,
        parentPath: targetDir,
        children: [],
        expanded: true,
        createdAt: now,
        updatedAt: now
    };
});
ipcMain.handle('readFile', async (_, filePath) => {
    try {
        return await fs.readFile(filePath, 'utf-8');
    }
    catch {
        return '';
    }
});
ipcMain.handle('saveFile', async (_, filePath, content) => {
    try {
        await fs.access(path.dirname(filePath));
        await fs.writeFile(filePath, content, 'utf-8');
    }
    catch (e) {
        console.error('保存失败:', filePath, e);
        throw e;
    }
});
ipcMain.handle('renameNode', async (_, oldPath, oldId, newName) => {
    const stats = await fs.stat(oldPath);
    const isDirectory = stats.isDirectory();
    const extension = isDirectory ? '' : '.md';
    const finalName = isDirectory ? newName : (newName.endsWith('.md') ? newName : `${newName}.md`);
    const newPath = path.join(path.dirname(oldPath), finalName);
    if (oldPath !== newPath) {
        try {
            await fs.rename(oldPath, newPath);
        }
        catch (e) {
            console.error('重命名失败:', e);
            throw e;
        }
    }
    let content;
    if (!isDirectory) {
        content = await fs.readFile(newPath, 'utf-8');
    }
    return {
        id: oldId,
        name: finalName,
        type: isDirectory ? 'folder' : 'file',
        path: newPath,
        parentPath: path.dirname(newPath),
        content,
        expanded: true,
        createdAt: stats.birthtimeMs,
        updatedAt: Date.now()
    };
});
async function deleteFolderRecursive(folderPath) {
    const entries = await fs.readdir(folderPath, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = path.join(folderPath, entry.name);
        if (entry.isDirectory()) {
            await deleteFolderRecursive(fullPath);
        }
        else {
            await fs.unlink(fullPath);
        }
    }
    await fs.rmdir(folderPath);
}
ipcMain.handle('deleteNode', async (_, nodePath, type) => {
    try {
        if (type === 'folder') {
            await deleteFolderRecursive(nodePath);
        }
        else {
            await fs.unlink(nodePath);
        }
    }
    catch (e) {
        console.error('删除失败:', e);
        throw e;
    }
});
app.whenReady().then(() => {
    console.log('笔记存储位置:', NOTES_DIR);
    createWindow();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
