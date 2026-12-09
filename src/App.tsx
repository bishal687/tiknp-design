import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clapperboard,
  Compass,
  Film,
  Gamepad2,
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
import { TikNpPlayLogo, TikNpWordmark } from './components/CommonComponents';
import {
  CreateMenuBottomSheet,
  GiftCelebrationOverlay,
} from './components/ModalsAndSheets';
import { GiftSendingAnimation } from './components/GiftSendingAnimation';
import { OfflineIndicator } from './components/PWAComponents';
import { triggerHaptic, usePowerEfficiency } from './services/tiknpEffects';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { giftAnimationEngine } from './engine/GiftAnimationEngine';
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
import { GamingDiscoveryScreen } from './screens/GamingDiscoveryScreen';
import { RecordingsScreen } from './screens/RecordingsScreen';
import { AdminConsoleScreen } from './screens/AdminConsoleScreen';
import { FrontendGapsProvider } from './context/FrontendGapsContext';
import { StoryCreatorModal, StoryViewerModal } from './components/StoriesSuite';
import { PlaylistDetailScreen } from './components/PlaylistSuite';
import {
  ContentAppealsScreen,
  CreatorMarketplaceScreen,
  CreatorMembershipsScreen,
  CreatorSafetyCenterScreen,
  DigitalWellbeingScreen,
  OnboardingWizardScreen,
} from './components/SafetyWellbeingAndEconomySuite';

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
    updatePrivacyAndPrefs,
    showMessage,
    unreadTotalCount,
    latestGiftCelebration,
    clearGiftCelebration,
    latestAutonomousGiftSend,
    clearAutonomousGiftSend,
  } = useTikNp();

  const [history, setHistory] = useState<AppRoute[]>([{ name: 'Splash' }]);
  const [showCreateMenu, setShowCreateMenu] = useState(false);

  const currentRoute: AppRoute = history[history.length - 1] ?? { name: 'Home' };

  const { t: tCopy } = useI18n();
  const { isPowerSaving } = usePowerEfficiency(
    preferences.powerEfficiencyAuto,
    preferences.powerEfficiencyForced
  );

  // Sync power-efficiency CSS attribute and gift engine pacing globally
  useEffect(() => {
    document.documentElement.setAttribute('data-power-save', isPowerSaving ? 'true' : 'false');
    giftAnimationEngine.setPowerSaving(isPowerSaving);
  }, [isPowerSaving]);

  // Sync sound-effects preference into gift animation audio trigger engine
  useEffect(() => {
    giftAnimationEngine.setSoundEnabled(preferences.soundEffectsEnabled);
  }, [preferences.soundEffectsEnabled]);

  // Tactile haptic pulse when gift celebration triggers
  useEffect(() => {
    if (latestGiftCelebration) {
      triggerHaptic('gift', preferences.hapticsEnabled);
    }
  }, [latestGiftCelebration, preferences.hapticsEnabled]);

  const navigate = useCallback(
    (route: AppRoute) => {
      triggerHaptic('tap', preferences.hapticsEnabled);
      if (
        preferences.accountStatus === 'deactivated_temp' &&
        (route.name === 'Create' || route.name === 'GoLivePreview')
      ) {
        showMessage(tCopy.reactivateWarn);
        return;
      }
      setHistory((prev) => {
        const top = prev[prev.length - 1];
        if (JSON.stringify(top) === JSON.stringify(route)) return prev;
        if (route.name === 'Splash' || route.name === 'Auth') return [route];
        if (TOP_LEVEL_ROUTES.has(route.name) && top?.name === 'Splash') return [route];
        return [...prev.slice(-24), route];
      });
    },
    [preferences.hapticsEnabled, preferences.accountStatus, showMessage, tCopy.reactivateWarn]
  );

  useEffect(() => {
    const handleCustomNavigate = (event: Event) => {
      const customEvent = event as CustomEvent<AppRoute>;
      if (customEvent.detail?.name) {
        navigate(customEvent.detail);
      }
    };
    window.addEventListener('tiknp:navigate', handleCustomNavigate);
    return () => window.removeEventListener('tiknp:navigate', handleCustomNavigate);
  }, [navigate]);

  const replaceTop = useCallback((route: AppRoute) => {
    setHistory((prev) => [...prev.slice(0, -1), route]);
  }, []);

  const goBack = useCallback(() => {
    triggerHaptic('tap', preferences.hapticsEnabled);
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ name: 'Home' }]));
  }, [preferences.hapticsEnabled]);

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
            onOpenOnboarding={() => navigate({ name: 'Onboarding' })}
          />
        );
      case 'Onboarding':
        return <OnboardingWizardScreen onDone={navigate} />;
      case 'Home':
        return (
          <FeedScreen
            initialPostId={currentRoute.initialPostId}
            onNavigate={navigate}
          />
        );
      case 'Discover':
        return <DiscoverScreen onNavigate={navigate} />;
      case 'Create':
        return (
          <CreateScreen
            initialSoundId={currentRoute.initialSoundId}
            editPostId={currentRoute.editPostId}
            initialMode={currentRoute.initialMode}
            duetSourcePostId={currentRoute.duetSourcePostId}
            initialChallengeTag={currentRoute.initialChallengeTag}
            onNavigate={navigate}
          />
        );
      case 'Inbox':
        return <InboxScreen onNavigate={navigate} />;
      case 'Profile':
        return <ProfileScreen onNavigate={navigate} />;
      case 'LiveDiscovery':
        return <LiveDiscoveryScreen onNavigate={navigate} />;
      case 'GamingDiscovery':
        return (
          <GamingDiscoveryScreen
            initialGame={currentRoute.initialGame}
            onNavigate={navigate}
          />
        );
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
        return (
          <GoLivePreviewScreen
            initialMode={currentRoute.initialMode}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'Recordings':
        return <RecordingsScreen onBack={goBack} onNavigate={navigate} />;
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
      case 'AutonomousGifts':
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
      case 'PlaylistDetail':
        return (
          <PlaylistDetailScreen
            playlistId={currentRoute.playlistId}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'DigitalWellbeing':
        return <DigitalWellbeingScreen onBack={goBack} />;
      case 'CreatorSafety':
        return <CreatorSafetyCenterScreen onBack={goBack} />;
      case 'ContentAppeals':
        return <ContentAppealsScreen onBack={goBack} />;
      case 'CreatorMemberships':
        return <CreatorMembershipsScreen onBack={goBack} />;
      case 'CreatorMarketplace':
        return <CreatorMarketplaceScreen onBack={goBack} />;
      case 'BackendCenter':
        return <BackendCenterScreen onBack={goBack} />;
      case 'AdminConsole':
        return <AdminConsoleScreen onBack={goBack} />;
    }
  };

  const primaryNav: { name: AppRoute['name']; label: string; icon: React.ReactNode; badge?: number }[] = [
    { name: 'Home', label: tCopy.home, icon: <Home size={18} className="text-[#25F4EE]" /> },
    { name: 'Discover', label: tCopy.discover, icon: <Compass size={18} className="text-[#F23868]" /> },
    { name: 'Create', label: tCopy.create, icon: <Plus size={18} /> },
    { name: 'Inbox', label: tCopy.inbox, icon: <MessageSquare size={18} className="text-[#B388FF]" />, badge: unreadTotalCount },
    { name: 'Profile', label: tCopy.profile, icon: <User size={18} className="text-[#FFD166]" /> },
  ];

  const secondaryNav: { route: AppRoute; label: string; icon: React.ReactNode; badge?: number }[] = [
    { route: { name: 'LiveDiscovery' }, label: tCopy.live, icon: <Radio size={17} className="text-[#F23868]" /> },
    { route: { name: 'GamingDiscovery' }, label: tCopy.navGaming, icon: <Gamepad2 size={17} className="text-[#25F4EE]" /> },
    { route: { name: 'GoLivePreview', initialMode: 'gaming' }, label: 'LIVE Studio', icon: <Clapperboard size={17} className="text-[#B388FF]" /> },
    { route: { name: 'Recordings' }, label: tCopy.navRecordings, icon: <Film size={17} className="text-[#38BDF8]" /> },
    { route: { name: 'Studio' }, label: tCopy.studioTitle, icon: <Clapperboard size={17} className="text-[#9B5DE5]" /> },
    { route: { name: 'Wallet' }, label: tCopy.wallet, icon: <Wallet size={17} className="text-[#FFD166]" /> },
    { route: { name: 'Settings' }, label: tCopy.settings, icon: <Settings size={17} className="text-[#A89EC4]" /> },
  ];

  return (
    <div className="h-dvh w-full overflow-hidden flex bg-[var(--bg-primary)] text-[var(--text-primary)] lg-ambient-canvas">
      {/* Desktop Floating Liquid Glass Sidebar */}
      {showDesktopRail && (
        <aside className="relative hidden md:flex flex-col md:w-56 lg:w-64 shrink-0 m-2.5 mr-0 rounded-3xl lg-primary p-3.5 lg:p-4 justify-between overflow-hidden bg-gradient-to-br from-[#140f24] via-[#1f1735] to-[#090612] border border-[#2d2248]/60">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 inset-y-4 w-[2.5px] rounded-full bg-gradient-to-b from-[#25F4EE] via-[#F23868] to-[#B388FF] opacity-85"
          />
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
                    onClick={() => {
                      if (item.name === 'Create') {
                        triggerHaptic('button3d', preferences.hapticsEnabled);
                        setShowCreateMenu(true);
                      } else {
                        navigate({ name: item.name } as AppRoute);
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#25F4EE]/20 to-[#F23868]/20 text-[#25F4EE] shadow-[0_6px_18px_rgba(37,244,238,0.25)] btn-3d border border-[#25F4EE]/30'
                        : 'text-[var(--text-secondary)] hover:bg-gradient-to-r hover:from-[#25F4EE]/10 hover:to-[#F23868]/10 hover:text-[var(--text-primary)] hover:border hover:border-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#25F4EE] to-[#F23868] text-white font-mono-num text-[10px] font-bold shadow-[0_2px_8px_rgba(37,244,238,0.4)]">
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
                        ? 'bg-gradient-to-r from-[#F23868]/15 to-[#B388FF]/15 text-[#F23868] border border-[#F23868]/30'
                        : 'text-[var(--text-secondary)] hover:bg-gradient-to-r hover:from-[#F23868]/10 hover:to-[#B388FF]/10 hover:text-[var(--text-primary)] hover:border hover:border-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white font-mono-num text-[10px] font-bold shadow-[0_2px_8px_rgba(242,56,104,0.4)]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {preferences.isGuest && (
            <div className="pt-3 border-t border-[var(--border-color)] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigate({ name: 'Auth' })}
                className="w-full py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
              >
                {tCopy.signInSignUp}
              </button>
            </div>
          )}
        </aside>
      )}

      {/* Main Content Area */}
      <main
        className={`flex-1 min-w-0 min-h-0 h-full relative ${
          currentRoute.name === 'Home' ||
          currentRoute.name === 'LiveFeed' ||
          currentRoute.name === 'LiveRoom' ||
          currentRoute.name === 'Create' ||
          currentRoute.name === 'GoLivePreview'
            ? 'overflow-hidden'
            : 'overflow-y-auto'
        }`}
      >
        {preferences.accountStatus === 'deactivated_temp' && !isAuthOrSplash && (
          <div className="sticky top-0 z-[var(--z-banner)] px-4 py-2 bg-[#FFD166] text-[#090612] text-xs font-extrabold flex items-center justify-between gap-2 shadow-lg">
            <span>{tCopy.deactivatedBanner}</span>
            <button
              type="button"
              onClick={() => updatePrivacyAndPrefs({ accountStatus: 'active' })}
              className="px-3 py-1 rounded-full bg-[#090612] text-white text-[11px] font-bold cursor-pointer shrink-0"
            >
              {tCopy.reactivateNow}
            </button>
          </div>
        )}
        {renderScreen()}
      </main>

      {/* Mobile Full-Width Liquid Glass Bottom Dock with Gradient Hairline Border */}
      {showMobileBottomNav && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-[var(--z-nav)] min-h-[62px] pb-[env(safe-area-inset-bottom)] rounded-none lg-dock-mobile px-1.5 pt-1.5 pb-1 flex items-center justify-around bg-gradient-to-t from-[#090612] via-[#140f24] to-[#1f1735]/95 border-t border-[#2d2248]/60 backdrop-blur-xl">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#25F4EE] via-[#F23868] to-[#B388FF]"
          />
          {primaryNav.map((item) => {
            const active = currentRoute.name === item.name;
            if (item.name === 'Create') {
              return (
                <button
                  key="Create"
                  type="button"
                  onClick={() => {
                    triggerHaptic('button3d', preferences.hapticsEnabled);
                    setShowCreateMenu(true);
                  }}
                  aria-label={tCopy.navCreateAria}
                  className="flex-1 max-w-[72px] min-h-[46px] flex items-center justify-center cursor-pointer"
                >
                  <span className="w-12 h-9 rounded-2xl bg-gradient-to-r from-[#25F4EE] via-[#F23868] to-[#B388FF] p-[2px] shadow-[0_6px_22px_rgba(37,244,238,0.4),0_0_20px_rgba(242,56,104,0.3)] btn-3d block">
                    <span className="w-full h-full rounded-[14px] bg-[var(--bg-primary)] flex items-center justify-center text-[#F23868]">
                      <Plus size={18} strokeWidth={3} />
                    </span>
                  </span>
                </button>
              );
            }
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => navigate({ name: item.name } as AppRoute)}
                className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 py-1 rounded-2xl transition-colors cursor-pointer ${
                  active
                    ? 'text-[#25F4EE] bg-gradient-to-br from-[#25F4EE]/15 to-[#F23868]/15 border border-[#25F4EE]/30'
                    : 'text-[var(--text-secondary)] hover:text-[#25F4EE] hover:bg-gradient-to-br hover:from-[#25F4EE]/10 hover:to-[#F23868]/10'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-semibold leading-none truncate max-w-full">
                  {item.label}
                </span>
                {active && (
                  <span className="w-1.5 h-1 rounded-full bg-gradient-to-r from-[#25F4EE] to-[#F23868] mt-0.5 shadow-[0_0_8px_#25F4EE]" aria-hidden="true" />
                )}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute top-0.5 right-2 px-1.5 py-[1px] rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white font-mono-num text-[9px] font-bold shadow-[0_2px_8px_rgba(242,56,104,0.5)]">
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
          role="status"
          aria-live="polite"
          onClick={clearToast}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[var(--z-toast)] max-w-[calc(100vw-24px)] inline-flex items-center gap-2 px-4 py-2.5 rounded-full lg-frosted gift-pop-3d border border-[#25F4EE]/50 text-xs font-bold text-[var(--text-primary)] shadow-[0_8px_24px_rgba(37,244,238,0.25)] cursor-pointer whitespace-nowrap bg-gradient-to-r from-[#25F4EE]/10 to-[#F23868]/10"
        >
          <CheckCircle2 size={15} className="text-[#25F4EE] shrink-0" />
          <span className="truncate">{toast.text}</span>
        </div>
      )}

      {/* Global Sheets */}
      <CreateMenuBottomSheet
        open={showCreateMenu}
        onClose={() => setShowCreateMenu(false)}
        onNavigate={navigate}
      />
      <GiftCelebrationOverlay
        celebration={latestGiftCelebration}
        onDismiss={clearGiftCelebration}
      />
      <GiftSendingAnimation
        event={latestAutonomousGiftSend}
        onComplete={clearAutonomousGiftSend}
      />
      <StoryViewerModal />
      <StoryCreatorModal />
      <OfflineIndicator label={tCopy.offlineBanner} />
    </div>
  );
};

const I18nProviderBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { preferences, updatePrivacyAndPrefs } = useTikNp();
  return (
    <I18nProvider
      language={preferences.language}
      onChangeLanguage={(nextLanguage) => updatePrivacyAndPrefs({ language: nextLanguage })}
    >
      {children}
    </I18nProvider>
  );
};

export function App() {
  return (
    <TikNpProvider>
      <FrontendGapsProvider>
        <I18nProviderBridge>
          <AppShell />
        </I18nProviderBridge>
      </FrontendGapsProvider>
    </TikNpProvider>
  );
}

export default App;
