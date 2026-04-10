import { useCallback } from 'react';
import { useNotes } from '../context/NotesContext';
import { marked } from 'marked';

function Editor() {
  const { state, updateContent } = useNotes();

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      updateContent(e.target.value);
    },
    [updateContent]
  );

  const renderMarkdown = (content: string): string => {
    try {
      return marked.parse(content, { async: false }) as string;
    } catch {
      return content;
    }
  };

  if (!state.selectedNoteId) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <div className="empty-state-text">选择一个笔记开始编辑</div>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="editor-container">
        <div className="editor-pane">
          <textarea
            className="editor-textarea"
            value={state.currentContent}
            onChange={handleChange}
            placeholder="开始输入 Markdown..."
            spellCheck={false}
          />
        </div>
        <div className="preview-pane">
          <div
            className="preview-content"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(state.currentContent) }}
          />
        </div>
      </div>
      <div className="status-bar">
        <span className="status-bar-item">
          {state.saveStatus === 'saved' && '✓ 已保存'}
          {state.saveStatus === 'saving' && '⏳ 保存中...'}
          {state.saveStatus === 'unsaved' && '● 未保存'}
        </span>
        <span className="status-bar-item">
          {state.currentContent.length} 字符
        </span>
        <span className="status-bar-item">
          {state.currentContent.split('\n').length} 行
        </span>
      </div>
    </div>
  );
}

export default Editor;
