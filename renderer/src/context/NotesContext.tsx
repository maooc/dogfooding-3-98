import React, { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react';
import type { NoteFile, NoteContent, OutlineItem, FileTreeChangeEvent } from '../../../shared/types';

interface NotesState {
  fileTree: NoteFile[];
  selectedNoteId: string | null;
  currentContent: string;
  outline: OutlineItem[];
  isLoading: boolean;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  error: string | null;
  showOutline: boolean;
}

type NotesAction =
  | { type: 'SET_FILE_TREE'; payload: NoteFile[] }
  | { type: 'SELECT_NOTE'; payload: string | null }
  | { type: 'SET_CONTENT'; payload: string }
  | { type: 'SET_OUTLINE'; payload: OutlineItem[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_SAVE_STATUS'; payload: 'saved' | 'saving' | 'unsaved' }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'UPDATE_NOTE_IN_TREE'; payload: { noteId: string; updates: Partial<NoteFile> } }
  | { type: 'SET_SHOW_OUTLINE'; payload: boolean }
  | { type: 'RENAME_NOTE'; payload: { oldPath: string; newPath: string } };

const initialState: NotesState = {
  fileTree: [],
  selectedNoteId: null,
  currentContent: '',
  outline: [],
  isLoading: false,
  saveStatus: 'saved',
  error: null,
  showOutline: true,
};

function notesReducer(state: NotesState, action: NotesAction): NotesState {
  switch (action.type) {
    case 'SET_FILE_TREE':
      return { ...state, fileTree: action.payload };
    case 'SELECT_NOTE':
      return { ...state, selectedNoteId: action.payload };
    case 'SET_CONTENT':
      return { ...state, currentContent: action.payload };
    case 'SET_OUTLINE':
      return { ...state, outline: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_SAVE_STATUS':
      return { ...state, saveStatus: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'UPDATE_NOTE_IN_TREE':
      return {
        ...state,
        fileTree: updateNoteInTree(state.fileTree, action.payload.noteId, action.payload.updates),
      };
    case 'SET_SHOW_OUTLINE':
      return { ...state, showOutline: action.payload };
    case 'RENAME_NOTE':
      return {
        ...state,
        selectedNoteId: state.selectedNoteId === action.payload.oldPath ? action.payload.newPath : state.selectedNoteId,
      };
    default:
      return state;
  }
}

function updateNoteInTree(
  tree: NoteFile[],
  noteId: string,
  updates: Partial<NoteFile>
): NoteFile[] {
  return tree.map((item) => {
    if (item.id === noteId) {
      return { ...item, ...updates };
    }
    if (item.children) {
      return { ...item, children: updateNoteInTree(item.children, noteId, updates) };
    }
    return item;
  });
}

interface NotesContextType {
  state: NotesState;
  dispatch: React.Dispatch<NotesAction>;
  selectNote: (noteId: string | null) => Promise<void>;
  updateContent: (content: string) => void;
  createNote: (parentPath: string | null, name: string, isDirectory: boolean) => Promise<boolean>;
  deleteNote: (notePath: string) => Promise<boolean>;
  renameNote: (notePath: string, newName: string) => Promise<{ success: boolean; newPath?: string }>;
  refreshFileTree: () => Promise<void>;
  toggleOutline: () => void;
}

const NotesContext = createContext<NotesContextType | null>(null);

const AUTO_SAVE_DELAY = 1000;

export function NotesProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(notesReducer, initialState);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingSaveRef = useRef<{ noteId: string; content: string } | null>(null);

  const refreshFileTree = useCallback(async () => {
    try {
      const tree = await window.ipcApi.getFileTree();
      dispatch({ type: 'SET_FILE_TREE', payload: tree });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load file tree' });
    }
  }, []);

  useEffect(() => {
    refreshFileTree();

    const unsubscribe = window.ipcApi.onFileTreeChange((event: FileTreeChangeEvent) => {
      refreshFileTree();
    });

    return () => {
      unsubscribe();
    };
  }, [refreshFileTree]);

  const saveContent = useCallback(async (noteId: string, content: string) => {
    dispatch({ type: 'SET_SAVE_STATUS', payload: 'saving' });
    try {
      const result = await window.ipcApi.saveNoteContent(noteId, content);
      if (result.success) {
        dispatch({ type: 'SET_SAVE_STATUS', payload: 'saved' });
      } else {
        dispatch({ type: 'SET_SAVE_STATUS', payload: 'unsaved' });
        dispatch({ type: 'SET_ERROR', payload: result.error || 'Failed to save' });
      }
    } catch (error) {
      dispatch({ type: 'SET_SAVE_STATUS', payload: 'unsaved' });
      dispatch({ type: 'SET_ERROR', payload: 'Failed to save' });
    }
  }, []);

  const selectNote = useCallback(async (noteId: string | null) => {
    // Save current note before switching if there are pending changes
    if (pendingSaveRef.current) {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      await saveContent(pendingSaveRef.current.noteId, pendingSaveRef.current.content);
      pendingSaveRef.current = null;
    }

    dispatch({ type: 'SELECT_NOTE', payload: noteId });

    if (noteId) {
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const noteContent = await window.ipcApi.getNoteContent(noteId);
        if (noteContent) {
          dispatch({ type: 'SET_CONTENT', payload: noteContent.content });
          const outline = await window.ipcApi.getOutline(noteContent.content);
          dispatch({ type: 'SET_OUTLINE', payload: outline });
          dispatch({ type: 'SET_SAVE_STATUS', payload: 'saved' });
        } else {
          dispatch({ type: 'SET_CONTENT', payload: '' });
          dispatch({ type: 'SET_OUTLINE', payload: [] });
        }
      } catch (error) {
        dispatch({ type: 'SET_ERROR', payload: 'Failed to load note' });
      } finally {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } else {
      dispatch({ type: 'SET_CONTENT', payload: '' });
      dispatch({ type: 'SET_OUTLINE', payload: [] });
    }
  }, [saveContent]);

  const updateContent = useCallback((content: string) => {
    dispatch({ type: 'SET_CONTENT', payload: content });
    dispatch({ type: 'SET_SAVE_STATUS', payload: 'unsaved' });

    // Update outline
    window.ipcApi.getOutline(content).then((outline) => {
      dispatch({ type: 'SET_OUTLINE', payload: outline });
    });

    // Schedule auto-save
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    if (state.selectedNoteId) {
      pendingSaveRef.current = { noteId: state.selectedNoteId, content };
      
      autoSaveTimerRef.current = setTimeout(() => {
        if (pendingSaveRef.current) {
          saveContent(pendingSaveRef.current.noteId, pendingSaveRef.current.content);
          pendingSaveRef.current = null;
        }
      }, AUTO_SAVE_DELAY);
    }
  }, [state.selectedNoteId, saveContent]);

  const createNote = useCallback(async (
    parentPath: string | null,
    name: string,
    isDirectory: boolean
  ): Promise<boolean> => {
    try {
      const result = await window.ipcApi.createNote(parentPath, name, isDirectory);
      if (result.success) {
        await refreshFileTree();
        return true;
      } else {
        dispatch({ type: 'SET_ERROR', payload: result.error || 'Failed to create note' });
        return false;
      }
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to create note' });
      return false;
    }
  }, [refreshFileTree]);

  const deleteNote = useCallback(async (notePath: string): Promise<boolean> => {
    try {
      const result = await window.ipcApi.deleteNote(notePath);
      if (result.success) {
        if (state.selectedNoteId === notePath) {
          dispatch({ type: 'SELECT_NOTE', payload: null });
        }
        await refreshFileTree();
        return true;
      } else {
        dispatch({ type: 'SET_ERROR', payload: result.error || 'Failed to delete note' });
        return false;
      }
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to delete note' });
      return false;
    }
  }, [refreshFileTree, state.selectedNoteId]);

  const renameNote = useCallback(async (notePath: string, newName: string): Promise<{ success: boolean; newPath?: string }> => {
    try {
      const result = await window.ipcApi.renameNote(notePath, newName);
      if (result.success && result.data?.newPath) {
        const newPath = result.data.newPath as string;
        // Update selected note ID if the renamed note was selected
        dispatch({ type: 'RENAME_NOTE', payload: { oldPath: notePath, newPath } });
        // Update pending save reference if it exists
        if (pendingSaveRef.current && pendingSaveRef.current.noteId === notePath) {
          pendingSaveRef.current = { ...pendingSaveRef.current, noteId: newPath };
        }
        await refreshFileTree();
        return { success: true, newPath };
      } else {
        dispatch({ type: 'SET_ERROR', payload: result.error || 'Failed to rename note' });
        return { success: false };
      }
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to rename note' });
      return { success: false };
    }
  }, [refreshFileTree]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      if (pendingSaveRef.current) {
        saveContent(pendingSaveRef.current.noteId, pendingSaveRef.current.content);
      }
    };
  }, [saveContent]);

  const toggleOutline = useCallback(() => {
    dispatch({ type: 'SET_SHOW_OUTLINE', payload: !state.showOutline });
  }, [state.showOutline]);

  const value: NotesContextType = {
    state,
    dispatch,
    selectNote,
    updateContent,
    createNote,
    deleteNote,
    renameNote,
    refreshFileTree,
    toggleOutline,
  };

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

export function useNotes(): NotesContextType {
  const context = useContext(NotesContext);
  if (!context) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return context;
}
