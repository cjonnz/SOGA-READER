import React from 'react';
import { Columns2, ArrowRightFromLine, ArrowLeftFromLine, ScrollText } from 'lucide-react';
import { ReadingMode } from '../../types';

interface ReaderModeSelectorProps {
  mode: ReadingMode;
  onChange: (mode: ReadingMode) => void;
}

const MODES: { id: ReadingMode; label: string; icon: React.ReactNode }[] = [
  { id: 'LTR', label: 'Esq → Dir', icon: <ArrowRightFromLine size={14} /> },
  { id: 'RTL', label: 'Mangá (RTL)', icon: <ArrowLeftFromLine size={14} /> },
  { id: 'WEBTOON', label: 'Webtoon', icon: <ScrollText size={14} /> },
  { id: 'DOUBLE_PAGE', label: 'Página Dupla', icon: <Columns2 size={14} /> },
];

export const ReaderModeSelector: React.FC<ReaderModeSelectorProps> = ({ mode, onChange }) => {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#100B18] border border-[var(--color-border)]">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChange(m.id)}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
            mode === m.id
              ? 'bg-[var(--color-primary)] text-white'
              : 'text-[var(--color-text-muted)] hover:text-white'
          }`}
        >
          {m.icon}
          <span className="hidden sm:inline">{m.label}</span>
        </button>
      ))}
    </div>
  );
};
