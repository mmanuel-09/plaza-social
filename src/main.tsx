import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.js';
import './index.css';

// En `strict`, `getElementById` devuelve `HTMLElement | null` y `createRoot` no acepta `null` (TS2345).
// Si alguien renombra o borra `<div id="root">` en `index.html`, este guard corta con un mensaje claro
// en lugar de ocultar el fallo con `!` o explotar dentro de React.
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('No se encontró el elemento #root en index.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);