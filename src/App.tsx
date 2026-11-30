import React, { useCallback, useState } from 'react';
import {
  Activity,
  Bell,
  Compass,
  Gift,
  Home,
  MessageSquare,
  Plus,
  Radio,
  Settings,
  User,
  Wallet,
} from 'lucide-react';
import { AppRoute } from './types/tiknp';
import { TikNpProvider, useTikNp } from './context/TikNpContext';
import { BackendHealthBadge, TikNpPlayLogo, TikNpWordmark } from './components/CommonComponents';
import {
  CreateMenuBottomSheet,
  GiftCelebrationOverlay,
  MoreMenuBottomSheet,
} from './components/ModalsAndSheets';
import { AuthScreen, SplashGateScreen } from './screens/AuthScreen';
import { FeedScreen } from './screens/FeedScreen';
import {
  DiscoverScreen,
  HashtagDetailScreen,
  SoundDetailScreen,
  VideoDetailScreen,
} from './screens/DiscoverScreen';
import { CreateScreen } from './screens/CreateScreen';
import { GoLivePreviewScreen, LiveDiscoveryScreen, LiveFeedScreen, LiveRoomScreen } from './screens/LiveScreens';
import { ChatThreadScreen, InboxScreen, NotificationsScreen } from './screens/InboxScreens';
import {
  CoinRechargeScreen,
  EarningsScreen,
  GiftCatalogScreen,
  WalletScreen,
} from './screens/WalletScreens';
import {
  CreatorStudioScreen,
  ProfileScreen,
  SettingsScreen,
  UserProfileScreen,
} from './screens/ProfileAndSettingsScreens';
import { BackendCenterScreen } from './screens/BackendCenterScreen';

const TOP_LEVEL_ROUTES = new Set<AppRoute['name']>([
  'Home',
  'Discover',
  'Create',
  'Inbox',
  'Profile',
]);

