import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// --- SEGURANÇA E PROTEÇÃO DE CONTEÚDO (ANTI-INSPECT & ANTI-DOWNLOAD) ---
// 1. Inibir ação do botão direito do mouse globalmente
document.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

// 2. Inibir atalhos de teclado para inspeção e salvamento de página
document.addEventListener('keydown', (e) => {
  const isCtrlOrCmd = e.ctrlKey || e.metaKey;
  const isShift = e.shiftKey;
  const isAlt = e.altKey;
  const key = e.key.toUpperCase();

  // Bloqueio do F12 (DevTools)
  if (e.key === 'F12') {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }

  // Bloqueio de Ctrl+Shift+I, Ctrl+Shift+J, Cmd+Option+I, Cmd+Option+J (Inspecionar elemento / Console)
  if (isCtrlOrCmd && ((isShift && (key === 'I' || key === 'J' || key === 'C')) || (isAlt && (key === 'I' || key === 'J')))) {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }

  // Bloqueio de Ctrl+U, Cmd+U (Ver código-fonte da página)
  if (isCtrlOrCmd && key === 'U') {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }

  // Bloqueio de Ctrl+S, Cmd+S (Salvar página da web)
  if (isCtrlOrCmd && key === 'S') {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
