import { useApp } from './context';

export default function Outline() {
  const { state } = useApp();
  
  if (!state.currentNote || state.outline.length === 0) {
    return (
      <div className="outline">
        <div className="outline-header">
          <h3>大纲</h3>
        </div>
        <div className="outline-content empty">
          <p>暂无大纲</p>
        </div>
      </div>
    );
  }
  
  const scrollToLine = (line: number) => {
    const textarea = document.querySelector('.editor-textarea') as HTMLTextAreaElement;
    if (!textarea) return;
    
    const lines = textarea.value.split('\n');
    let position = 0;
    for (let i = 0; i < line - 1; i++) {
      position += lines[i].length + 1;
    }
    
    textarea.focus();
    textarea.setSelectionRange(position, position);
    
    const lineHeight = 22;
    const scrollTop = (line - 1) * lineHeight - textarea.clientHeight / 2;
    textarea.scrollTop = Math.max(0, scrollTop);
  };
  
  return (
    <div className="outline">
      <div className="outline-header">
        <h3>大纲</h3>
      </div>
      <div className="outline-content">
        {state.outline.map((item, index) => (
          <div
            key={index}
            className={`outline-item level-${item.level}`}
            onClick={() => scrollToLine(item.line)}
          >
            {item.text}
          </div>
        ))}
      </div>
    </div>
  );
}
