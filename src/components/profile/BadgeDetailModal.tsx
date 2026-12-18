import React from 'react';
import { X, Award, Lock } from 'lucide-react';
import { Badge, UserBadgeProgress } from '../../data/badges';

interface BadgeDetailModalProps {
  badge: Badge | null;
  progress: UserBadgeProgress | null;
  onClose: () => void;
}

export const BadgeDetailModal: React.FC<BadgeDetailModalProps> = ({
  badge,
  progress,
  onClose,
}) => {
  if (!badge || !progress) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[var(--color-primary)]/15 text-[var(--color-primary)] flex items-center justify-center">
              {progress.unlocked ? <Award size={24} /> : <Lock size={22} />}
            </div>
            <div>
              <h3 className="font-display text-lg font-bold">{badge.title}</h3>
              <span className="text-xs font-mono text-[var(--color-primary)]">
                {badge.category} · {badge.rarity}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
          {badge.description}
        </p>

        <div className="p-3 rounded-xl bg-[var(--color-background)] border border-[var(--color-border)] text-xs flex items-center justify-between">
          <span>{progress.unlocked ? 'Conquistada na YOMI' : 'Em andamento na YOMI'}</span>
          <span className="font-mono font-bold text-[var(--color-primary)]">
            {progress.current}/{badge.target}
          </span>
        </div>
      </div>
    </div>
  );
};
