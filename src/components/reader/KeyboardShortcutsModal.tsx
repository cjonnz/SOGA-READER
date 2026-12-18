import React from 'react';
import { X, Keyboard, Command } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  direction?: 'RTL' | 'LTR' | 'VERTICAL' | 'AUTO';
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
  direction = 'LTR',
}) => {
  if (!isOpen) return null;

  const isRtl = direction === 'RTL';

  const shortcuts = [
    { key: isRtl ? '→' : '←', desc: isRtl ? 'Próxima Página' : 'Página Anterior' },
    { key: isRtl ? '←' : '→', desc: isRtl ? 'Página Anterior' : 'Próxima Página' },
    { key: 'Espaço', desc: 'Rolar tela para baixo (modo contínuo)' },
    { key: 'F', desc: 'Alternar Modo Tela Cheia' },
    { key: 'D', desc: 'Abrir Gaveta de Capítulos' },
    { key: 'M / L', desc: 'Alternar Layout (Página Única / Contínua)' },
    { key: 'S', desc: 'Abrir Ajustes de Leitura & Filtros de Luz' },
    { key: 'B', desc: 'Marcar / Desmarcar Página Atual' },
    { key: 'N', desc: 'Anotação Privada na Página' },
    { key: 'P', desc: 'Fila de Pré-carregamento (Cache RAM/GPU)' },
    { key: '+ / -', desc: 'Ajustar Zoom / Escala da Página' },
    { key: 'Esc', desc: 'Ocultar Controles / Fechar Modais' },
    { key: '?', desc: 'Abrir / Fechar esta ajuda de atalhos' },
  ];

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg bg-neutral-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl p-6 text-white backdrop-blur-xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <Keyboard size={16} />
            </div>
            <div>
              <h3 className="font-serif text-base font-bold">Atalhos de Teclado (Modo Pro)</h3>
              <p className="text-xs text-neutral-400 font-sans">Navegação rápida otimizada para desktop</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto pr-1">
          {shortcuts.map((s, idx) => (
            <div 
              key={idx}
              className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs font-sans"
            >
              <span className="text-neutral-300 pr-2">{s.desc}</span>
              <kbd className="px-2 py-1 rounded-md bg-neutral-800 border border-white/15 font-mono text-[11px] font-bold text-orange-400 shadow-inner shrink-0">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-neutral-400 font-sans">
          <span>{isRtl ? 'Orientação atual: Mangá Japonês (RTL)' : 'Orientação atual: Ocidental / Vertical'}</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-medium transition-colors cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