const AppShell: React.FC = () => {
  const {
    toast,
    clearToast,
    preferences,
    unreadTotalCount,
    unreadNotificationsCount,
    latestGiftCelebration,
    clearGiftCelebration,
  } = useTikNp();

  const [history, setHistory] = useState<AppRoute[]>([{ name: 'Splash' }]);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);

  const currentRoute = history[history.length - 1];

  const navigate = useCallback((route: AppRoute) => {
    setHistory((prev) => {
      const top = prev[prev.length - 1];
      if (JSON.stringify(top) === JSON.stringify(route)) return prev;
      if (route.name === 'Splash' || route.name === 'Auth') return [route];
      if (TOP_LEVEL_ROUTES.has(route.name) && top?.name === 'Splash') return [route];
      return [...prev.slice(-24), route];
    });
  }, []);

  const replaceTop = useCallback((route: AppRoute) => {
    setHistory((prev) => [...prev.slice(0, -1), route]);
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ name: 'Home' }]));
  }, []);

  const isAuthOrSplash = currentRoute.name === 'Splash' || currentRoute.name === 'Auth';
  const showMobileBottomNav = !isAuthOrSplash && TOP_LEVEL_ROUTES.has(currentRoute.name);
  const showDesktopRail = !isAuthOrSplash;

  const renderScreen = () => {
    switch (currentRoute.name) {
      case 'Splash':
        return <SplashGateScreen onDone={replaceTop} />;
      case 'Auth':
        return (
          <AuthScreen
            onAuthenticated={() => navigate({ name: 'Home' })}
            onOpenBackendCenter={() => navigate({ name: 'BackendCenter' })}
          />
        );
      case 'Home':
        return (
          <FeedScreen
            onNavigate={navigate}
            onOpenMoreMenu={() => setShowMoreMenu(true)}
          />
        );
      case 'Discover':
        return <DiscoverScreen onNavigate={navigate} />;
      case 'Create':
        return (
          <CreateScreen
            initialSoundId={currentRoute.initialSoundId}
            onNavigate={navigate}
          />
        );
      case 'Inbox':
        return <InboxScreen onNavigate={navigate} />;
      case 'Profile':
        return <ProfileScreen onNavigate={navigate} />;
      case 'LiveDiscovery':
        return <LiveDiscoveryScreen onNavigate={navigate} />;
      case 'LiveFeed':
        return (
          <LiveFeedScreen
            initialSessionId={currentRoute.initialSessionId}
            onNavigate={navigate}
          />
        );
      case 'LiveRoom':
        return (
          <LiveRoomScreen
            sessionId={currentRoute.sessionId}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'GoLivePreview':
        return <GoLivePreviewScreen onBack={goBack} onNavigate={navigate} />;
      case 'Notifications':
        return <NotificationsScreen onBack={goBack} onNavigate={navigate} />;
      case 'ChatThread':
        return (
          <ChatThreadScreen
            conversationId={currentRoute.conversationId}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'Wallet':
        return <WalletScreen onBack={goBack} onNavigate={navigate} />;
      case 'CoinRecharge':
        return <CoinRechargeScreen onBack={goBack} />;
      case 'GiftCatalog':
        return <GiftCatalogScreen onBack={goBack} />;
      case 'Earnings':
        return <EarningsScreen onBack={goBack} />;
      case 'Studio':
        return <CreatorStudioScreen onBack={goBack} onNavigate={navigate} />;
      case 'Settings':
        return <SettingsScreen onBack={goBack} onNavigate={navigate} />;
      case 'UserProfile':
        return (
          <UserProfileScreen
            creatorId={currentRoute.creatorId}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'HashtagDetail':
        return (
          <HashtagDetailScreen
            tag={currentRoute.tag}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'SoundDetail':
        return (
          <SoundDetailScreen
            soundId={currentRoute.soundId}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'VideoDetail':
        return (
          <VideoDetailScreen
            postId={currentRoute.postId}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'BackendCenter':
        return <BackendCenterScreen onBack={goBack} />;
    }
  };

  const primaryNav: { name: AppRoute['name']; label: string; icon: React.ReactNode; badge?: number }[] = [
    { name: 'Home', label: 'Home', icon: <Home size={18} /> },
    { name: 'Discover', label: 'Discover', icon: <Compass size={18} /> },
    { name: 'Create', label: 'Create', icon: <Plus size={18} /> },
    { name: 'Inbox', label: 'Inbox', icon: <MessageSquare size={18} />, badge: unreadTotalCount },
    { name: 'Profile', label: 'Profile', icon: <User size={18} /> },
  ];

  const secondaryNav: { route: AppRoute; label: string; icon: React.ReactNode; badge?: number }[] = [
    { route: { name: 'LiveDiscovery' }, label: 'LIVE Hub', icon: <Radio size={17} className="text-[#F23868]" /> },
    { route: { name: 'Notifications' }, label: 'Alerts', icon: <Bell size={17} />, badge: unreadNotificationsCount },
    { route: { name: 'Wallet' }, label: 'Wallet', icon: <Wallet size={17} className="text-[#FFD166]" /> },
    { route: { name: 'GiftCatalog' }, label: 'Gifts', icon: <Gift size={17} className="text-[#9B5DE5]" /> },
    { route: { name: 'Settings' }, label: 'Settings', icon: <Settings size={17} /> },
    { route: { name: 'BackendCenter' }, label: 'Backend', icon: <Activity size={17} className="text-[#25F4EE]" /> },
  ];

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Left Navigation Rail */}
      {showDesktopRail && (
        <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 justify-between">
          <div className="space-y-5 overflow-y-auto no-scrollbar">
            <button
              type="button"
              onClick={() => navigate({ name: 'Home' })}
              className="flex items-center gap-2.5 px-2 py-1 text-left cursor-pointer"
            >
              <TikNpPlayLogo size={34} />
              <div>
                <TikNpWordmark size="sm" />
                <div className="text-[10px] text-[var(--text-secondary)]">
                  @{preferences.myUsername}
                </div>
              </div>
            </button>

            <nav className="space-y-1">
              {primaryNav.map((item) => {
                const active = currentRoute.name === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() =>
                      item.name === 'Create'
                        ? setShowCreateMenu(true)
                        : navigate({ name: item.name } as AppRoute)
                    }
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)]/15 text-[var(--accent)] shadow-[0_6px_18px_rgba(242,56,104,0.18)] btn-3d'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F23868] text-white font-mono-num text-[10px] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="h-px bg-[var(--border-color)]" />

            <nav className="space-y-1">
              {secondaryNav.map((item) => {
                const active = currentRoute.name === item.route.name;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#F23868] text-white font-mono-num text-[10px] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-3 border-t border-[var(--border-color)] flex flex-col gap-2">
            <BackendHealthBadge onClick={() => navigate({ name: 'BackendCenter' })} />
            {preferences.isGuest && (
              <button
                type="button"
                onClick={() => navigate({ name: 'Auth' })}
                className="w-full py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
              >
                Sign In / Sign Up
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <main
        className={`flex-1 h-full relative ${
          currentRoute.name === 'Home' ||
          currentRoute.name === 'LiveFeed' ||
          currentRoute.name === 'LiveRoom' ||
          currentRoute.name === 'Create' ||
          currentRoute.name === 'GoLivePreview'
            ? 'overflow-hidden'
            : 'overflow-y-auto'
        }`}
      >
        {renderScreen()}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      {showMobileBottomNav && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[62px] bg-[var(--bg-secondary)]/95 backdrop-blur-lg border-t border-[var(--border-color)] px-2 flex items-center justify-around">
          {primaryNav.map((item) => {
            const active = currentRoute.name === item.name;
            if (item.name === 'Create') {
              return (
                <button
                  key="Create"
                  type="button"
                  onClick={() => setShowCreateMenu(true)}
                  aria-label="Create video or Go LIVE"
                  className="w-11 h-8 rounded-xl bg-gradient-to-r from-[#25F4EE] via-[#F23868] to-[#FF7B54] p-[2px] shadow-[0_0_16px_rgba(242,56,104,0.45)] cursor-pointer btn-3d"
                >
                  <span className="w-full h-full rounded-[10px] bg-[var(--bg-primary)] flex items-center justify-center text-[var(--text-primary)]">
                    <Plus size={17} strokeWidth={3} />
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => navigate({ name: item.name } as AppRoute)}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 cursor-pointer ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-semibold leading-none">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute top-0 right-1.5 px-1.5 py-[1px] rounded-full bg-[#F23868] text-white font-mono-num text-[9px] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Global Toast Notification */}
      {toast && (
        <div
          onClick={clearToast}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full glass-3d gift-pop-3d border border-[var(--accent)]/50 text-xs font-bold text-[var(--text-primary)] shadow-2xl cursor-pointer whitespace-nowrap"
        >
          {toast.text}
        </div>
      )}

      {/* Global Sheets */}
      <MoreMenuBottomSheet
        open={showMoreMenu}
        onClose={() => setShowMoreMenu(false)}
        onNavigate={navigate}
      />
      <CreateMenuBottomSheet
        open={showCreateMenu}
        onClose={() => setShowCreateMenu(false)}
        onNavigate={navigate}
      />
      <GiftCelebrationOverlay
        celebration={latestGiftCelebration}
        onDismiss={clearGiftCelebration}
      />
    </div>
  );
};

export function App() {
  return (
    <TikNpProvider>
      <AppShell />
    </TikNpProvider>
  );
}

export default App;
