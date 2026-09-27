import React, { useState, useEffect, lazy, Suspense } from 'react';
import { 
  Compass, 
  BookMarked, 
  User as UserIcon, 
  Shield, 
  Sun, 
  Moon, 
  Search, 
  Home, 
  Layers,
  Bell,
  HardDrive,
  WifiOff,
  MessageSquare
} from 'lucide-react';
import { SogaLogo } from './components/ui/SogaLogo';
import { SogaSplashScreen } from './components/ui/SogaSplashScreen';
import { sogaStorage } from './services/storage';

// Lazy-loaded Views for on-demand bundle splitting & fast initial load
const HomeView = lazy(() => import('./components/views/HomeView').then(m => ({ default: m.HomeView })));
const ExploreView = lazy(() => import('./components/views/ExploreView').then(m => ({ default: m.ExploreView })));
const LibraryView = lazy(() => import('./components/views/LibraryView').then(m => ({ default: m.LibraryView })));
const SeriesDetailView = lazy(() => import('./components/views/SeriesDetailView').then(m => ({ default: m.SeriesDetailView })));
const SuggestionsView = lazy(() => import('./components/views/SuggestionsView').then(m => ({ default: m.SuggestionsView })));
const ProfileView = lazy(() => import('./components/views/ProfileView').then(m => ({ default: m.ProfileView })));
const RecommendationsView = lazy(() => import('./components/views/RecommendationsView').then(m => ({ default: m.RecommendationsView })));
const ReaderEngine = lazy(() => import('./components/reader/ReaderEngine').then(m => ({ default: m.ReaderEngine })));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(m => ({ default: m.AdminLayout })));

// Global Overlays
import { NotificationDrawer } from './components/notifications/NotificationDrawer';
import { OfflineManagerModal } from './components/offline/OfflineManagerModal';

// Clean Editorial Loading Skeleton Fallback
const SogaViewFallback = () => (
  <div className="w-full min-h-[45vh] flex flex-col items-center justify-center py-16 space-y-3 animate-pulse">
    <div className="w-9 h-9 rounded-2xl bg-[#FF5500]/15 border border-[#FF5500]/30 flex items-center justify-center">
      <div className="w-3.5 h-3.5 rounded-full bg-[#FF5500]" />
    </div>
    <span className="text-xs text-neutral-400 font-mono tracking-wider">
      Carregando...
    </span>
  </div>
);

