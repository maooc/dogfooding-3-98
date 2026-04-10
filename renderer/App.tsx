import { AppProvider, useApp } from './context';
import FileTree from './FileTree';
import Editor from './Editor';
import Preview from './Preview';
import Outline from './Outline';

function AppContent() {
  const { state, toggleOutline, dispatch } = useApp();
  
  return (
    <div className="app">
      <div className="sidebar">
        <FileTree />
      </div>
      
      <div className="main-content">
        <div className="editor-panel">
          <Editor />
        </div>
        <div className="preview-panel">
          <Preview />
        </div>
      </div>
      
      {state.showOutline && (
        <div className="outline-panel">
          <Outline />
        </div>
      )}
      
      <button
        className="outline-toggle"
        onClick={toggleOutline}
        title={state.showOutline ? '隐藏大纲' : '显示大纲'}
      >
        {state.showOutline ? '≫' : '≪'}
      </button>
      
      {state.error && (
        <div className="error-toast">
          {state.error}
          <button onClick={() => dispatch({ type: 'SET_ERROR', payload: null })}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
