import React from 'react';
import { Award, Pin, Lock } from 'lucide-react';
import { Badge, UserBadgeProgress } from '../../data/badges';

interface BadgeCardProps {
  badge: Badge;
  progress: UserBadgeProgress;
  onTogglePin?: (badgeId: string) => void;
  canPin?: boolean;
  onClick?: () => void;
}

const RARITY_STYLES: Record<Badge['rarity'], string> = {
  COMUM: 'text-slate-300 border-white/15 bg-white/5',
  RARO: 'text-sky-300 border-sky-500/35 bg-sky-500/10',
  ÉPICO: 'text-purple-300 border-[#7526C7]/50 bg-[#7526C7]/20',
  LENDÁRIO: 'text-amber-300 border-amber-500/45 bg-amber-500/15',
};

export const BadgeCard: React.FC<BadgeCardProps> = ({
  badge,
  progress,
  onTogglePin,
  canPin,
  onClick,
}) => {
  const pct = Math.min(100, Math.round((progress.current / badge.target) * 100));

  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
        progress.unlocked
          ? 'bg-[var(--color-surface)] border-[var(--color-primary)]/40 shadow-sm'
          : 'bg-[var(--color-background)]/70 border-[var(--color-border)] opacity-80'
      } ${onClick ? 'cursor-pointer hover:border-[var(--color-primary)]' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              progress.unlocked
                ? 'bg-[var(--color-primary)]/20 text-[var(--color-primary)]'
                : 'bg-white/5 text-[var(--color-text-muted)]'
            }`}
          >
            {progress.unlocked ? <Award size={20} /> : <Lock size={18} />}
          </div>
          <div className="min-w-0">
            <h4 className="font-display text-sm font-bold truncate">{badge.title}</h4>
            <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono border ${RARITY_STYLES[badge.rarity]}`}>
              {badge.rarity}
            </span>
          </div>
        </div>

        {canPin && onTogglePin && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(badge.id);
            }}
            title={progress.isPinned ? 'Desafixar marca' : 'Fixar marca no perfil'}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              progress.isPinned
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-white'
            }`}
          >
            <Pin size={14} />
          </button>
        )}
      </div>

      <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
        {badge.description}
      </p>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--color-text-muted)]">
          <span>{progress.unlocked ? 'Conquistada na YOMI' : 'Progresso'}</span>
          <span>
            {progress.current}/{badge.target}
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              progress.unlocked ? 'bg-[var(--color-primary)]' : 'bg-[#7526C7]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
