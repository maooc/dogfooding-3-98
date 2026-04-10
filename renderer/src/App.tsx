import { NotesProvider } from './context/NotesContext';
import Layout from './components/Layout';
import './styles/App.css';

function App() {
  return (
    <NotesProvider>
      <Layout />
    </NotesProvider>
  );
}

export default App;
