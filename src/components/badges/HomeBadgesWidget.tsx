import React from 'react';
import { Award, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useBadges } from '../../hooks/useBadges';

interface HomeBadgesWidgetProps {
  onOpenProfile?: () => void;
  onOpenAuthModal?: () => void;
}

export const HomeBadgesWidget: React.FC<HomeBadgesWidgetProps> = ({
  onOpenProfile,
  onOpenAuthModal,
}) => {
  const { user, isVisitor } = useAuth();
  const { badges } = useBadges(isVisitor ? undefined : user?.uid);
  const unlocked = badges.filter((b) => b.progress.unlocked).length;

  return (
    <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7526C7] to-[#F12D70] text-white flex items-center justify-center shrink-0">
          <Award size={22} />
        </div>
        <div>
          <h3 className="text-base font-semibold">Marcas & Conquistas YOMI</h3>
          <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
            {isVisitor
              ? `Entre com sua conta Google para acompanhar ${badges.length || 25} conquistas de leitura e gêneros.`
              : `${unlocked} de ${badges.length} conquistas desbloqueadas na sua jornada.`}
          </p>
        </div>
      </div>

      {isVisitor ? (
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <span>Entrar com Google</span>
          <ArrowRight size={14} />
        </button>
      ) : (
        <button
          type="button"
          onClick={onOpenProfile}
          className="px-4 py-2 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <span>Ver Perfil</span>
          <ArrowRight size={14} />
        </button>
      )}
    </section>
  );
};
