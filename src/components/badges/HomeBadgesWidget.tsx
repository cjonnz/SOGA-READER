import React from 'react';
import { 
  Award, 
  ArrowRight, 
  Trophy, 
  ChevronRight, 
  CheckCircle2, 
  Sparkles,
  BookOpen,
  Clock,
  Compass,
  Star,
  Bookmark,
  Shield,
  Moon,
  MessageSquare,
  Users,
  Globe2,
  Calendar,
  Crown
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useBadges } from '../../hooks/useBadges';

interface HomeBadgesWidgetProps {
  onOpenAuthModal?: () => void;
  onNavigateProfile?: () => void;
}

// Map badge icons to lucide icons
const BADGE_ICONS: Record<string, React.ElementType> = {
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
  Globe2,
  Calendar,
  Shield,
};

export const HomeBadgesWidget: React.FC<HomeBadgesWidgetProps> = ({
  onOpenAuthModal,
  onNavigateProfile,
}) => {
  const { isVisitor, user } = useAuth();
  const { recentBadges, closestBadge, loading, stats } = useBadges();

  // 1. Differentiated Visitor State: Engaging Call-to-Action to Sign Up
  if (isVisitor || !user) {
    return (
      <section className="w-full my-6 p-6 sm:p-7 rounded-2xl bg-white dark:bg-[#121620] border border-[#E2E8F0] dark:border-white/10 shadow-sm relative overflow-hidden transition-colors">
        {/* Subtle accent gradient background */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 dark:bg-amber-500/15 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-xs">
              <Trophy size={28} />
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-xs uppercase font-bold tracking-wider">
                <Sparkles size={13} className="text-amber-600 dark:text-amber-400" />
                Sistema de Conquistas & Marcas
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                Desbloqueie Marcas Conforme Você Lê!
              </h3>
              <p className="font-sans text-sm sm:text-base text-neutral-600 dark:text-neutral-300 max-w-2xl leading-relaxed">
                Crie sua conta gratuita para salvar seu histórico, progresso de leitura e acumular insígnias editoriais como <strong className="text-amber-700 dark:text-amber-400 font-semibold">Centenário</strong>, <strong className="text-amber-700 dark:text-amber-400 font-semibold">Coruja da Madrugada</strong> e <strong className="text-amber-700 dark:text-amber-400 font-semibold">Aço Inquebrável</strong>.
              </p>
            </div>
          </div>

          <button
            onClick={onOpenAuthModal}
            className="w-full md:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF5500] to-amber-500 hover:from-[#e04b00] hover:to-amber-600 text-white font-semibold text-sm tracking-wide shadow-md flex items-center justify-center gap-2.5 cursor-pointer transition-all hover:scale-[1.02] shrink-0"
          >
            <span>Criar Conta Gratuita</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </section>
    );
  }

  // 2. Authenticated State: 3 Recent Badges + Closest Achievement Progress Bar
  const closestPercentage = closestBadge ? closestBadge.percentage : 0;

  return (
    <section className="w-full my-6 space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Award size={18} />
          </div>
          <div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-neutral-900 dark:text-white leading-tight">
              Suas Marcas de Leitura
            </h3>
            <span className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-sans">
              {stats.chaptersReadCount} {stats.chaptersReadCount === 1 ? 'capítulo lido' : 'capítulos lidos'} • {stats.consecutiveReadingDays} {stats.consecutiveReadingDays === 1 ? 'dia de sequência' : 'dias de sequência'}
            </span>
          </div>
        </div>

        {onNavigateProfile && (
          <button
            onClick={onNavigateProfile}
            className="text-xs sm:text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-[#FF5500] dark:hover:text-[#FF5500] flex items-center gap-1 transition-colors font-sans cursor-pointer py-1 px-2.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-white/5"
          >
            <span>Ver Todas as Marcas</span>
            <ChevronRight size={16} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 3 Recent Unlocked Badges */}
        <div className="lg:col-span-2">
          {recentBadges.length === 0 ? (
            <div className="h-full p-6 rounded-2xl bg-white dark:bg-[#121620] border border-[#E2E8F0] dark:border-white/10 text-center flex flex-col items-center justify-center space-y-2 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-white/5 flex items-center justify-center text-neutral-500 dark:text-neutral-400 mb-1">
                <BookOpen size={24} />
              </div>
              <h4 className="font-serif text-base font-bold text-neutral-900 dark:text-white">
                Pronto para sua primeira conquista?
              </h4>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-sans max-w-md">
                Leia seu primeiro capítulo em qualquer obra do acervo para desbloquear a marca <strong className="text-amber-600 dark:text-amber-400">Primeira Página</strong>!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 h-full">
              {recentBadges.map(({ badge, progress }) => {
                const IconComponent = BADGE_ICONS[badge.icon] || Award;
                const rarityColor = 
                  badge.rarity === 'LENDÁRIO' ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30' :
                  badge.rarity === 'ÉPICO' ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' :
                  badge.rarity === 'RARO' ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' :
                  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';

                return (
                  <div
                    key={badge.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#121620] border border-[#E2E8F0] dark:border-white/10 shadow-xs hover:border-amber-500/50 dark:hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-3 relative overflow-hidden group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <IconComponent size={20} />
                      </div>
                      <span className={`text-xs uppercase font-mono px-2 py-0.5 rounded-full font-bold border ${rarityColor}`}>
                        {badge.rarity}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-serif text-sm sm:text-base font-bold text-neutral-900 dark:text-white truncate">
                        {badge.title}
                      </h4>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                        {badge.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#E2E8F0]/80 dark:border-white/5 flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold font-sans">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 size={14} />
                        Conquistada
                      </span>
                      {progress.isPinned && (
                        <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                          Fixada
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Closest Achievement Progress Card */}
        {closestBadge && (
          <div className="p-5 rounded-2xl bg-white dark:bg-[#121620] border border-[#E2E8F0] dark:border-white/10 shadow-xs flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Próxima Conquista
                </span>
                <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white">
                  {closestPercentage}%
                </span>
              </div>

              <div className="space-y-1">
                <h4 className="font-serif text-base font-bold text-neutral-900 dark:text-white">
                  {closestBadge.badge.title}
                </h4>
                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {closestBadge.badge.description}
                </p>
              </div>
            </div>

            {/* Tailwind Progress Bar with High Contrast Numbers */}
            <div className="space-y-2 pt-2 border-t border-[#E2E8F0]/80 dark:border-white/5">
              <div className="flex items-center justify-between text-xs font-sans font-semibold text-neutral-700 dark:text-neutral-300">
                <span>Progresso Atual</span>
                <span className="font-mono">
                  {closestBadge.progress.currentProgress} / {closestBadge.badge.maxProgress}
                </span>
              </div>

              <div className="w-full h-3 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden p-0.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-[#FF5500] rounded-full transition-all duration-700 shadow-xs"
                  style={{ width: `${Math.max(4, closestPercentage)}%` }}
                />
              </div>

              <p className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 font-sans text-right">
                Faltam {Math.max(0, closestBadge.badge.maxProgress - closestBadge.progress.currentProgress)} para desbloquear
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
