import { useState, useRef, useEffect } from 'react';
import { useApp } from './context';
import type { NoteFile } from '../shared/types';

function FileTreeItem({ file, depth = 0 }: { file: NoteFile; depth?: number }) {
  const {
    state,
    selectNote,
    toggleFolder,
    startRename,
    cancelRename,
    commitRename,
    deleteItem,
    createNote,
    createFolder,
    setEditingName,
  } = useApp();
  
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const isExpanded = state.expandedFolders.has(file.path);
  const isSelected = state.currentPath === file.path;
  const isEditing = state.editingPath === file.path;
  
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);
  
  const handleClick = () => {
    if (file.isDirectory) {
      toggleFolder(file.path);
    } else {
      selectNote(file.path);
    }
  };
  
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      commitRename();
    } else if (e.key === 'Escape') {
      cancelRename();
    }
  };
  
  const handleBlur = () => {
    commitRename();
  };
  
  const handleRename = () => {
    setContextMenu(null);
    startRename(file.path, file.name);
  };
  
  const handleDelete = async () => {
    setContextMenu(null);
    if (confirm(`确定删除 "${file.name}" 吗?`)) {
      await deleteItem(file.path);
    }
  };
  
  const handleNewNote = async () => {
    setContextMenu(null);
    const parentPath = file.isDirectory ? file.path : file.path.substring(0, file.path.lastIndexOf('/'));
    await createNote(parentPath || undefined);
  };
  
  const handleNewFolder = async () => {
    setContextMenu(null);
    const parentPath = file.isDirectory ? file.path : file.path.substring(0, file.path.lastIndexOf('/'));
    await createFolder(parentPath || undefined);
  };
  
  const childFiles = state.files.filter(f => {
    const parentPath = f.path.substring(0, f.path.lastIndexOf('/'));
    return parentPath === file.path;
  });
  
  return (
    <>
      <div
        className={`file-item ${isSelected ? 'selected' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        {file.isDirectory && (
          <span className="folder-icon">{isExpanded ? '▼' : '▶'}</span>
        )}
        {!file.isDirectory && <span className="file-icon">📄</span>}
        
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            className="rename-input"
            value={state.editingName}
            onChange={(e) => setEditingName(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="file-name">{file.name}</span>
        )}
      </div>
      
      {file.isDirectory && isExpanded && childFiles.length > 0 && (
        <div className="file-children">
          {childFiles
            .sort((a, b) => {
              if (a.isDirectory !== b.isDirectory) {
                return a.isDirectory ? -1 : 1;
              }
              return a.name.localeCompare(b.name);
            })
            .map((child) => (
              <FileTreeItem key={child.path} file={child} depth={depth + 1} />
            ))}
        </div>
      )}
      
      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={() => setContextMenu(null)}
        >
          {file.isDirectory && (
            <>
              <div className="menu-item" onClick={handleNewNote}>
                新建笔记
              </div>
              <div className="menu-item" onClick={handleNewFolder}>
                新建文件夹
              </div>
            </>
          )}
          <div className="menu-item" onClick={handleRename}>
            重命名
          </div>
          <div className="menu-item danger" onClick={handleDelete}>
            删除
          </div>
        </div>
      )}
    </>
  );
}

export default function FileTree() {
  const { state, createNote, createFolder } = useApp();
  
  const rootFiles = state.files.filter(f => {
    const parentPath = f.path.substring(0, f.path.lastIndexOf('/'));
    return parentPath === state.notesDir;
  });
  
  const handleNewNote = () => {
    createNote();
  };
  
  const handleNewFolder = () => {
    createFolder();
  };
  
  return (
    <div className="file-tree">
      <div className="file-tree-header">
        <h3>笔记列表</h3>
        <div className="file-tree-actions">
          <button onClick={handleNewNote} title="新建笔记">
            ➕
          </button>
          <button onClick={handleNewFolder} title="新建文件夹">
            📁
          </button>
        </div>
      </div>
      
      <div className="file-tree-content">
        {state.isLoading ? (
          <div className="loading">加载中...</div>
        ) : rootFiles.length === 0 ? (
          <div className="empty">暂无笔记，点击上方按钮创建</div>
        ) : (
          rootFiles
            .sort((a, b) => {
              if (a.isDirectory !== b.isDirectory) {
                return a.isDirectory ? -1 : 1;
              }
              return a.name.localeCompare(b.name);
            })
            .map((file) => <FileTreeItem key={file.path} file={file} />)
        )}
      </div>
    </div>
  );
}
