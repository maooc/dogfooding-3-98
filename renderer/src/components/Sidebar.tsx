import { useState, useCallback, useRef, useEffect } from 'react';
import { useNotes } from '../context/NotesContext';
import type { NoteFile } from '../../../shared/types';

interface FileTreeItemProps {
  item: NoteFile;
  depth: number;
}

function FileTreeItem({ item, depth }: FileTreeItemProps) {
  const { state, selectNote, deleteNote, renameNote, createNote } = useNotes();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(item.name);
  const [isCreating, setIsCreating] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemType, setNewItemType] = useState<'file' | 'folder'>('file');
  const inputRef = useRef<HTMLInputElement>(null);

  const isSelected = state.selectedNoteId === item.id;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (isCreating && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCreating]);

  const handleClick = useCallback(() => {
    if (item.isDirectory) {
      setIsExpanded(!isExpanded);
    } else {
      selectNote(item.id);
    }
  }, [item.isDirectory, item.id, isExpanded, selectNote]);

  const handleRename = useCallback(async () => {
    if (editName.trim() && editName !== item.name) {
      const result = await renameNote(item.id, editName.trim());
      if (!result.success) {
        setEditName(item.name);
      }
    } else {
      setEditName(item.name);
    }
    setIsEditing(false);
  }, [editName, item.name, item.id, renameNote]);

  const handleDelete = useCallback(async () => {
    if (confirm(`确定要删除 "${item.name}" 吗？`)) {
      await deleteNote(item.id);
    }
  }, [item.name, item.id, deleteNote]);

  const handleCreate = useCallback(async () => {
    if (newItemName.trim()) {
      const success = await createNote(
        item.id,
        newItemName.trim() + (newItemType === 'file' ? '.md' : ''),
        newItemType === 'folder'
      );
      if (success) {
        setIsExpanded(true);
      }
    }
    setIsCreating(false);
    setNewItemName('');
  }, [newItemName, newItemType, item.id, createNote]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, action: 'rename' | 'create') => {
      if (e.key === 'Enter') {
        if (action === 'rename') {
          handleRename();
        } else {
          handleCreate();
        }
      } else if (e.key === 'Escape') {
        if (action === 'rename') {
          setEditName(item.name);
          setIsEditing(false);
        } else {
          setIsCreating(false);
          setNewItemName('');
        }
      }
    },
    [handleRename, handleCreate, item.name]
  );

  const getFileIcon = () => {
    if (item.isDirectory) {
      return isExpanded ? '📂' : '📁';
    }
    return '📄';
  };

  return (
    <div>
      <div
        className={`file-tree-item ${isSelected ? 'selected' : ''}`}
        onClick={handleClick}
      >
        <div className="file-tree-indent" style={{ width: depth * 16 }} />
        <span className="file-tree-icon">{getFileIcon()}</span>
        {isEditing ? (
          <input
            ref={inputRef}
            className="file-tree-input"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => handleKeyDown(e, 'rename')}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="file-tree-name">{item.name}</span>
        )}
        {!isEditing && (
          <div className="file-tree-actions">
            {item.isDirectory && (
              <button
                className="icon-btn"
                title="新建文件"
                onClick={(e) => {
                  e.stopPropagation();
                  setNewItemType('file');
                  setIsCreating(true);
                }}
              >
                📄
              </button>
            )}
            {item.isDirectory && (
              <button
                className="icon-btn"
                title="新建文件夹"
                onClick={(e) => {
                  e.stopPropagation();
                  setNewItemType('folder');
                  setIsCreating(true);
                }}
              >
                📁
              </button>
            )}
            <button
              className="icon-btn"
              title="重命名"
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
              }}
            >
              ✏️
            </button>
            <button
              className="icon-btn"
              title="删除"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
            >
              🗑️
            </button>
          </div>
        )}
      </div>
      {isCreating && (
        <div className="file-tree-item">
          <div className="file-tree-indent" style={{ width: (depth + 1) * 16 }} />
          <span className="file-tree-icon">{newItemType === 'folder' ? '📁' : '📄'}</span>
          <input
            ref={inputRef}
            className="file-tree-input"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onBlur={handleCreate}
            onKeyDown={(e) => handleKeyDown(e, 'create')}
            placeholder={newItemType === 'folder' ? '文件夹名称' : '文件名'}
          />
        </div>
      )}
      {item.isDirectory && isExpanded && item.children && (
        <div>
          {item.children.map((child) => (
            <FileTreeItem key={child.id} item={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

function Sidebar() {
  const { state, createNote, refreshFileTree, toggleOutline } = useNotes();
  const [isCreating, setIsCreating] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemType, setNewItemType] = useState<'file' | 'folder'>('file');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCreating && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCreating]);

  const handleCreateRoot = async () => {
    if (newItemName.trim()) {
      await createNote(
        null,
        newItemName.trim() + (newItemType === 'file' ? '.md' : ''),
        newItemType === 'folder'
      );
    }
    setIsCreating(false);
    setNewItemName('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCreateRoot();
    } else if (e.key === 'Escape') {
      setIsCreating(false);
      setNewItemName('');
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">笔记</span>
        <div className="sidebar-actions">
          <button
            className="icon-btn"
            title="新建笔记"
            onClick={() => {
              setNewItemType('file');
              setIsCreating(true);
            }}
          >
            📝
          </button>
          <button
            className="icon-btn"
            title="新建文件夹"
            onClick={() => {
              setNewItemType('folder');
              setIsCreating(true);
            }}
          >
            📁
          </button>
          <button className="icon-btn" title="刷新" onClick={refreshFileTree}>
            🔄
          </button>
          <button
            className="icon-btn"
            title={state.showOutline ? '隐藏大纲' : '显示大纲'}
            onClick={toggleOutline}
          >
            {state.showOutline ? '📋' : '📑'}
          </button>
        </div>
      </div>
      <div className="file-tree">
        {isCreating && (
          <div className="file-tree-item">
            <span className="file-tree-icon">{newItemType === 'folder' ? '📁' : '📄'}</span>
            <input
              ref={inputRef}
              className="file-tree-input"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onBlur={handleCreateRoot}
              onKeyDown={handleKeyDown}
              placeholder={newItemType === 'folder' ? '文件夹名称' : '文件名'}
            />
          </div>
        )}
        {state.fileTree.map((item) => (
          <FileTreeItem key={item.id} item={item} depth={0} />
        ))}
      </div>
    </div>
  );
}

export default Sidebar;
