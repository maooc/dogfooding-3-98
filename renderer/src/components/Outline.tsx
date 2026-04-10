import { useNotes } from '../context/NotesContext';

function Outline() {
  const { state } = useNotes();

  const handleClick = (line: number) => {
    // Scroll to the corresponding line in the editor
    const textarea = document.querySelector('.editor-textarea') as HTMLTextAreaElement;
    if (textarea) {
      const lines = state.currentContent.split('\n');
      let charIndex = 0;
      for (let i = 0; i < line && i < lines.length; i++) {
        charIndex += lines[i].length + 1;
      }
      textarea.focus();
      textarea.setSelectionRange(charIndex, charIndex);
      
      // Calculate scroll position
      const lineHeight = 22.4; // Approximate line height in pixels
      textarea.scrollTop = line * lineHeight - textarea.clientHeight / 2;
    }
  };

  if (state.outline.length === 0) {
    return (
      <div className="outline-panel">
        <div className="outline-header">
          <span className="outline-title">大纲</span>
        </div>
        <div className="outline-list">
          <div style={{ padding: '20px', color: 'var(--text-secondary)', textAlign: 'center', fontSize: '13px' }}>
            暂无标题
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="outline-panel">
      <div className="outline-header">
        <span className="outline-title">大纲</span>
      </div>
      <div className="outline-list">
        {state.outline.map((item, index) => (
          <div
            key={index}
            className={`outline-item level-${item.level}`}
            onClick={() => handleClick(item.line)}
            title={item.text}
          >
            {item.text}
          </div>
        ))}
      </div>
    </div>
  );
}

export default Outline;
