import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register Service Worker for offline caching and automatic background updates
registerSW({
  immediate: true,
  onNeedRefresh() {
    // Auto-update strategy activates cleanly on next navigation or user trigger
  },
  onOfflineReady() {
    // App shell and assets are cached for offline use
  },
});

createRoot(document.getElementById('root')!).render(<App />);
