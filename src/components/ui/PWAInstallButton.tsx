import React from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();
  if (isInstalled || !canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] text-[var(--color-text)] text-xs font-medium transition-colors cursor-pointer ${className}`}
      title="Instalar aplicativo YOMI"
    >
      <Download size={14} className="text-[var(--color-primary)]" />
      <span className="hidden xl:inline">Instalar App</span>
    </button>
  );
};
