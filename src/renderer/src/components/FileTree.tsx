import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { FileNode } from '../../../shared/types'

interface TreeNodeProps {
  node: FileNode
  level: number
  onSelect: (node: FileNode) => void
  onToggleFolder: (nodeId: string) => void
  onStartRename: (node: FileNode) => void
  onDelete: (node: FileNode) => void
  editingId: string | null
  editName: string
  onEditNameChange: (name: string) => void
  onRename: (node: FileNode) => void
  onCancelRename: () => void
  onCreateFile: (parentPath: string) => void
  onCreateFolder: (parentPath: string) => void
}

function TreeNode({
  node,
  level,
  onSelect,
  onToggleFolder,
  onStartRename,
  onDelete,
  editingId,
  editName,
  onEditNameChange,
  onRename,
  onCancelRename,
  onCreateFile,
  onCreateFolder
}: TreeNodeProps) {
  const { state } = useApp()
  const [showActions, setShowActions] = useState(false)

  const isFolder = node.type === 'folder'
  const isEditing = editingId === node.id
  const isActive = state.currentNoteId === node.id

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onRename(node)
    } else if (e.key === 'Escape') {
      onCancelRename()
    }
  }

  const handleClick = () => {
    if (isFolder) {
      onToggleFolder(node.id)
    } else {
      onSelect(node)
    }
  }

  return (
    <div>
      <div
        className={`tree-node ${isActive ? 'active' : ''} ${isFolder ? 'folder' : ''}`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        {isEditing ? (
          <input
            type="text"
            value={editName}
            onChange={(e) => onEditNameChange(e.target.value)}
            onBlur={() => onRename(node)}
            onKeyDown={handleKeyDown}
            placeholder="名称..."
            autoFocus
            className="rename-input"
          />
        ) : (
          <>
            <span className="node-icon" onClick={handleClick}>
              {isFolder ? (node.expanded ? '📂' : '📁') : '📄'}
            </span>
            <span className="node-name" onClick={handleClick}>
              {node.name}
            </span>
            <div className={`node-actions ${showActions ? 'visible' : ''}`}>
              {isFolder && (
                <>
                  <button className="btn-icon" onClick={() => onCreateFile(node.path)} title="新建笔记">
                    📝
                  </button>
                  <button className="btn-icon" onClick={() => onCreateFolder(node.path)} title="新建文件夹">
                    📁
                  </button>
                </>
              )}
              <button className="btn-icon" onClick={() => onStartRename(node)} title="重命名">
                ✏️
              </button>
              <button className="btn-icon" onClick={() => onDelete(node)} title="删除">
                🗑️
              </button>
            </div>
          </>
        )}
      </div>
      {isFolder && node.expanded && node.children && node.children.length > 0 && (
        <div className="folder-children">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              onSelect={onSelect}
              onToggleFolder={onToggleFolder}
              onStartRename={onStartRename}
              onDelete={onDelete}
              editingId={editingId}
              editName={editName}
              onEditNameChange={onEditNameChange}
              onRename={onRename}
              onCancelRename={onCancelRename}
              onCreateFile={onCreateFile}
              onCreateFolder={onCreateFolder}
            />
          ))}
        </div>
      )}
      {isFolder && node.expanded && node.children?.length === 0 && (
        <div className="empty-folder" style={{ paddingLeft: `${(level + 1) * 16 + 16}px` }}>
          空文件夹
        </div>
      )}
    </div>
  )
}

