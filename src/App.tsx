import React, { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  BookMarked,
  User,
  Shield,
  Search,
  Bell,
  Home,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { sogaStorage } from './services/storage';
import { yomiFirestore } from './services/yomiFirestore';
import { HomeView } from './components/views/HomeView';
import { ExploreView } from './components/views/ExploreView';
import { SeriesDetailView } from './components/views/SeriesDetailView';
import { LibraryView } from './components/views/LibraryView';
import { RecommendationsView } from './components/views/RecommendationsView';
import { SuggestionsView } from './components/views/SuggestionsView';
import { ProfileView } from './components/views/ProfileView';
import { AdminView } from './components/views/AdminView';
import { ReaderEngine } from './components/reader/ReaderEngine';
import { AuthModal } from './components/auth/AuthModal';
import { NotificationDrawer } from './components/notifications/NotificationDrawer';
import { Toaster } from './components/ui/toaster';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { NotificationItem, Series } from './types';

type RouteState =
  | { view: 'HOME' }
  | { view: 'EXPLORE' }
  | { view: 'LIBRARY' }
  | { view: 'RECOMMENDATIONS' }
  | { view: 'SUGGESTIONS' }
  | { view: 'PROFILE' }
  | { view: 'ADMIN' }
  | { view: 'SERIES'; seriesId: string }
  | { view: 'READER'; seriesId: string; chapterId: string; initialPage?: number };

function parseHashRoute(): RouteState {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/admin') return { view: 'ADMIN' };
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash === 'explore') return { view: 'EXPLORE' };
  if (hash === 'library') return { view: 'LIBRARY' };
  if (hash === 'recommendations') return { view: 'RECOMMENDATIONS' };
  if (hash === 'suggestions') return { view: 'SUGGESTIONS' };
  if (hash === 'profile') return { view: 'PROFILE' };
  if (hash === 'admin') return { view: 'ADMIN' };
  if (hash.startsWith('series/')) {
    return { view: 'SERIES', seriesId: decodeURIComponent(hash.slice('series/'.length)) };
  }
  return { view: 'HOME' };
}

