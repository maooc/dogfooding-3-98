import { useState, useEffect, useCallback, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useApp } from '../context/AppContext'

export default function Editor() {
  const { getCurrentNote, saveNote, dispatch } = useApp()
  const [content, setContent] = useState('')
  const [lastSavedPath, setLastSavedPath] = useState('')
  const [lastSavedContent, setLastSavedContent] = useState('')
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const currentNote = getCurrentNote()

  useEffect(() => {
    if (currentNote?.type === 'file') {
      setContent(currentNote.content || '')
      setLastSavedContent(currentNote.content || '')
      setLastSavedPath(currentNote.path)
    } else {
      setContent('')
      setLastSavedContent('')
      setLastSavedPath('')
    }
    
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
    }
  }, [currentNote?.id])

  const doSave = useCallback(async () => {
    if (currentNote?.type === 'file' && (content !== lastSavedContent || currentNote.path !== lastSavedPath)) {
      await saveNote(currentNote.id, content)
      setLastSavedContent(content)
      setLastSavedPath(currentNote.path)
    }
  }, [currentNote, content, lastSavedContent, lastSavedPath, saveNote])

  useEffect(() => {
    saveTimerRef.current = setTimeout(() => {
      doSave()
    }, 300)
    
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
    }
  }, [content, doSave])

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value
    setContent(newContent)
    if (currentNote?.type === 'file') {
      dispatch({
        type: 'UPDATE_NODE',
        payload: { id: currentNote.id, content: newContent }
      })
    }
  }

  if (!currentNote || currentNote.type !== 'file') {
    return (
      <div className="editor-container">
        <div className="editor-empty">选择一个笔记或新建笔记开始</div>
      </div>
    )
  }

  const isSaving = content !== lastSavedContent

  return (
    <div className="editor-container">
      <div className="editor-header">
        <span className="editor-title">{currentNote.name}</span>
        <span className={`save-status ${isSaving ? 'saving' : 'saved'}`}>
          {isSaving ? '保存中...' : '✓ 已保存'}
        </span>
      </div>
      <div className="editor-split">
        <div className="editor-pane">
          <div className="pane-header">编辑</div>
          <textarea
            className="editor-textarea"
            value={content}
            onChange={handleContentChange}
            placeholder="在此编写 Markdown..."
            spellCheck={false}
          />
        </div>
        <div className="editor-pane">
          <div className="pane-header">预览</div>
          <div className="markdown-preview">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  )
}