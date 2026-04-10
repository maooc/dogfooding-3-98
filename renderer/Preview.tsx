import { useMemo } from 'react';
import { marked } from 'marked';
import { useApp } from './context';

marked.setOptions({
  gfm: true,
  breaks: true,
});

export default function Preview() {
  const { state } = useApp();
  
  const html = useMemo(() => {
    if (!state.currentNote) return '';
    try {
      return marked.parse(state.currentNote.content) as string;
    } catch {
      return '<p>渲染错误</p>';
    }
  }, [state.currentNote?.content]);
  
  if (!state.currentNote) {
    return (
      <div className="preview-empty">
        <p>预览区域</p>
      </div>
    );
  }
  
  return (
    <div className="preview">
      <div
        className="preview-content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
