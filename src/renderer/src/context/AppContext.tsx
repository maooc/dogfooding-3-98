import { createContext, useContext, useReducer, ReactNode, useEffect, useState } from 'react'
import { AppState, AppAction, FileNode } from '../../../shared/types'

const initialState: AppState = {
  fileTree: [],
  currentNoteId: null,
  sidebarVisible: true,
  outlineVisible: true
}

function updateNodeInTree(nodes: FileNode[], nodeId: string, updates: Partial<FileNode>): FileNode[] {
  return nodes.map(node => {
    if (node.id === nodeId) {
      return { ...node, ...updates }
    }
    if (node.children && node.children.length > 0) {
      return { ...node, children: updateNodeInTree(node.children, nodeId, updates) }
    }
    return node
  })
}

function getAllDescendantIds(nodes: FileNode[]): string[] {
  const ids: string[] = []
  nodes.forEach(node => {
    ids.push(node.id)
    if (node.children && node.children.length > 0) {
      ids.push(...getAllDescendantIds(node.children))
    }
  })
  return ids
}

function removeNodeFromTree(nodes: FileNode[], nodeId: string): { nodes: FileNode[], deletedIds: string[] } {
  const deletedIds: string[] = []
  const filtered = nodes.filter(node => {
    if (node.id === nodeId) {
      deletedIds.push(node.id)
      if (node.children && node.children.length > 0) {
        deletedIds.push(...getAllDescendantIds(node.children))
      }
      return false
    }
    if (node.children && node.children.length > 0) {
      const result = removeNodeFromTree(node.children, nodeId)
      node.children = result.nodes
      deletedIds.push(...result.deletedIds)
    }
    return true
  })
  return { nodes: filtered, deletedIds }
}

function addNodeToTree(nodes: FileNode[], newNode: FileNode, rootPath: string): FileNode[] {
  if (newNode.parentPath === rootPath) {
    return [...nodes, newNode].sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name)
      return a.type === 'folder' ? -1 : 1
    })
  }
  return nodes.map(node => {
    if (node.path === newNode.parentPath && node.type === 'folder') {
      const children = [...(node.children || []), newNode].sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name)
        return a.type === 'folder' ? -1 : 1
      })
      return { ...node, expanded: true, children }
    }
    if (node.children && node.children.length > 0) {
      return { ...node, children: addNodeToTree(node.children, newNode, rootPath) }
    }
    return node
  })
}

let NOTES_DIR = ''

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_FILE_TREE':
      return { ...state, fileTree: action.payload }
    case 'SET_CURRENT_NOTE':
      return { ...state, currentNoteId: action.payload }
    case 'ADD_NODE': {
      const rootPath = state.fileTree.length > 0 ? state.fileTree[0].parentPath : NOTES_DIR
      return { ...state, fileTree: addNodeToTree([...state.fileTree], action.payload, rootPath) }
    }
    case 'UPDATE_NODE':
      return { ...state, fileTree: updateNodeInTree(state.fileTree, action.payload.id, action.payload) }
    case 'DELETE_NODE': {
      const result = removeNodeFromTree([...state.fileTree], action.payload)
      const currentDeleted = result.deletedIds.includes(state.currentNoteId || '')
      return {
        ...state,
        fileTree: result.nodes,
        currentNoteId: currentDeleted ? null : state.currentNoteId
      }
    }
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarVisible: !state.sidebarVisible }
    case 'TOGGLE_OUTLINE':
      return { ...state, outlineVisible: !state.outlineVisible }
    case 'TOGGLE_FOLDER': {
      const folder = findNodeById(state.fileTree, action.payload)
      return { ...state, fileTree: updateNodeInTree(state.fileTree, action.payload, { expanded: !folder?.expanded }) }
    }
    default:
      return state
  }
}

function findNodeById(nodes: FileNode[], nodeId: string): FileNode | undefined {
  for (const node of nodes) {
    if (node.id === nodeId) return node
    if (node.children) {
      const found = findNodeById(node.children, nodeId)
      if (found) return found
    }
  }
  return undefined
}

interface AppContextType {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  getCurrentNote: () => FileNode | undefined
  saveNote: (nodeId: string, content: string) => Promise<void>
  selectNote: (nodeId: string | null) => Promise<void>
  rootPath: string
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState)
  const [rootPath, setRootPath] = useState('')

  useEffect(() => {
    loadFileTree()
  }, [])

  const loadFileTree = async () => {
    const tree = await window.fileSystem.getFileTree()
    const detectedRoot = tree.length > 0 ? tree[0].parentPath : (await window.fileSystem.getRootPath())
    NOTES_DIR = detectedRoot
    setRootPath(detectedRoot)
    dispatch({ type: 'SET_FILE_TREE', payload: tree })
    
    const findFirstNote = (nodes: FileNode[]): FileNode | undefined => {
      for (const node of nodes) {
        if (node.type === 'file') return node
        if (node.children) {
          const found = findFirstNote(node.children)
          if (found) return found
        }
      }
      return undefined
    }
    
    const firstNote = findFirstNote(tree)
    if (firstNote) {
      dispatch({ type: 'SET_CURRENT_NOTE', payload: firstNote.id })
    }
  }

  const getCurrentNote = () => {
    return findNodeById(state.fileTree, state.currentNoteId || '')
  }

  const saveNote = async (nodeId: string, content: string) => {
    const note = findNodeById(state.fileTree, nodeId)
    if (note && note.type === 'file' && note.content !== content) {
      await window.fileSystem.saveFile(note.path, content)
      dispatch({ type: 'UPDATE_NODE', payload: { id: nodeId, content } })
    }
  }

  const selectNote = async (nodeId: string | null) => {
    if (state.currentNoteId && state.currentNoteId !== nodeId) {
      const currentNote = getCurrentNote()
      if (currentNote && currentNote.type === 'file') {
        await saveNote(currentNote.id, currentNote.content || '')
      }
    }
    dispatch({ type: 'SET_CURRENT_NOTE', payload: nodeId })
  }

  return (
    <AppContext.Provider value={{ state, dispatch, getCurrentNote, saveNote, selectNote, rootPath }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}