import { createRoot } from 'react-dom/client';
import { App } from './App';
import { createFirebaseApi } from './firebase';
import '@fontsource-variable/hanken-grotesk';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App api={createFirebaseApi()} />);
