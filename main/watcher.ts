import { BrowserWindow } from 'electron';
import { homedir } from 'os';
import { join } from 'path';
import { watch } from 'chokidar';
import type { FileEvent } from '../shared/types.js';

const NOTES_DIR = join(homedir(), '.markdown-notes');
let watcher: ReturnType<typeof watch> | null = null;

export function setupFileWatcher(): void {
  watcher = watch(NOTES_DIR, {
    ignored: /(^|[\/\\])\../,
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 100,
      pollInterval: 10,
    },
  });

  watcher
    .on('add', (path) => {
      sendFileEvent({ type: 'create', path });
    })
    .on('addDir', (path) => {
      sendFileEvent({ type: 'create', path });
    })
    .on('change', (path) => {
      sendFileEvent({ type: 'change', path });
    })
    .on('unlink', (path) => {
      sendFileEvent({ type: 'delete', path });
    })
    .on('unlinkDir', (path) => {
      sendFileEvent({ type: 'delete', path });
    });
}

function sendFileEvent(event: FileEvent): void {
  const windows = BrowserWindow.getAllWindows();
  for (const win of windows) {
    win.webContents.send('file-change', event);
  }
}

export function stopWatcher(): void {
  if (watcher) {
    watcher.close();
    watcher = null;
  }
}
