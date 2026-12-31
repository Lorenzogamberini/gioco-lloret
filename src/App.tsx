import { useEffect, useState } from 'react';
import { Benvenuto } from './ui/Benvenuto';
import { Controllo } from './ui/Controllo';

export function App() {
  const [rotta, setRotta] = useState(location.hash);
  useEffect(() => {
    const aggiorna = () => { setRotta(location.hash); scrollTo(0, 0); };
    addEventListener('hashchange', aggiorna);
    return () => removeEventListener('hashchange', aggiorna);
  }, []);
  return rotta === '#controllo' ? <Controllo /> : <Benvenuto />;
}
