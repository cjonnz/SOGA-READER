import React from 'react';
import { X, Bell, CheckCheck } from 'lucide-react';
import { NotificationItem } from '../../types';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenSeries?: (seriesId: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onOpenSeries,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-sm h-full bg-[var(--color-surface)] border-l border-[var(--color-border)] flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-[var(--color-primary)]" />
            <h3 className="font-display text-base font-bold">Notificações</h3>
          </div>
          <div className="flex items-center gap-2">
            {notifications.some((n) => !n.read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck size={14} /> Marcar lidas
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-white cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--color-text-muted)]">
              Nenhuma notificação no momento.
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  onMarkRead(item.id);
                  if (item.series_id && onOpenSeries) {
                    onOpenSeries(item.series_id);
                    onClose();
                  }
                }}
                className={`p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                  item.read
                    ? 'bg-[var(--color-background)]/50 border-[var(--color-border)] opacity-75'
                    : 'bg-[var(--color-background)] border-[var(--color-primary)]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-xs">{item.title}</span>
                  {!item.read && (
                    <span className="text-[10px] font-mono text-[var(--color-primary)]">NOVO</span>
                  )}
                </div>
                <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                  {item.message}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
