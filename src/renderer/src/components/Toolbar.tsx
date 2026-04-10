
import { useApp } from '../context/AppContext'

export default function Toolbar() {
  const { state, dispatch } = useApp()

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <button
          className={`toolbar-btn ${state.sidebarVisible ? 'active' : ''}`}
          onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
          title="Toggle File Tree"
        >
          📁
        </button>
        <button
          className={`toolbar-btn ${state.outlineVisible ? 'active' : ''}`}
          onClick={() => dispatch({ type: 'TOGGLE_OUTLINE' })}
          title="Toggle Outline"
        >
          📑
        </button>
      </div>
      <div className="toolbar-center">
        <span className="app-title">Markdown Notes</span>
      </div>
      <div className="toolbar-right"></div>
    </div>
  )
}