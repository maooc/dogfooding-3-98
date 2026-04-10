
import { AppProvider } from './context/AppContext'
import FileTree from './components/FileTree'
import Editor from './components/Editor'
import Outline from './components/Outline'
import Toolbar from './components/Toolbar'
import './App.css'

function AppContent() {
  return (
    <div className="app">
      <Toolbar />
      <div className="main-content">
        <FileTree />
        <Editor />
        <Outline />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}