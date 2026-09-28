import React, { useEffect, useState } from 'react';
import { Award, Trophy, Crown, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { Badge } from '../../data/badges';

interface BadgeUnlockToastProps {
  badge: Badge | null;
  onClose: () => void;
}

export const BadgeUnlockToast: React.FC<BadgeUnlockToastProps> = ({ badge, onClose }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (badge) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(onClose, 300);
      }, 5500);
      return () => clearTimeout(timer);
    }
  }, [badge, onClose]);

  if (!badge) return null;

  const rarityColor = 
    badge.rarity === 'LENDÁRIO' ? 'from-amber-500/30 via-yellow-500/20 to-amber-600/30 border-amber-400 text-amber-300' :
    badge.rarity === 'ÉPICO' ? 'from-purple-500/30 via-indigo-500/20 to-purple-600/30 border-purple-400 text-purple-300' :
    badge.rarity === 'RARO' ? 'from-blue-500/30 via-cyan-500/20 to-blue-600/30 border-blue-400 text-blue-300' :
    'from-emerald-500/30 via-teal-500/20 to-emerald-600/30 border-emerald-400 text-emerald-300';

  return (
    <div
      className={`fixed top-5 right-5 z-50 max-w-sm w-full p-4 rounded-2xl bg-[#0F172A]/95 dark:bg-[#121620]/95 backdrop-blur-xl border border-amber-500/40 shadow-2xl text-white transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-4 opacity-0 scale-95 pointer-events-none'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/30 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 shadow-lg animate-bounce">
          <Trophy size={24} />
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
            <Sparkles size={13} />
            <span>Marca Desbloqueada!</span>
          </div>

          <h4 className="font-serif text-base font-bold text-white truncate">
            {badge.title}
          </h4>

          <p className="text-xs text-neutral-300 font-sans leading-relaxed line-clamp-2">
            {badge.description}
          </p>

          <div className="pt-1 flex items-center gap-2">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-neutral-200 border border-white/15 uppercase font-bold">
              {badge.rarity}
            </span>
            <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 size={13} />
              Adicionada ao perfil
            </span>
          </div>
        </div>

        <button
          onClick={() => {
            setVisible(false);
            setTimeout(onClose, 300);
          }}
          className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Fechar notificação"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
