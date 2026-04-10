import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { FileService } from './file-service.js';
import { IPC_CHANNELS } from '../shared/ipc.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
let mainWindow = null;
let fileService = null;
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, '../preload/index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
        titleBarStyle: 'hiddenInset',
    });
    // Load the app
    const isDev = process.env.NODE_ENV === 'development';
    if (isDev) {
        // Wait for dev server to be ready
        const loadDevServer = () => {
            mainWindow.loadURL('http://localhost:5173').catch(() => {
                setTimeout(loadDevServer, 500);
            });
        };
        loadDevServer();
        mainWindow.webContents.openDevTools();
    }
    else {
        mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
function setupIpcHandlers() {
    if (!fileService)
        return;
    // Get file tree
    ipcMain.handle(IPC_CHANNELS.GET_FILE_TREE, async () => {
        return fileService.getFileTree();
    });
    // Get note content
    ipcMain.handle(IPC_CHANNELS.GET_NOTE_CONTENT, async (_, noteId) => {
        return fileService.getNoteContent(noteId);
    });
    // Save note content
    ipcMain.handle(IPC_CHANNELS.SAVE_NOTE_CONTENT, async (_, noteId, content) => {
        return fileService.saveNoteContent(noteId, content);
    });
    // Create note
    ipcMain.handle(IPC_CHANNELS.CREATE_NOTE, async (_, parentPath, name, isDirectory) => {
        return fileService.createNote(parentPath, name, isDirectory);
    });
    // Delete note
    ipcMain.handle(IPC_CHANNELS.DELETE_NOTE, async (_, notePath) => {
        return fileService.deleteNote(notePath);
    });
    // Rename note
    ipcMain.handle(IPC_CHANNELS.RENAME_NOTE, async (_, notePath, newName) => {
        return fileService.renameNote(notePath, newName);
    });
    // Get outline
    ipcMain.handle(IPC_CHANNELS.GET_OUTLINE, async (_, content) => {
        return fileService.getOutline(content);
    });
    // Setup file tree change listener
    fileService.setOnFileTreeChange((event) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send(IPC_CHANNELS.ON_FILE_TREE_CHANGE, event);
        }
    });
}
app.whenReady().then(() => {
    fileService = new FileService();
    setupIpcHandlers();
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
app.on('before-quit', () => {
    if (fileService) {
        fileService.cleanup();
    }
});
//# sourceMappingURL=index.js.map