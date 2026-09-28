import React from 'react';
import { 
  BookOpen, 
  Clock, 
  Award, 
  Trophy, 
  Crown, 
  Moon, 
  Compass, 
  MessageSquare, 
  Users, 
  Star, 
  Bookmark, 
  Heart, 
  Globe2, 
  ShieldCheck, 
  Calendar, 
  Shield, 
  Lock,
  Pin,
  CheckCircle2
} from 'lucide-react';
import { Badge, UserBadgeProgress } from '../../data/badges';

interface BadgeCardProps {
  badge: Badge;
  progress: UserBadgeProgress;
  onTogglePin?: (badgeId: string) => void;
  canPin?: boolean;
}

export const BadgeCard: React.FC<BadgeCardProps> = ({
  badge,
  progress,
  onTogglePin,
  canPin = false,
}) => {
  const isUnlocked = progress.unlocked;
  const pct = Math.min(100, Math.round((progress.currentProgress / badge.maxProgress) * 100));

  // Render Lucide icon based on badge icon string
  const renderIcon = (size = 22) => {
    switch (badge.icon) {
      case 'BookOpen': return <BookOpen size={size} />;
      case 'Clock': return <Clock size={size} />;
      case 'Award': return <Award size={size} />;
      case 'Trophy': return <Trophy size={size} />;
      case 'Crown': return <Crown size={size} />;
      case 'Moon': return <Moon size={size} />;
      case 'Compass': return <Compass size={size} />;
      case 'MessageSquare': return <MessageSquare size={size} />;
      case 'Users': return <Users size={size} />;
      case 'Star': return <Star size={size} />;
      case 'Bookmark': return <Bookmark size={size} />;
      case 'Heart': return <Heart size={size} />;
      case 'Globe2': return <Globe2 size={size} />;
      case 'ShieldCheck': return <ShieldCheck size={size} />;
      case 'Calendar': return <Calendar size={size} />;
      case 'Shield': return <Shield size={size} />;
      default: return <Award size={size} />;
    }
  };

  // Rarity Styling with adaptive Light/Dark classes
  const rarityBorder = {
    COMUM: 'border-[#E2E8F0] dark:border-neutral-800 bg-white dark:bg-[#121620]',
    RARO: 'border-blue-300 dark:border-blue-500/40 bg-blue-50/50 dark:bg-blue-950/20 shadow-xs',
    ÉPICO: 'border-purple-300 dark:border-purple-500/50 bg-purple-50/50 dark:bg-purple-950/25 shadow-xs',
    LENDÁRIO: 'border-amber-400 dark:border-amber-400 bg-gradient-to-br from-amber-50 dark:from-amber-950/30 via-white dark:via-[#121620] to-yellow-50 dark:to-yellow-950/20 shadow-md ring-1 ring-amber-400/40',
  }[badge.rarity];

  const rarityBadgeColor = {
    COMUM: 'text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800',
    RARO: 'text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-500/30 bg-blue-100/60 dark:bg-blue-500/10',
    ÉPICO: 'text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-500/40 bg-purple-100/60 dark:bg-purple-500/15',
    LENDÁRIO: 'text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-400/50 bg-amber-100 dark:bg-amber-500/20 font-bold',
  }[badge.rarity];

  const iconContainerColor = {
    COMUM: 'text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700',
    RARO: 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-500/20 border-blue-300 dark:border-blue-500/40 shadow-xs',
    ÉPICO: 'text-purple-600 dark:text-purple-300 bg-purple-100 dark:bg-purple-500/25 border-purple-300 dark:border-purple-400 shadow-xs',
    LENDÁRIO: 'text-amber-600 dark:text-amber-300 bg-amber-100 dark:bg-amber-500/30 border-amber-300 dark:border-amber-400 shadow-md',
  }[badge.rarity];

  return (
    <div
      className={`relative p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden group shadow-xs ${
        isUnlocked
          ? `${rarityBorder} hover:scale-[1.01]`
          : 'border-neutral-200 dark:border-neutral-800/80 bg-neutral-50 dark:bg-[#0E0E12] opacity-60 grayscale hover:opacity-85 transition-opacity'
      }`}
    >
      {/* Pin button (if user is managing pins on profile) */}
      {isUnlocked && canPin && onTogglePin && (
        <button
          onClick={() => onTogglePin(badge.id)}
          className={`absolute top-3.5 right-3.5 p-2 rounded-xl border transition-all cursor-pointer ${
            progress.isPinned
              ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
              : 'bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-amber-600 dark:hover:text-amber-400 border-neutral-200 dark:border-neutral-700'
          }`}
          title={progress.isPinned ? 'Desafixar do Perfil' : 'Fixar no Perfil'}
          aria-label={progress.isPinned ? 'Desafixar do Perfil' : 'Fixar no Perfil'}
        >
          <Pin size={15} className={progress.isPinned ? 'fill-current' : ''} />
        </button>
      )}

      {/* Top Details */}
      <div className="flex items-start gap-4">
        <div
          className={`w-13 h-13 rounded-xl flex items-center justify-center border shrink-0 transition-transform group-hover:scale-105 ${
            isUnlocked ? iconContainerColor : 'bg-neutral-200 dark:bg-neutral-900 border-neutral-300 dark:border-neutral-800 text-neutral-500 dark:text-neutral-600'
          }`}
        >
          {isUnlocked ? renderIcon(24) : <Lock size={22} />}
        </div>

        <div className="space-y-1.5 min-w-0 pr-6">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs uppercase font-mono px-2.5 py-0.5 rounded-full border font-bold ${rarityBadgeColor}`}>
              {badge.rarity}
            </span>
            <span className="text-xs text-neutral-600 dark:text-neutral-400 font-mono font-medium">
              {badge.category}
            </span>
          </div>

          <h4 className="font-serif text-base font-bold text-neutral-900 dark:text-white truncate">
            {badge.isSecret && !isUnlocked ? 'Conquista Secreta' : badge.title}
          </h4>

          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 font-sans leading-relaxed line-clamp-2">
            {badge.isSecret && !isUnlocked 
              ? 'Descubra esta marca através de ações misteriosas no SÖGA.' 
              : badge.description}
          </p>
        </div>
      </div>

      {/* Progress Bar (Visible for locked or partial badges) */}
      <div className="mt-4 pt-3.5 border-t border-neutral-200 dark:border-neutral-800/80">
        <div className="flex items-center justify-between text-xs font-mono font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
          <span className="flex items-center gap-1">
            {isUnlocked ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                <CheckCircle2 size={14} />
                Desbloqueado
              </span>
            ) : (
              'Progresso'
            )}
          </span>
          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
            {progress.currentProgress} / {badge.maxProgress} ({pct}%)
          </span>
        </div>
        <div className="w-full h-2 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden p-0.5">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              isUnlocked ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
            style={{ width: `${Math.max(pct > 0 ? 3 : 0, pct)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
