import '@fontsource/noto-sans-sinhala/sinhala-400.css';
import '@fontsource/noto-sans-sinhala/sinhala-600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

// Shown inside the platform's own page (frontend/, at /lab), whose menu already names the lab:
// the lab then drops its own brand block (see styles/layout.css).
if (window.self !== window.top) document.documentElement.classList.add('is-embedded');

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
