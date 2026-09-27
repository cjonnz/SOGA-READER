import React from 'react';
import { X, Award, CheckCircle2, Lock, Calendar, Shield } from 'lucide-react';
import { Badge, BadgeTier, UserBadge } from '../../types';
import { BadgeIconRenderer } from '../ui/BadgeIconRenderer';

interface BadgeDetailModalProps {
  badge: Badge | null;
  userBadge?: UserBadge | null;
  isOpen: boolean;
  onClose: () => void;
}

const TIER_COLORS: Record<BadgeTier, { border: string; bg: string; text: string; badgeLabel: string; glow?: string }> = {
  COMUM: {
    border: 'border-[#E4E4E7] dark:border-neutral-700',
    bg: 'bg-neutral-100 dark:bg-neutral-800',
    text: 'text-neutral-700 dark:text-neutral-300',
    badgeLabel: 'Comum',
  },
  INCOMUM: {
    border: 'border-emerald-300 dark:border-emerald-700',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    badgeLabel: 'Incomum',
  },
  RARO: {
    border: 'border-sky-300 dark:border-sky-700',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    text: 'text-sky-700 dark:text-sky-300',
    badgeLabel: 'Raro',
  },
  EPICO: {
    border: 'border-purple-300 dark:border-purple-700',
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    text: 'text-purple-700 dark:text-purple-300',
    badgeLabel: 'Épico',
  },
  LENDARIO: {
    border: 'border-[#FF5500] dark:border-orange-500',
    bg: 'bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/10 text-orange-700 dark:text-orange-400',
    text: 'text-orange-700 dark:text-orange-400',
    badgeLabel: 'Lendário (Aura Solar)',
    glow: 'shadow-lg shadow-orange-500/25 ring-2 ring-orange-500/40',
  },
};

export const BadgeDetailModal: React.FC<BadgeDetailModalProps> = ({
  badge,
  userBadge,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !badge) return null;

  const tierStyle = (badge.tier && TIER_COLORS[badge.tier]) || TIER_COLORS.COMUM;
  const isUnlocked = Boolean(userBadge);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs font-sans">
      <div className="bg-white dark:bg-neutral-900 border border-[#E4E4E7] dark:border-neutral-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="relative p-6 text-center border-b border-neutral-100 dark:border-neutral-800 bg-gradient-to-b from-neutral-50 to-transparent dark:from-neutral-800/30">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          {/* Large Badge Icon Centerpiece with Solar/Gold aura if Legendary */}
          <div className={`mx-auto w-24 h-24 rounded-2xl flex items-center justify-center text-4xl shadow-md mb-3 relative border-2 ${tierStyle.border} ${tierStyle.glow || ''} ${
            isUnlocked 
              ? badge.tier === 'LENDARIO'
                ? 'bg-gradient-to-br from-amber-400 via-orange-500 to-amber-600 text-white'
                : badge.tier === 'EPICO'
                ? 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white'
                : badge.tier === 'RARO'
                ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white'
                : 'bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100'
              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 grayscale'
          }`}>
            <BadgeIconRenderer iconName={badge.icon} size={42} />
            {isUnlocked ? (
              <span className="absolute -bottom-2 -right-2 p-1.5 rounded-full bg-emerald-500 text-white shadow-xs">
                <CheckCircle2 size={16} />
              </span>
            ) : (
              <span className="absolute -bottom-2 -right-2 p-1.5 rounded-full bg-neutral-400 text-white shadow-xs">
                <Lock size={14} />
              </span>
            )}
          </div>

          <span
            className={`inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-1.5 ${tierStyle.bg} ${tierStyle.text} border ${tierStyle.border}`}
          >
            Marca {tierStyle.badgeLabel} • {badge.category}
          </span>

          <h3 className="font-serif text-xl font-bold text-neutral-900 dark:text-neutral-100">
            {badge.name}
          </h3>

          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs mx-auto">
            {badge.description}
          </p>
        </div>

        {/* Criteria & Stats */}
        <div className="p-6 space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">Requisito de Conquista:</span>
              <span className="font-mono text-neutral-900 dark:text-neutral-200 font-semibold">
                {badge.criteria_description}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">Raridade no SÖGA:</span>
              <span className="font-mono text-neutral-700 dark:text-neutral-300">
                Apenas ~{badge.rarity_percentage}% dos leitores possuem
              </span>
            </div>
          </div>

          {/* Status Details */}
          <div className="flex items-center justify-between py-2 border-t border-neutral-100 dark:border-neutral-800">
            <span className="text-neutral-500 dark:text-neutral-400">Status no Perfil:</span>
            {isUnlocked ? (
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <CheckCircle2 size={14} />
                <span>
                  Conquistada em {userBadge?.earned_at ? new Date(userBadge.earned_at).toLocaleDateString('pt-BR') : 'Hoje'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-neutral-400 font-medium">
                <Lock size={14} />
                <span>Ainda não desbloqueada</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-neutral-100 dark:border-neutral-800 flex justify-end bg-neutral-50/50 dark:bg-neutral-900/50">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90 transition-opacity"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