const YomiShell: React.FC = () => {
  const { profile, isVisitor, isStaff, isOwnerEmailMatch, needsRegistration } = useAuth();
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    sogaStorage.getNotifications(),
  );
  const [adSenseReady, setAdSenseReady] = useState(false);

  // Command Palette (Cmd+K / Ctrl+K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [catalog, setCatalog] = useState<Series[]>(() => sogaStorage.getSeries());

  useEffect(() => {
    if (needsRegistration) {
      setAuthNotice('Conclua seu cadastro YOMI escolhendo seu @apelido público único.');
      setAuthModalOpen(true);
    }
  }, [needsRegistration]);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const sync = () => {
      setNotifications(sogaStorage.getNotifications());
      setCatalog(sogaStorage.getSeries());
    };
    const unsub = sogaStorage.subscribe(sync);
    void yomiFirestore.getAppSettings().then((s) => setAdSenseReady(Boolean(s.adSenseReady)));
    return () => unsub();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    setRoute(next);
    if (next.view === 'HOME') window.location.hash = '#/';
    else if (next.view === 'EXPLORE') window.location.hash = '#/explore';
    else if (next.view === 'LIBRARY') window.location.hash = '#/library';
    else if (next.view === 'RECOMMENDATIONS') window.location.hash = '#/recommendations';
    else if (next.view === 'SUGGESTIONS') window.location.hash = '#/suggestions';
    else if (next.view === 'PROFILE') window.location.hash = '#/profile';
    else if (next.view === 'ADMIN') window.location.hash = '#/admin';
    else if (next.view === 'SERIES') window.location.hash = `#/series/${encodeURIComponent(next.seriesId)}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAuth = useCallback((notice?: string) => {
    setAuthNotice(notice || null);
    setAuthModalOpen(true);
  }, []);

  const handleOpenReader = useCallback(
    (seriesId: string, chapterId: string, initialPage = 1) => {
      if (isVisitor) {
        openAuth('Entre com sua conta Google verificada para abrir capítulos no leitor.');
        return;
      }
      setRoute({ view: 'READER', seriesId, chapterId, initialPage });
    },
    [isVisitor, openAuth],
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  const cmdMatches = catalog.filter((s) =>
    s.title.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
  );

  if (route.view === 'READER') {
    return (
      <>
        <ReaderEngine
          seriesId={route.seriesId}
          chapterId={route.chapterId}
          initialPage={route.initialPage}
          onExit={() => navigate({ view: 'SERIES', seriesId: route.seriesId })}
          onChangeChapter={(nextChapId) =>
            setRoute({
              view: 'READER',
              seriesId: route.seriesId,
              chapterId: nextChapId,
              initialPage: 1,
            })
          }
          onRequireAuth={() => openAuth('Entre com sua conta Google para usar este recurso.')}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          notice={authNotice}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-background)] text-[var(--color-text)]">
      {/* Top Navbar (72px, official YOMI identity) */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[#100B18]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => navigate({ view: 'HOME' })}
            aria-label="YOMI — Ir para a página inicial"
            className="flex items-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] rounded-lg"
          >
            <img
              src="/assets/brand/logo/yomi-logo-horizontal.svg"
              alt="YOMI"
              className="hidden md:block h-9 w-auto select-none"
            />
            <img
              src="/assets/brand/symbol/yomi-symbol.svg"
              alt="YOMI"
              className="md:hidden w-10 h-10 rounded-lg select-none"
            />
          </button>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {[
              { id: 'HOME', label: 'Início', route: { view: 'HOME' as const } },
              { id: 'EXPLORE', label: 'Explorar', route: { view: 'EXPLORE' as const } },
              { id: 'GENRES', label: 'Gêneros', route: { view: 'EXPLORE' as const } },
              { id: 'LIBRARY', label: 'Minha biblioteca', route: { view: 'LIBRARY' as const } },
            ].map((item) => {
              const isActive =
                item.id === 'GENRES' ? false : route.view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#F5F0F2] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#F12D70]'
                      : 'text-[var(--color-text-muted)] hover:text-[#F5F0F2]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            {(isStaff || isOwnerEmailMatch) && (
              <button
                type="button"
                onClick={() => navigate({ view: 'ADMIN' })}
                className={`relative py-2 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  route.view === 'ADMIN'
                    ? 'text-[#F5F0F2] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#F12D70]'
                    : 'text-[#C6B8CA] hover:text-[#F5F0F2]'
                }`}
              >
                <Shield size={14} />
                <span>Painel</span>
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs text-[var(--color-text-muted)] hover:text-white inline-flex items-center gap-2 cursor-pointer"
              title="Atalho rápido (Ctrl+K)"
            >
              <Search size={14} />
              <span className="hidden sm:inline">Buscar</span>
              <kbd className="hidden lg:inline text-[10px] font-mono opacity-75">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative p-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-white cursor-pointer"
              aria-label="Notificações"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--color-primary)] text-[10px] font-mono font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {isVisitor || !profile ? (
              <button
                type="button"
                onClick={() => openAuth()}
                className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold cursor-pointer"
              >
                Entrar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ view: 'PROFILE' })}
                className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"
              >
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.username}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <User size={15} className="text-[var(--color-primary)]" />
                )}
                <span className="hidden sm:inline font-mono">@{profile.username}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Active Route View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 pt-6">
        {route.view === 'HOME' && (
          <HomeView
            onSelectSeries={(seriesId) => navigate({ view: 'SERIES', seriesId })}
            onOpenReader={handleOpenReader}
            onNavigateExplore={() => navigate({ view: 'EXPLORE' })}
            onNavigateLibrary={() => navigate({ view: 'LIBRARY' })}
            onNavigateRecommendations={() => navigate({ view: 'RECOMMENDATIONS' })}
            onNavigateProfile={() => navigate({ view: 'PROFILE' })}
            onOpenAuthModal={openAuth}
            adSenseReady={adSenseReady}
          />
        )}
        {route.view === 'EXPLORE' && (
          <ExploreView
            onSelectSeries={(seriesId) => navigate({ view: 'SERIES', seriesId })}
            adSenseReady={adSenseReady}
          />
        )}
        {route.view === 'SERIES' && (
          <SeriesDetailView
            seriesId={route.seriesId}
            onBack={() => navigate({ view: 'EXPLORE' })}
            onOpenReader={handleOpenReader}
            onOpenAuthModal={openAuth}
          />
        )}
        {route.view === 'LIBRARY' && (
          <LibraryView
            onSelectSeries={(seriesId) => navigate({ view: 'SERIES', seriesId })}
            onOpenAuthModal={openAuth}
          />
        )}
        {route.view === 'RECOMMENDATIONS' && (
          <RecommendationsView
            onSelectSeries={(seriesId) => navigate({ view: 'SERIES', seriesId })}
            onOpenReader={handleOpenReader}
          />
        )}
        {route.view === 'SUGGESTIONS' && (
          <SuggestionsView onRequireAuth={() => openAuth('Entre com sua conta Google para enviar ou votar.')} />
        )}
        {route.view === 'PROFILE' && (
          <ProfileView
            onOpenReader={handleOpenReader}
            onOpenAuthModal={openAuth}
            onSelectSeries={(seriesId) => navigate({ view: 'SERIES', seriesId })}
            onNavigateRecommendations={() => navigate({ view: 'RECOMMENDATIONS' })}
          />
        )}
        {route.view === 'ADMIN' && <AdminView />}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden sticky bottom-0 z-30 border-t border-[var(--color-border)] bg-[#100B18]/95 backdrop-blur-md px-2 py-2 flex items-center justify-around text-[11px]">
        <button
          type="button"
          onClick={() => navigate({ view: 'HOME' })}
          className={`flex flex-col items-center gap-0.5 p-1.5 cursor-pointer ${route.view === 'HOME' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`}
        >
          <Home size={18} />
          <span>Início</span>
        </button>
        <button
          type="button"
          onClick={() => navigate({ view: 'EXPLORE' })}
          className={`flex flex-col items-center gap-0.5 p-1.5 cursor-pointer ${route.view === 'EXPLORE' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`}
        >
          <Compass size={18} />
          <span>Explorar</span>
        </button>
        <button
          type="button"
          onClick={() => navigate({ view: 'LIBRARY' })}
          className={`flex flex-col items-center gap-0.5 p-1.5 cursor-pointer ${route.view === 'LIBRARY' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`}
        >
          <BookMarked size={18} />
          <span>Biblioteca</span>
        </button>
        <button
          type="button"
          onClick={() => navigate({ view: 'PROFILE' })}
          className={`flex flex-col items-center gap-0.5 p-1.5 cursor-pointer ${route.view === 'PROFILE' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`}
        >
          <User size={18} />
          <span>Perfil</span>
        </button>
        {(isStaff || isOwnerEmailMatch) && (
          <button
            type="button"
            onClick={() => navigate({ view: 'ADMIN' })}
            className={`flex flex-col items-center gap-0.5 p-1.5 cursor-pointer ${route.view === 'ADMIN' ? 'text-[var(--color-primary)]' : 'text-amber-300'}`}
          >
            <Shield size={18} />
            <span>Painel</span>
          </button>
        )}
      </nav>

      {/* Official Institutional Footer */}
      <footer className="border-t border-[var(--color-border)] bg-[#100B18] py-8 px-4 sm:px-6 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/brand/symbol/yomi-symbol.svg"
              alt="YOMI"
              className="w-10 h-10 rounded-lg shrink-0"
            />
            <div className="space-y-1">
              <img
                src="/assets/brand/logo/yomi-wordmark.svg"
                alt="YOMI"
                className="h-5 w-auto"
              />
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#C6B8CA] pl-[3px]">
                LEIA <span className="text-[#F12D70]">·</span> DESCUBRA{' '}
                <span className="text-[#F12D70]">·</span> EXPLORE
              </p>
            </div>
          </div>

          <nav
            aria-label="Links do rodapé"
            className="flex flex-wrap items-center justify-center gap-5 text-xs text-[var(--color-text-muted)]"
          >
            <button
              type="button"
              onClick={() => navigate({ view: 'HOME' })}
              className="hover:text-[#F5F0F2] transition-colors cursor-pointer"
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'EXPLORE' })}
              className="hover:text-[#F5F0F2] transition-colors cursor-pointer"
            >
              Explorar
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'LIBRARY' })}
              className="hover:text-[#F5F0F2] transition-colors cursor-pointer"
            >
              Minha biblioteca
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'RECOMMENDATIONS' })}
              className="hover:text-[#F5F0F2] transition-colors cursor-pointer"
            >
              Afinidade
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'SUGGESTIONS' })}
              className="hover:text-[#F5F0F2] transition-colors cursor-pointer"
            >
              Sugestões
            </button>
          </nav>
        </div>
      </footer>

      {/* Command Palette */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden shadow-2xl">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--color-border)]">
              <Search size={16} className="text-[var(--color-primary)]" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Buscar obra ou comando..."
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-[var(--color-text-muted)] hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1 text-xs">
              {(isStaff || isOwnerEmailMatch) && (
                <button
                  type="button"
                  onClick={() => {
                    navigate({ view: 'ADMIN' });
                    setCmdOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/5 flex items-center justify-between text-amber-300 cursor-pointer"
                >
                  <span>Abrir Painel Editorial (#admin)</span>
                  <span className="font-mono text-[10px]">{isStaff ? 'STAFF' : 'ADMIN'}</span>
                </button>
              )}
              {cmdMatches.slice(0, 8).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    navigate({ view: 'SERIES', seriesId: s.id });
                    setCmdOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/5 flex items-center justify-between cursor-pointer"
                >
                  <span className="font-semibold truncate">{s.title}</span>
                  <span className="text-[var(--color-text-muted)] text-[11px]">{s.author}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <NotificationDrawer
        isOpen={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        onMarkRead={(id) => sogaStorage.markNotificationRead(id)}
        onMarkAllRead={() => sogaStorage.markAllNotificationsRead()}
        onOpenSeries={(seriesId) => navigate({ view: 'SERIES', seriesId })}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        notice={authNotice}
      />
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <YomiShell />
        <Toaster />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
