import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {registerProductionServiceWorker} from './shared/pwa';

registerProductionServiceWorker();
createRoot(document.getElementById('root')!).render(<App />);
