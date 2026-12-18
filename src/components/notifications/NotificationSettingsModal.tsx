import React, { useState } from 'react';
import { X, Bell } from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { toast } from '../ui/toaster';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [settings, setSettings] = useState(() => sogaStorage.getNotificationSettings());

  if (!isOpen) return null;

  const handleSave = () => {
    sogaStorage.saveNotificationSettings(settings);
    toast.success('Preferências de notificação da YOMI atualizadas.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold flex items-center gap-2">
            <Bell size={18} className="text-[var(--color-primary)]" />
            Notificações YOMI
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          {[
            { key: 'new_chapters' as const, label: 'Novos capítulos das suas séries na YOMI' },
            { key: 'community_replies' as const, label: 'Respostas aos seus comentários' },
            { key: 'badges_unlocked' as const, label: 'Conquistas e marcas desbloqueadas' },
            { key: 'system_announcements' as const, label: 'Comunicados editoriais da YOMI' },
          ].map((opt) => (
            <label
              key={opt.key}
              className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] cursor-pointer"
            >
              <span>{opt.label}</span>
              <input
                type="checkbox"
                checked={settings[opt.key]}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                }
                className="accent-[var(--color-primary)]"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs text-[var(--color-text-muted)] hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold cursor-pointer"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};