type AppView = 
  | 'HOME' 
  | 'EXPLORE' 
  | 'RECOMMENDATIONS'
  | 'LIBRARY' 
  | 'SERIES_DETAIL' 
  | 'SUGGESTIONS' 
  | 'PROFILE' 
  | 'ADMIN' 
  | 'READER';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('HOME');
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('soga-sombra-solar');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('chap-ss-001');
  const [selectedPageNumber, setSelectedPageNumber] = useState<number | undefined>(undefined);
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [theme, setTheme] = useState<'light' | 'dark' | 'amoled'>(() => {
    try {
      const saved = localStorage.getItem('soga_theme');
      return saved === 'dark' || saved === 'amoled' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Overlays state
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState<boolean>(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState<boolean>(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(0);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);
  const [downloadedChaptersCount, setDownloadedChaptersCount] = useState<number>(0);

  // Subscribe to storage changes for notifications and offline status
  useEffect(() => {
    const updateStats = () => {
      try {
        setUnreadNotificationsCount(sogaStorage.getUnreadNotificationCount());
        setIsOfflineMode(sogaStorage.isOfflineMode());
        setDownloadedChaptersCount(sogaStorage.getOfflineStorageStats().totalChapters);
      } catch {
        // Safe fallback
      }
    };
    updateStats();
    const unsub = sogaStorage.subscribe(updateStats);
    return () => {
      unsub();
    };
  }, []);

  // Apply theme to document root
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-light', 'theme-dark', 'theme-amoled', 'dark');

    if (theme === 'dark') {
      root.classList.add('dark', 'theme-dark');
    } else if (theme === 'amoled') {
      root.classList.add('dark', 'theme-amoled');
    } else {
      root.classList.add('theme-light');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((curr) => {
      const next = curr === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem('soga_theme', next);
      } catch {}
      return next;
    });
  };

  const handleOpenReader = (seriesId: string, chapterId: string, initialPage?: number) => {
    setSelectedSeriesId(seriesId);
    setSelectedChapterId(chapterId);
    setSelectedPageNumber(initialPage);
    setCurrentView('READER');
  };

  const handleSelectSeries = (seriesId: string) => {
    setSelectedSeriesId(seriesId);
    setCurrentView('SERIES_DETAIL');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 1. Fullscreen Reader Engine View
  if (currentView === 'READER') {
    const currentSeries = sogaStorage.getSeriesById(selectedSeriesId) || sogaStorage.getSeries()[0];
    const seriesChapters = sogaStorage.getChapters(selectedSeriesId);
    const currentChapter = seriesChapters.find((c) => c.id === selectedChapterId) || seriesChapters[0] || sogaStorage.getChapters()[0];

    if (!currentSeries || !currentChapter) {
      return (
        <div className="p-10 text-center">
          <p>Obra ou capítulo não encontrado.</p>
          <button onClick={() => setCurrentView('EXPLORE')} className="mt-4 px-4 py-2 border rounded">Voltar</button>
        </div>
      );
    }

    return (
      <Suspense fallback={<SogaViewFallback />}>
        <ReaderEngine
          series={currentSeries}
          chapter={currentChapter}
          allChapters={seriesChapters}
          initialPage={selectedPageNumber}
          onBack={() => {
            setSelectedPageNumber(undefined);
            setCurrentView('SERIES_DETAIL');
          }}
          onSelectChapter={(chapId) => {
            setSelectedChapterId(chapId);
            setSelectedPageNumber(undefined);
          }}
        />
      </Suspense>
    );
  }

  // 2. Fullscreen Administrative Panel
  if (currentView === 'ADMIN') {
    return (
      <Suspense fallback={<SogaViewFallback />}>
        <AdminLayout
          onExitAdmin={() => setCurrentView('HOME')}
          onPreviewChapter={handleOpenReader}
        />
      </Suspense>
    );
  }

  // 3. Main Reader Platform Layout
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0E14] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col font-sans selection:bg-[#FF5500] selection:text-white transition-colors duration-200">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-40 bg-[#F8FAFC]/90 dark:bg-[#0B0E14]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-white/10 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* SÖGA Brand Logo */}
          <div 
            onClick={() => setCurrentView('HOME')} 
            className="cursor-pointer select-none"
          >
            <SogaLogo size="lg" variant="full" />
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-sans font-medium text-neutral-600 dark:text-neutral-300">
            <button
              onClick={() => setCurrentView('HOME')}
              className={`transition-colors hover:text-neutral-950 dark:hover:text-white py-1 relative ${
                currentView === 'HOME' ? 'text-[#FF5500] dark:text-[#FF5500] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5500] after:rounded-full' : ''
              }`}
            >
              Início
            </button>

            <button
              onClick={() => setCurrentView('EXPLORE')}
              className={`transition-colors hover:text-neutral-950 dark:hover:text-white py-1 relative ${
                currentView === 'EXPLORE' ? 'text-[#FF5500] dark:text-[#FF5500] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5500] after:rounded-full' : ''
              }`}
            >
              Descobrir
            </button>

            <button
              onClick={() => setCurrentView('LIBRARY')}
              className={`transition-colors hover:text-neutral-950 dark:hover:text-white py-1 relative ${
                currentView === 'LIBRARY' ? 'text-[#FF5500] dark:text-[#FF5500] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5500] after:rounded-full' : ''
              }`}
            >
              Biblioteca
            </button>

            <button
              onClick={() => setCurrentView('SUGGESTIONS')}
              className={`transition-colors hover:text-neutral-950 dark:hover:text-white py-1 relative ${
                currentView === 'SUGGESTIONS' ? 'text-[#FF5500] dark:text-[#FF5500] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5500] after:rounded-full' : ''
              }`}
            >
              Sugestões
            </button>

            <button
              onClick={() => setCurrentView('PROFILE')}
              className={`transition-colors hover:text-neutral-950 dark:hover:text-white py-1 relative ${
                currentView === 'PROFILE' ? 'text-[#FF5500] dark:text-[#FF5500] font-bold after:absolute after:-bottom-1.5 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5500] after:rounded-full' : ''
              }`}
            >
              Perfil
            </button>
          </nav>

          {/* Right Toolbar: Search, Offline, Notifications, Sun/Moon Theme Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentView('EXPLORE')}
              className="p-2 rounded-lg hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 text-neutral-600 dark:text-neutral-400 transition-colors"
              title="Pesquisar catálogo"
            >
              <Search size={16} />
            </button>

            {/* Offline & Storage Modal Trigger */}
            <button
              onClick={() => setOfflineModalOpen(true)}
              className={`p-2 rounded-lg transition-colors relative ${
                isOfflineMode
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                  : 'hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 text-neutral-600 dark:text-neutral-400'
              }`}
              title={isOfflineMode ? 'Modo Offline Ativo (Toque para gerenciar)' : 'Gerenciador de Leitura Offline'}
            >
              {isOfflineMode ? <WifiOff size={16} /> : <HardDrive size={16} />}
              {downloadedChaptersCount > 0 && !isOfflineMode && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
              )}
            </button>

            {/* Push Notifications Drawer Trigger */}
            <button
              onClick={() => setNotificationDrawerOpen(true)}
              className="p-2 rounded-lg hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 text-neutral-600 dark:text-neutral-400 transition-colors relative"
              title="Notificações e Atualizações"
            >
              <Bell size={16} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-[10px] font-bold text-white flex items-center justify-center leading-none shadow-xs">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Theme Toggle (Sun / Moon) */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[#E4E4E7] dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 bg-white dark:bg-[#18181F] text-neutral-700 dark:text-neutral-200 transition-colors shadow-2xs cursor-pointer flex items-center justify-center"
              title={theme === 'light' ? 'Mudar para Dark Mode' : 'Mudar para Light Mode (Padrão)'}
              aria-label="Alternar tema de cores"
            >
              {theme === 'light' ? (
                <Moon size={16} className="text-neutral-600 hover:text-neutral-900" />
              ) : (
                <Sun size={16} className="text-[#FF5500] hover:text-amber-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-24 md:pb-12 w-full">
        <Suspense fallback={<SogaViewFallback />}>
          {currentView === 'HOME' && (
            <HomeView
              onSelectSeries={handleSelectSeries}
              onOpenReader={handleOpenReader}
              onNavigateExplore={() => setCurrentView('EXPLORE')}
              onNavigateRecommendations={() => setCurrentView('RECOMMENDATIONS')}
              onNavigateAdmin={() => setCurrentView('ADMIN')}
            />
          )}

          {currentView === 'EXPLORE' && (
            <ExploreView onSelectSeries={handleSelectSeries} />
          )}

          {currentView === 'RECOMMENDATIONS' && (
            <RecommendationsView
              onSelectSeries={handleSelectSeries}
              onReadChapter={handleOpenReader}
            />
          )}

          {currentView === 'LIBRARY' && (
            <LibraryView
              onSelectSeries={handleSelectSeries}
              onNavigateExplore={() => setCurrentView('EXPLORE')}
            />
          )}

          {currentView === 'SERIES_DETAIL' && (
            <SeriesDetailView
              seriesId={selectedSeriesId}
              onBack={() => setCurrentView('EXPLORE')}
              onOpenReader={handleOpenReader}
            />
          )}

          {currentView === 'SUGGESTIONS' && <SuggestionsView />}

          {currentView === 'PROFILE' && (
            <ProfileView 
              onOpenReader={handleOpenReader} 
              onNavigateRecommendations={() => setCurrentView('RECOMMENDATIONS')}
              onSelectSeries={handleSelectSeries}
              onNavigateAdmin={() => setCurrentView('ADMIN')}
            />
          )}
        </Suspense>
      </main>

      {/* Editorial Clean Footer - No software version or public admin button */}
      <footer className="border-t border-[#E4E4E7] dark:border-neutral-800 mt-auto py-8 px-4 sm:px-8 text-xs text-neutral-500 font-sans pb-24 md:pb-8 bg-white dark:bg-[#121217]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SogaLogo size="sm" variant="full" />
            <span className="text-neutral-300 dark:text-neutral-700">|</span>
            <span className="text-neutral-600 dark:text-neutral-400 font-medium">Ambiente Editorial de Leitura Digital</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-neutral-400">
            <span>SÖGA Histórias, Leituras e Mundos © 2026</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (Elevated SÖGA Brand Design) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F9FA]/95 dark:bg-[#121217]/95 backdrop-blur-lg border-t border-[#E4E4E7] dark:border-neutral-800 px-3 py-1.5 flex items-center justify-around shadow-lg">
        {[
          { id: 'HOME', label: 'Início', icon: Home },
          { id: 'EXPLORE', label: 'Descobrir', icon: Compass },
          { id: 'LIBRARY', label: 'Biblioteca', icon: BookMarked },
          { id: 'SUGGESTIONS', label: 'Sugestões', icon: MessageSquare },
          { id: 'PROFILE', label: 'Perfil', icon: UserIcon },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id as AppView)}
              className={`flex flex-col items-center justify-center min-h-[44px] py-1 px-2 text-[11px] font-sans font-medium transition-all relative ${
                isActive
                  ? 'text-[#FF5500] font-bold scale-105'
                  : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
              }`}
            >
              <Icon size={19} className={isActive ? 'text-[#FF5500]' : ''} />
              <span className="mt-0.5">{item.label}</span>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF5500] mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* SÖGA Animated Brand Entrance on Page Load */}
      {showSplash && (
        <SogaSplashScreen onFinish={() => setShowSplash(false)} />
      )}

      {/* Global Modals & Overlays */}
      <NotificationDrawer
        isOpen={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
        onNavigateToSeries={(seriesId, chapterId) => {
          if (chapterId) {
            handleOpenReader(seriesId, chapterId);
          } else {
            handleSelectSeries(seriesId);
          }
        }}
      />

      <OfflineManagerModal
        isOpen={offlineModalOpen}
        onClose={() => setOfflineModalOpen(false)}
        onReadChapter={handleOpenReader}
      />
    </div>
  );
}
