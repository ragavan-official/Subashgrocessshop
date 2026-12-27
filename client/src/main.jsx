import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.jsx';
import './index.css';

// Prevent accidental pinch-zoom, trackpad Ctrl+wheel zoom, and Ctrl/Cmd +/-/0 zoom across frames
if (typeof window !== 'undefined') {
  const preventGesture = (e) => e.preventDefault();
  window.addEventListener('gesturestart', preventGesture, { passive: false });
  window.addEventListener('gesturechange', preventGesture, { passive: false });
  window.addEventListener('gestureend', preventGesture, { passive: false });

  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
    },
    { passive: false }
  );

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) {
      e.preventDefault();
    }
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>
);
