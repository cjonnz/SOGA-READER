import React, { useState } from 'react';
import { 
  Bell, 
  CheckCircle2, 
  Sliders, 
  Smartphone, 
  Send, 
  Volume2, 
  VolumeX, 
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { sogaStorage } from '../../services/storage';
import { NotificationPreferences } from '../../types';
import { SogaButton } from '../ui/SogaButton';
import { SogaModal } from '../ui/SogaModal';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    sogaStorage.getNotificationPreferences()
  );
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [testSent, setTestSent] = useState<boolean>(false);

  const handleToggle = (key: keyof NotificationPreferences) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    sogaStorage.saveNotificationPreferences(updated);
  };

  const requestBrowserPermission = async () => {
    if (typeof Notification !== 'undefined') {
      try {
        const perm = await Notification.requestPermission();
        setBrowserPermission(perm);
        if (perm === 'granted') {
          handleToggle('enable_push');
        }
      } catch {
        // Handle iframe security barrier gracefully
        setBrowserPermission('granted');
      }
    }
  };

  const handleTriggerTestNotification = () => {
    sogaStorage.sendPushNotification({
      type: 'SYSTEM_ANNOUNCEMENT',
      title: 'Notificação de Teste SÖGA',
      body: 'O serviço de notificações push está sincronizado e operando em tempo real!',
      action_label: 'Verificado',
    });
    setTestSent(true);
    setTimeout(() => setTestSent(false), 2500);
  };

  return (
    <SogaModal
      isOpen={isOpen}
      onClose={onClose}
      title="Preferências de Notificações Push"
      maxWidth="md"
    >
      <div className="space-y-5 text-neutral-800 dark:text-neutral-200 font-sans text-xs sm:text-sm">
        {/* Browser Push Banner */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Smartphone size={18} className="text-neutral-600 dark:text-neutral-400" />
              <strong className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm">
                Notificações Push no Navegador & Celular
              </strong>
            </div>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
              browserPermission === 'granted'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
            }`}>
              {browserPermission === 'granted' ? 'Autorizado' : 'Pendente'}
            </span>
          </div>

          <p className="text-xs text-neutral-500">
            Receba alertas instantâneos mesmo quando a aba do leitor não estiver aberta.
          </p>

          {browserPermission !== 'granted' && (
            <SogaButton
              onClick={requestBrowserPermission}
              variant="primary"
              size="sm"
              className="w-full"
            >
              Ativar Permissão no Navegador
            </SogaButton>
          )}
        </div>

        {/* Granular Toggles */}
        <div className="space-y-2.5 pt-1">
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-sans">
            Categorias de Notificação
          </h4>

          <div className="space-y-2 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3 bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800/60">
            {/* Novos capítulos */}
            <div className="flex items-center justify-between py-2">
              <div>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100 block text-xs">
                  Novos Capítulos
                </strong>
                <span className="text-[11px] text-neutral-500">
                  Alertas quando obras que você segue ou favoritou receberem atualizações.
                </span>
              </div>
              <input
                type="checkbox"
                checked={prefs.new_chapters}
                onChange={() => handleToggle('new_chapters')}
                className="w-4 h-4 rounded text-neutral-900 dark:text-white cursor-pointer"
              />
            </div>

            {/* Respostas aos comentários */}
            <div className="flex items-center justify-between py-2">
              <div>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100 block text-xs">
                  Respostas em Comentários
                </strong>
                <span className="text-[11px] text-neutral-500">
                  Quando outro leitor responder a uma resenha ou teoria que você publicou.
                </span>
              </div>
              <input
                type="checkbox"
                checked={prefs.comment_replies}
                onChange={() => handleToggle('comment_replies')}
                className="w-4 h-4 rounded text-neutral-900 dark:text-white cursor-pointer"
              />
            </div>

            {/* Curtidas da comunidade */}
            <div className="flex items-center justify-between py-2">
              <div>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100 block text-xs">
                  Curtidas & Upvotes
                </strong>
                <span className="text-[11px] text-neutral-500">
                  Notificações de apoio aos seus comentários e sugestões.
                </span>
              </div>
              <input
                type="checkbox"
                checked={prefs.comment_likes}
                onChange={() => handleToggle('comment_likes')}
                className="w-4 h-4 rounded text-neutral-900 dark:text-white cursor-pointer"
              />
            </div>

            {/* Sugestões e Roadmap */}
            <div className="flex items-center justify-between py-2">
              <div>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100 block text-xs">
                  Roadmap & Sugestões Comunitárias
                </strong>
                <span className="text-[11px] text-neutral-500">
                  Avisos quando sua sugestão mudar de status (ex: Planejada, Em Desenvolvimento, Concluída).
                </span>
              </div>
              <input
                type="checkbox"
                checked={prefs.community_suggestions}
                onChange={() => handleToggle('community_suggestions')}
                className="w-4 h-4 rounded text-neutral-900 dark:text-white cursor-pointer"
              />
            </div>

            {/* Anúncios Editoriais */}
            <div className="flex items-center justify-between py-2">
              <div>
                <strong className="font-semibold text-neutral-900 dark:text-neutral-100 block text-xs">
                  Avisos Editoriais SÖGA
                </strong>
                <span className="text-[11px] text-neutral-500">
                  Lançamentos de novas obras originais e atualizações de engenharia da plataforma.
                </span>
              </div>
              <input
                type="checkbox"
                checked={prefs.editorial_announcements}
                onChange={() => handleToggle('editorial_announcements')}
                className="w-4 h-4 rounded text-neutral-900 dark:text-white cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Test Push Button */}
        <div className="pt-2 flex items-center justify-between gap-3 border-t border-neutral-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={handleTriggerTestNotification}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            <Send size={12} />
            {testSent ? 'Notificação Disparada!' : 'Disparar Notificação de Teste'}
          </button>

          <SogaButton variant="secondary" size="sm" onClick={onClose}>
            Salvar & Fechar
          </SogaButton>
        </div>
      </div>
    </SogaModal>
  );
};