export default function FileTree() {
  const { state, dispatch, selectNote, saveNote, getCurrentNote, rootPath } = useApp()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [creatingType, setCreatingType] = useState<'file' | 'folder' | null>(null)
  const [creatingParent, setCreatingParent] = useState('')
  const [newName, setNewName] = useState('')

  const handleSelect = async (node: FileNode) => {
    await selectNote(node.id)
  }

  const handleToggleFolder = (nodeId: string) => {
    dispatch({ type: 'TOGGLE_FOLDER', payload: nodeId })
  }

  const handleStartRename = (node: FileNode) => {
    setEditingId(node.id)
    setEditName(node.type === 'file' ? node.name.replace('.md', '') : node.name)
  }

  const handleRename = async (node: FileNode) => {
    if (!editName.trim()) {
      setEditingId(null)
      return
    }
    try {
      const updatedNode = await window.fileSystem.renameNode(node.path, node.id, editName.trim())
      dispatch({
        type: 'UPDATE_NODE',
        payload: {
          id: node.id,
          name: updatedNode.name,
          path: updatedNode.path
        }
      })
    } catch (e) {
      console.error('重命名失败:', e)
    }
    setEditingId(null)
  }

  const handleDelete = async (node: FileNode) => {
    const typeText = node.type === 'folder' ? '文件夹' : '笔记'
    if (confirm(`确定要删除 ${typeText} "${node.name}" 吗？${node.type === 'folder' ? '\n警告：文件夹内所有内容将被删除！' : ''}`)) {
      if (state.currentNoteId === node.id) {
        await selectNote(null)
      }
      await window.fileSystem.deleteNode(node.path, node.type)
      dispatch({ type: 'DELETE_NODE', payload: node.id })
    }
  }

  const handleCreateFile = async (parentPath: string) => {
    setCreatingType('file')
    setCreatingParent(parentPath)
    setNewName('')
  }

  const handleCreateFolder = async (parentPath: string) => {
    setCreatingType('folder')
    setCreatingParent(parentPath)
    setNewName('')
  }

  const handleConfirmCreate = async () => {
    if (!newName.trim()) {
      setCreatingType(null)
      return
    }

    const currentNote = getCurrentNote()
    if (currentNote) {
      await saveNote(currentNote.id, currentNote.content || '')
    }

    try {
      if (creatingType === 'file') {
        const newNode = await window.fileSystem.createFile(newName.trim(), creatingParent)
        dispatch({ type: 'ADD_NODE', payload: newNode })
        dispatch({ type: 'SET_CURRENT_NOTE', payload: newNode.id })
      } else {
        const newNode = await window.fileSystem.createFolder(newName.trim(), creatingParent)
        dispatch({ type: 'ADD_NODE', payload: newNode })
      }
    } catch (e) {
      console.error('创建失败:', e)
    }

    setCreatingType(null)
    setNewName('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleConfirmCreate()
    } else if (e.key === 'Escape') {
      setCreatingType(null)
    }
  }

  if (!state.sidebarVisible) return null

  return (
    <div className="file-tree">
      <div className="file-tree-header">
        <span>文件树</span>
        <div className="header-actions">
          <button className="btn-icon" onClick={() => handleCreateFile(rootPath)} title="新建笔记">
            📝
          </button>
          <button className="btn-icon" onClick={() => handleCreateFolder(rootPath)} title="新建文件夹">
            📁
          </button>
        </div>
      </div>
      <div className="file-tree-content">
        {creatingType && (
          <div className="create-node-input">
            <span>{creatingType === 'file' ? '📝' : '📁'}</span>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={handleConfirmCreate}
              onKeyDown={handleKeyDown}
              placeholder={creatingType === 'file' ? '笔记名称...' : '文件夹名称...'}
              autoFocus
            />
          </div>
        )}
        {state.fileTree.map((node) => (
          <TreeNode
            key={node.id}
            node={node}
            level={0}
            onSelect={handleSelect}
            onToggleFolder={handleToggleFolder}
            onStartRename={handleStartRename}
            onDelete={handleDelete}
            editingId={editingId}
            editName={editName}
            onEditNameChange={setEditName}
            onRename={handleRename}
            onCancelRename={() => setEditingId(null)}
            onCreateFile={handleCreateFile}
            onCreateFolder={handleCreateFolder}
          />
        ))}
        {state.fileTree.length === 0 && !creatingType && (
          <div className="empty-state">
            点击顶部按钮创建笔记或文件夹
          </div>
        )}
      </div>
    </div>
  )
}