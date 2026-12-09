import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register offline-first Service Worker using relative scope for standalone PWA & GitHub Pages
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .catch(() => {
        // Silently ignore if service worker registration is blocked in a restricted context
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
