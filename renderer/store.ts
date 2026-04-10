import type { NoteFile, NoteContent, OutlineItem } from '../shared/types';

export interface AppState {
  notesDir: string;
  files: NoteFile[];
  currentNote: NoteContent | null;
  currentPath: string | null;
  outline: OutlineItem[];
  showOutline: boolean;
  isLoading: boolean;
  error: string | null;
  expandedFolders: Set<string>;
  editingPath: string | null;
  editingName: string;
}

export type AppAction =
  | { type: 'SET_NOTES_DIR'; payload: string }
  | { type: 'SET_FILES'; payload: NoteFile[] }
  | { type: 'SET_CURRENT_NOTE'; payload: NoteContent | null }
  | { type: 'SET_CURRENT_PATH'; payload: string | null }
  | { type: 'SET_OUTLINE'; payload: OutlineItem[] }
  | { type: 'TOGGLE_OUTLINE' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'TOGGLE_FOLDER'; payload: string }
  | { type: 'START_RENAME'; payload: { path: string; name: string } }
  | { type: 'SET_EDITING_NAME'; payload: string }
  | { type: 'CANCEL_RENAME' }
  | { type: 'UPDATE_CONTENT'; payload: string };

export const initialState: AppState = {
  notesDir: '',
  files: [],
  currentNote: null,
  currentPath: null,
  outline: [],
  showOutline: true,
  isLoading: true,
  error: null,
  expandedFolders: new Set(),
  editingPath: null,
  editingName: '',
};

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_NOTES_DIR':
      return { ...state, notesDir: action.payload };
    case 'SET_FILES':
      return { ...state, files: action.payload };
    case 'SET_CURRENT_NOTE':
      return { ...state, currentNote: action.payload };
    case 'SET_CURRENT_PATH':
      return { ...state, currentPath: action.payload };
    case 'SET_OUTLINE':
      return { ...state, outline: action.payload };
    case 'TOGGLE_OUTLINE':
      return { ...state, showOutline: !state.showOutline };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'TOGGLE_FOLDER': {
      const newExpanded = new Set(state.expandedFolders);
      if (newExpanded.has(action.payload)) {
        newExpanded.delete(action.payload);
      } else {
        newExpanded.add(action.payload);
      }
      return { ...state, expandedFolders: newExpanded };
    }
    case 'START_RENAME':
      return {
        ...state,
        editingPath: action.payload.path,
        editingName: action.payload.name,
      };
    case 'SET_EDITING_NAME':
      return { ...state, editingName: action.payload };
    case 'CANCEL_RENAME':
      return { ...state, editingPath: null, editingName: '' };
    case 'UPDATE_CONTENT':
      if (!state.currentNote) return state;
      return {
        ...state,
        currentNote: { ...state.currentNote, content: action.payload },
      };
    default:
      return state;
  }
}
