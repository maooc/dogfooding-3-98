import { useRef, useEffect } from 'react';
import { useApp } from './context';

export default function Editor() {
  const { state, updateContent } = useApp();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  useEffect(() => {
    if (textareaRef.current && state.currentNote) {
      textareaRef.current.value = state.currentNote.content;
    }
  }, [state.currentPath]);
  
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateContent(e.target.value);
  };
  
  if (!state.currentNote) {
    return (
      <div className="editor-empty">
        <p>选择一个笔记开始编辑</p>
        <p className="hint">或从左侧创建新笔记</p>
      </div>
    );
  }
  
  return (
    <div className="editor">
      <textarea
        ref={textareaRef}
        className="editor-textarea"
        defaultValue={state.currentNote.content}
        onChange={handleChange}
        placeholder="开始编写 Markdown..."
        spellCheck={false}
      />
    </div>
  );
}
