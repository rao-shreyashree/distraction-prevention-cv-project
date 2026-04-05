/**
 * index.js
 * ─────────────────────────────────────────────────────────────
 * Application entry point.
 * Imports global styles, mounts React root.
 * ─────────────────────────────────────────────────────────────
 */

import React        from 'react';
import ReactDOM     from 'react-dom/client';
import App          from './App.jsx';

// Global styles — order matters: base → animations → components
import './styles/global.css';
import './styles/animations.css';
import './styles/dashboard.css';
import './styles/overlays.css';

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
