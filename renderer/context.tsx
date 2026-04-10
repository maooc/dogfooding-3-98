import { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import type { OutlineItem } from '../shared/types';
import { initialState, appReducer, type AppState, type AppAction } from './store';

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  loadFiles: () => Promise<void>;
  selectNote: (path: string) => Promise<void>;
  createNote: (parentPath?: string) => Promise<void>;
  createFolder: (parentPath?: string) => Promise<void>;
  deleteItem: (path: string) => Promise<void>;
  renameItem: (oldPath: string, newName: string) => Promise<void>;
  saveCurrentNote: () => Promise<void>;
  toggleFolder: (path: string) => void;
  startRename: (path: string, name: string) => void;
  cancelRename: () => void;
  commitRename: () => Promise<void>;
  setEditingName: (name: string) => void;
  updateContent: (content: string) => void;
  toggleOutline: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}

function extractOutline(content: string): OutlineItem[] {
  const lines = content.split('\n');
  const outline: OutlineItem[] = [];
  
  lines.forEach((line, index) => {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      outline.push({
        level: match[1].length,
        text: match[2].trim(),
        line: index + 1,
      });
    }
  });
  
  return outline;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedContentRef = useRef<string>('');

  const loadFiles = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const files = await window.electronAPI.listNotes();
      dispatch({ type: 'SET_FILES', payload: files });
      dispatch({ type: 'SET_ERROR', payload: null });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: `加载文件列表失败: ${error}` });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const saveCurrentNote = useCallback(async () => {
    if (!state.currentNote || !state.currentPath) return;
    
    if (state.currentNote.content === lastSavedContentRef.current) return;
    
    try {
      await window.electronAPI.saveNote(state.currentPath, state.currentNote.content);
      lastSavedContentRef.current = state.currentNote.content;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: `保存失败: ${error}` });
    }
  }, [state.currentNote, state.currentPath]);

  const selectNote = useCallback(async (path: string) => {
    if (state.currentPath === path) return;
    
    await saveCurrentNote();
    
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const note = await window.electronAPI.readNote(path);
      dispatch({ type: 'SET_CURRENT_NOTE', payload: note });
      dispatch({ type: 'SET_CURRENT_PATH', payload: path });
      dispatch({ type: 'SET_OUTLINE', payload: extractOutline(note.content) });
      lastSavedContentRef.current = note.content;
      dispatch({ type: 'SET_ERROR', payload: null });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: `打开笔记失败: ${error}` });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [state.currentPath, saveCurrentNote]);

  const createNote = useCallback(async (parentPath?: string) => {
    await saveCurrentNote();
    
    const baseName = parentPath || state.notesDir;
    let noteName = '新建笔记.md';
    let counter = 1;
    
    const existingNames = new Set(
      state.files
        .filter(f => !f.isDirectory && f.path.startsWith(baseName))
        .map(f => f.name)
    );
    
    while (existingNames.has(noteName)) {
      noteName = `新建笔记${counter}.md`;
      counter++;
    }
    
    const newPath = `${baseName}/${noteName}`;
    
    try {
      await window.electronAPI.createNote(newPath, '# 新建笔记\n\n开始编写...');
      await loadFiles();
      await selectNote(newPath);
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: `创建笔记失败: ${error}` });
    }
  }, [state.notesDir, state.files, loadFiles, selectNote, saveCurrentNote]);

  const createFolder = useCallback(async (parentPath?: string) => {
    const baseName = parentPath || state.notesDir;
    let folderName = '新建文件夹';
    let counter = 1;
    
    const existingNames = new Set(
      state.files
        .filter(f => f.isDirectory && f.path.startsWith(baseName))
        .map(f => f.name)
    );
    
    while (existingNames.has(folderName)) {
      folderName = `新建文件夹${counter}`;
      counter++;
    }
    
    const newPath = `${baseName}/${folderName}`;
    
    try {
      await window.electronAPI.createFolder(newPath);
      await loadFiles();
      dispatch({ type: 'TOGGLE_FOLDER', payload: baseName });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: `创建文件夹失败: ${error}` });
    }
  }, [state.notesDir, state.files, loadFiles]);

  const deleteItem = useCallback(async (path: string) => {
    try {
      await window.electronAPI.deleteItem(path);
      
      if (state.currentPath === path || state.currentPath?.startsWith(path + '/')) {
        dispatch({ type: 'SET_CURRENT_NOTE', payload: null });
        dispatch({ type: 'SET_CURRENT_PATH', payload: null });
        dispatch({ type: 'SET_OUTLINE', payload: [] });
      }
      
      await loadFiles();
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: `删除失败: ${error}` });
    }
  }, [state.currentPath, loadFiles]);

  const renameItem = useCallback(async (oldPath: string, newName: string) => {
    try {
      const result = await window.electronAPI.renameItem(oldPath, newName);
      
      if (state.currentPath === oldPath) {
        dispatch({ type: 'SET_CURRENT_PATH', payload: result.path });
        if (state.currentNote) {
          dispatch({
            type: 'SET_CURRENT_NOTE',
            payload: { ...state.currentNote, path: result.path },
          });
        }
      }
      
      await loadFiles();
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: `重命名失败: ${error}` });
    }
  }, [state.currentPath, state.currentNote, loadFiles]);

  const toggleFolder = useCallback((path: string) => {
    dispatch({ type: 'TOGGLE_FOLDER', payload: path });
  }, []);

  const startRename = useCallback((path: string, name: string) => {
    dispatch({ type: 'START_RENAME', payload: { path, name } });
  }, []);

  const cancelRename = useCallback(() => {
    dispatch({ type: 'CANCEL_RENAME' });
  }, []);

  const setEditingName = useCallback((name: string) => {
    dispatch({ type: 'SET_EDITING_NAME', payload: name });
  }, []);

  const commitRename = useCallback(async () => {
    if (!state.editingPath || !state.editingName.trim()) {
      cancelRename();
      return;
    }
    
    const oldName = state.files.find(f => f.path === state.editingPath)?.name;
    if (oldName && state.editingName !== oldName) {
      await renameItem(state.editingPath, state.editingName);
    }
    dispatch({ type: 'CANCEL_RENAME' });
  }, [state.editingPath, state.editingName, state.files, renameItem, cancelRename]);

  const updateContent = useCallback((content: string) => {
    dispatch({ type: 'UPDATE_CONTENT', payload: content });
    dispatch({ type: 'SET_OUTLINE', payload: extractOutline(content) });
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      saveCurrentNote();
    }, 500);
  }, [saveCurrentNote]);

  const toggleOutline = useCallback(() => {
    dispatch({ type: 'TOGGLE_OUTLINE' });
  }, []);

  useEffect(() => {
    const init = async () => {
      const notesDir = await window.electronAPI.getNotesDir();
      dispatch({ type: 'SET_NOTES_DIR', payload: notesDir });
      await loadFiles();
    };
    init();
  }, [loadFiles]);

  useEffect(() => {
    const unsubscribe = window.electronAPI.onFileChange(() => {
      loadFiles();
    });
    return unsubscribe;
  }, [loadFiles]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const value: AppContextValue = {
    state,
    dispatch,
    loadFiles,
    selectNote,
    createNote,
    createFolder,
    deleteItem,
    renameItem,
    saveCurrentNote,
    toggleFolder,
    startRename,
    cancelRename,
    commitRename,
    setEditingName,
    updateContent,
    toggleOutline,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
