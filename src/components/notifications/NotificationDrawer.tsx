import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  CheckCheck, 
  Trash2, 
  Settings, 
  BookOpen, 
  MessageSquare, 
  ThumbsUp, 
  Award, 
  Info,
  X,
  ExternalLink
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { AppNotification } from '../../types';
import { SogaBadge } from '../ui/SogaBadge';
import { NotificationSettingsModal } from './NotificationSettingsModal';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToSeries?: (seriesId: string, chapterId?: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  onNavigateToSeries,
}) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);

  const refreshList = () => {
    setNotifications(sogaStorage.getNotifications());
  };

  useEffect(() => {
    refreshList();
    const unsub = sogaStorage.subscribe(refreshList);
    return () => {
      unsub();
    };
  }, []);

  if (!isOpen) return null;

  const filtered = filter === 'UNREAD' 
    ? notifications.filter((n) => !(n.is_read ?? n.read)) 
    : notifications;

  const unreadCount = notifications.filter((n) => !(n.is_read ?? n.read)).length;

  const handleMarkAllRead = () => {
    sogaStorage.markAllNotificationsAsRead();
    refreshList();
  };

  const handleNotificationClick = (n: AppNotification) => {
    sogaStorage.markNotificationAsRead(n.id);
    refreshList();
    if (n.series_id && onNavigateToSeries) {
      onClose();
      onNavigateToSeries(n.series_id, n.chapter_id);
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    sogaStorage.deleteNotification(id);
    refreshList();
  };

  const getIconForType = (type: AppNotification['type']) => {
    switch (type) {
      case 'NEW_CHAPTER':
        return <BookOpen size={16} className="text-amber-500" />;
      case 'COMMENT_REPLY':
        return <MessageSquare size={16} className="text-sky-500" />;
      case 'COMMENT_LIKE':
        return <ThumbsUp size={16} className="text-emerald-500" />;
      case 'ROADMAP_UPDATE':
        return <Award size={16} className="text-[#FF5500]" />;
      default:
        return <Info size={16} className="text-neutral-500" />;
    }
  };

  const formatTimeAgo = (isoString: string) => {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    if (diffMinutes < 1) return 'Agora mesmo';
    if (diffMinutes < 60) return `Há ${diffMinutes} min`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `Há ${diffHours} h`;
    const diffDays = Math.floor(diffHours / 24);
    return `Há ${diffDays} d`;
  };

  return (
    <>
      <div 
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end transition-opacity"
        onClick={onClose}
      >
        <div 
          className="w-full max-w-md bg-white dark:bg-neutral-900 h-full shadow-2xl flex flex-col z-50 border-l border-neutral-200 dark:border-neutral-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell size={18} className="text-neutral-700 dark:text-neutral-300" />
              <h3 className="font-serif font-semibold text-base text-neutral-900 dark:text-neutral-100">
                Notificações Push
              </h3>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white font-mono">
                  {unreadCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowSettingsModal(true)}
                className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                title="Configurar Notificações"
              >
                <Settings size={17} />
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Subheader Toolbar */}
          <div className="px-4 py-2 bg-neutral-50 dark:bg-neutral-950/60 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setFilter('ALL')}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  filter === 'ALL'
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                Todas ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('UNREAD')}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  filter === 'UNREAD'
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                }`}
              >
                Não Lidas ({unreadCount})
              </button>
            </div>

            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1"
              >
                <CheckCheck size={13} /> Ler todas
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/60">
            {filtered.length === 0 ? (
              <div className="p-12 text-center text-neutral-400 space-y-2">
                <Bell size={28} className="mx-auto opacity-40" />
                <p className="text-xs font-medium">Nenhuma notificação encontrada.</p>
                <p className="text-[11px] text-neutral-500">
                  Você está com todas as leituras e alertas da comunidade em dia!
                </p>
              </div>
            ) : (
              filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={`p-4 transition-colors cursor-pointer flex items-start gap-3 relative group ${
                    !(item.is_read ?? item.read)
                      ? 'bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100/50 dark:hover:bg-amber-950/30'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                  }`}
                >
                  {/* Icon */}
                  <div className="mt-0.5 p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 shrink-0">
                    {getIconForType(item.type)}
                  </div>

                  {/* Body */}
                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-2">
                      <strong className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
                        {item.title}
                      </strong>
                      {!(item.is_read ?? item.read) && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5 line-clamp-2">
                      {item.body}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-neutral-400 mt-2">
                      <span>{formatTimeAgo(item.created_at)}</span>
                      {item.action_label && (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-0.5">
                          {item.action_label} →
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Delete Item */}
                  <button
                    onClick={(e) => handleDelete(e, item.id)}
                    className="absolute top-3 right-3 p-1 text-neutral-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Excluir notificação"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showSettingsModal && (
        <NotificationSettingsModal
          isOpen={true}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </>
  );
};
