import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource-variable/figtree/wght.css';
import './stile.css';
import { App } from './App';
import { Paracadute } from './ui/Paracadute';

createRoot(document.getElementById('root')!).render(<Paracadute><App /></Paracadute>);
