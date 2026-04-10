import { useNotes } from '../context/NotesContext';
import Sidebar from './Sidebar';
import Editor from './Editor';
import Outline from './Outline';

function Layout() {
  const { state } = useNotes();

  return (
    <div className="app">
      <Sidebar />
      <Editor />
      {state.showOutline && <Outline />}
    </div>
  );
}

export default Layout;
