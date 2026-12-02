import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Disc3,
  Edit3,
  EyeOff,
  FastForward,
  Flag,
  Gift,
  Heart,
  Info,
  ListVideo,
  MapPin,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Music,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Repeat2,
  Search,
  Share2,
  Sliders,
  Sparkles,
  Users,
  WifiOff,
} from 'lucide-react';
import { AppRoute, VideoPost } from '../types/tiknp';
import {
  formatCompactCount,
  getGenreCoverUrl,
  GIFT_CATALOG,
  MUSIC_TRACKS,
  MY_USER_ID,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { useFrontendGaps } from '../context/FrontendGapsContext';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import {
  cacheLatestVideos,
  getCachedOfflineVideos,
  triggerHaptic,
  triggerNepaliFolkHaptic,
} from '../services/tiknpEffects';
import { formatT, useTikNpI18n } from '../i18n/translations';
import {
  FeedRegionKey,
  formatBikramSambatDate,
  getNepaliTimeContext,
  getUpcomingNepaliFestivals,
  matchesFeedRegion,
  NEPAL_FEED_REGIONS,
  NEPALI_QUICK_REACTIONS,
  NepaliQuickReaction,
  toNepaliDigits,
} from '../utils/nepaliCalendar';
import {
  Coin3DBadge,
  CreatorAvatar,
  LivePulseBadge,
  TikNpEmptyState,
  TikNpVideoPlayer,
  VerifiedBadge,
} from '../components/CommonComponents';
import { TikNpTabs } from '../components/DesignSystem';
import {
  CommentsBottomSheet,
  ReportBottomSheet,
  SendCoinsBottomSheet,
} from '../components/ModalsAndSheets';
import { ShareSheetModal, ShareTargetPayload } from '../components/ShareSheetModal';
import { StoriesTray } from '../components/StoriesSuite';
import { AddToPlaylistModal } from '../components/PlaylistSuite';
import {
  FeedPersonalizationModal,
  WhySeeingThisModal,
} from '../components/SafetyWellbeingAndEconomySuite';
import { CreatorCard } from '../components/creator';
import { NepaliFestiveEventsModule } from '../components/NepaliFestiveEventsModule';
import { FestiveHeader } from '../components/FestiveHeader';

export const FeedScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onOpenMoreMenu: () => void;
}> = ({ onNavigate, onOpenMoreMenu }) => {
  const {
    state,
    preferences,
    rankedForYouFeed,
    rankedFollowingFeed,
    toggleLike,
    toggleSave,
    toggleFollow,
    sendGift,
    showMessage,
  } = useTikNp();

  const isOnline = useOnlineStatus();
  const { t, locale, isNe } = useTikNpI18n();

  const {
    feedPersonalization,
    wellbeing,
    markNotInterested,
    restoreHiddenPosts,
    repostedPostIds,
    toggleRepost,
    duetMetaByPostId,
    carouselMetaByPostId,
  } = useFrontendGaps();

  const [feedTab, setFeedTab] = useState<'forYou' | 'following'>('forYou');
  const [selectedRegion, setSelectedRegion] = useState<FeedRegionKey>('all');
  const [showRegionDrawer, setShowRegionDrawer] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.25 | 1.5 | 2>(1);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tiknp_auto_next') !== 'false';
    } catch {
      return true;
    }
  });
  const [railTab, setRailTab] = useState<'upNext' | 'spotlight' | 'festivals'>('upNext');
  const [watchedReelIds, setWatchedReelIds] = useState<string[]>([]);
  const [sessionWatchSec, setSessionWatchSec] = useState(0);
  const [reactionCounts, setReactionCounts] = useState<Record<string, Record<string, number>>>({});
  const [floatingReactions, setFloatingReactions] = useState<
    { id: number; emoji: string; offsetX: number }[]
  >([]);

  const [expandedCaptions, setExpandedCaptions] = useState<Record<string, boolean>>({});
  const [commentsPost, setCommentsPost] = useState<VideoPost | null>(null);
  const [giftPost, setGiftPost] = useState<VideoPost | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [showStoriesBar, setShowStoriesBar] = useState(false);
  const [showSpotlightTray, setShowSpotlightTray] = useState(false);
  const [mobileTrayTab, setMobileTrayTab] = useState<'spotlight' | 'festivals'>('spotlight');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [isSpotlightPaused, setIsSpotlightPaused] = useState(false);
  const [actionsPost, setActionsPost] = useState<VideoPost | null>(null);
  const [playlistPost, setPlaylistPost] = useState<VideoPost | null>(null);
  const [whyPost, setWhyPost] = useState<VideoPost | null>(null);
  const [showManageTopics, setShowManageTopics] = useState(false);
  const [carouselIndices, setCarouselIndices] = useState<Record<string, number>>({});
  const shouldReduceMotion = useReducedMotion();

  // Pull-to-refresh & 3D skeleton state
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullOffset, setPullOffset] = useState(0);
  const touchStartYRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsInitialLoading(false), 360);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('tiknp_auto_next', String(autoAdvance));
    } catch {
      // Ignore storage error
    }
  }, [autoAdvance]);

  const creatorsById = useMemo(() => {
    const map: Record<string, (typeof state.creators)[number]> = {};
    for (const c of state.creators) map[c.id] = c;
    return map;
  }, [state.creators]);

  const rankedItems = feedTab === 'forYou' ? rankedForYouFeed : rankedFollowingFeed;
  const livePosts = useMemo(() => {
    const now = Date.now();
    return rankedItems
      .map((r) => r.post)
      .filter((p) => {
        if (p.expiresAtEpoch && p.expiresAtEpoch <= now) return false;
        if (feedPersonalization.notInterestedPostIds.includes(p.id)) return false;
        if (feedPersonalization.mutedKeywords.length > 0) {
          const hay = `${p.caption} ${p.hashtags.join(' ')}`.toLowerCase();
          if (feedPersonalization.mutedKeywords.some((kw) => hay.includes(kw))) return false;
        }
        if (selectedRegion !== 'all') {
          const creatorLoc = creatorsById[p.creatorId]?.location;
          if (!matchesFeedRegion(p, creatorLoc, selectedRegion)) return false;
        }
        return true;
      });
  }, [
    rankedItems,
    feedPersonalization.notInterestedPostIds,
    feedPersonalization.mutedKeywords,
    selectedRegion,
    creatorsById,
  ]);

  // Cache last 5 loaded videos locally for offline unstable connectivity
  useEffect(() => {
    if (isOnline && livePosts.length > 0) {
      cacheLatestVideos(livePosts);
    }
  }, [isOnline, livePosts]);

  const offlineCachedPosts = useMemo(() => getCachedOfflineVideos(), []);
  const posts = !isOnline && offlineCachedPosts.length > 0 ? offlineCachedPosts : livePosts;

  // Real client session watch-time & watched reels tracking
  useEffect(() => {
    const currentPost = posts[activeIndex];
    if (!currentPost) return;
    setWatchedReelIds((prev) =>
      prev.includes(currentPost.id) ? prev : [...prev, currentPost.id]
    );
  }, [activeIndex, posts]);

  useEffect(() => {
    if (posts.length === 0 || isInitialLoading) return;
    const timer = window.setInterval(() => {
      setSessionWatchSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [posts.length, isInitialLoading]);

  const liveActiveCount = useMemo(
    () => state.liveSessions.filter((s) => !s.isScheduled).length,
    [state.liveSessions]
  );

  const spotlightCreators = useMemo(() => {
    return state.creators
      .filter((c) => !c.isBlocked && c.id !== MY_USER_ID)
      .sort((a, b) => {
        const aScore =
          (a.isLiveNow ? 10_000_000 : 0) +
          a.followersCount +
          a.likesCount * 0.1 +
          (state.creatorAffinity[a.id] ?? 0) * 5000;
        const bScore =
          (b.isLiveNow ? 10_000_000 : 0) +
          b.followersCount +
          b.likesCount * 0.1 +
          (state.creatorAffinity[b.id] ?? 0) * 5000;
        return bScore - aScore;
      })
      .slice(0, 6);
  }, [state.creators, state.creatorAffinity]);

  const activeSpotlightCreator =
    spotlightCreators[spotlightIndex % Math.max(1, spotlightCreators.length)] ??
    spotlightCreators[0];

  useEffect(() => {
    if (
      isSpotlightPaused ||
      isInitialLoading ||
      shouldReduceMotion ||
      preferences.powerEfficiencyForced ||
      spotlightCreators.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightCreators.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [
    isSpotlightPaused,
    isInitialLoading,
    shouldReduceMotion,
    preferences.powerEfficiencyForced,
    spotlightCreators.length,
  ]);

  const stepSpotlight = (delta: number) => {
    if (spotlightCreators.length === 0) return;
    triggerHaptic('tap', preferences.hapticsEnabled);
    setSpotlightIndex(
      (prev) => (prev + delta + spotlightCreators.length) % spotlightCreators.length
    );
  };

  const triggerPullRefresh = () => {
    if (isRefreshing) return;
    triggerHaptic('button3d', preferences.hapticsEnabled);
    setIsRefreshing(true);
    setPullOffset(56);
    window.setTimeout(() => {
      setIsRefreshing(false);
      setPullOffset(0);
      showMessage(isOnline ? t.feedForYouRefreshed : t.feedOfflineLoaded);
    }, 850);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (el && el.scrollTop <= 2) {
      touchStartYRef.current = e.touches[0].clientY;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || isRefreshing) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 0) {
      setPullOffset(Math.min(72, Math.round(delta * 0.45)));
    }
  };

  const handleTouchEnd = () => {
    if (pullOffset >= 44) {
      triggerPullRefresh();
    } else {
      setPullOffset(0);
    }
    touchStartYRef.current = null;
  };

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < posts.length) {
      setActiveIndex(idx);
      setVideoProgress(0);
    }
  };

  const scrollToIndex = (nextIdx: number) => {
    const el = containerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(posts.length - 1, nextIdx));
    el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
    setActiveIndex(clamped);
    setVideoProgress(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const cyclePlaybackSpeed = () => {
    const speeds: (1 | 1.25 | 1.5 | 2)[] = [1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length];
    triggerHaptic('tap', preferences.hapticsEnabled);
    setPlaybackSpeed(next);
    showMessage(formatT(t.feedSpeedLabel, { speed: next }));
  };

  const triggerQuickReaction = (post: VideoPost, reaction: NepaliQuickReaction) => {
    triggerHaptic('button3d', preferences.hapticsEnabled);
    setReactionCounts((prev) => ({
      ...prev,
      [post.id]: {
        ...(prev[post.id] ?? {}),
        [reaction.id]: ((prev[post.id] ?? {})[reaction.id] ?? 0) + 1,
      },
    }));
    const burstId = Date.now() + Math.floor(Math.random() * 1000);
    const offsetX = Math.floor(Math.random() * 64) - 32;
    setFloatingReactions((prev) => [...prev.slice(-6), { id: burstId, emoji: reaction.emoji, offsetX }]);
    window.setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((item) => item.id !== burstId));
    }, 1500);
    showMessage(
      formatT(t.feedReactedToast, {
        emoji: reaction.emoji,
        label: isNe ? reaction.labelNe : reaction.labelEn,
        username: post.creatorUsername,
      })
    );
  };

  const bsDateLabel = useMemo(() => formatBikramSambatDate(locale), [locale]);
  const nepaliTimeContext = useMemo(() => getNepaliTimeContext(locale), [locale]);
  const nextUpcomingFestival = useMemo(() => getUpcomingNepaliFestivals()[0], []);
  const upNextPosts = useMemo(
    () => posts.slice(activeIndex + 1, activeIndex + 6),
    [posts, activeIndex]
  );

  const resolveSoundId = (soundTitle: string) =>
    MUSIC_TRACKS.find((tr) => tr.title.toLowerCase() === soundTitle.toLowerCase())?.id ??
    MUSIC_TRACKS[0].id;

  const openShareModal = (post: VideoPost) => {
    triggerHaptic('button3d', preferences.hapticsEnabled);
    setShareTarget({
      kind: 'video',
      id: post.id,
      postId: post.id,
      title: `@${post.creatorUsername}: ${post.caption.slice(0, 64)}`,
      subtitle: `${post.hashtags.join(' ')} on TikNP Nepal`,
      shareUrl: `https://tiknp.np/video/${post.id}`,
    });
  };

  return (
    <div className="relative w-full h-full bg-[var(--bg-primary)] flex flex-col overflow-hidden pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0">
      <FestiveHeader
        onOpenFestivals={() => {
          if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setRailTab('festivals');
          } else {
            setMobileTrayTab('festivals');
            setShowSpotlightTray(true);
          }
        }}
      />
      <div className="relative flex-1 min-h-0 w-full bg-black md:bg-transparent flex items-center justify-center lg:gap-5 lg:px-4 overflow-hidden">
        <div className="relative w-full max-w-[460px] lg:max-w-[420px] xl:max-w-[460px] h-full bg-black md:my-2 md:h-[calc(100%-16px)] md:rounded-3xl md:border md:border-[var(--border-color)] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)] shrink-0">
        {/* Pull-to-Refresh 3D Coin-Spin Indicator */}
        {(pullOffset > 6 || isRefreshing) && (
          <div
            className="absolute top-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-3d border border-[#FFD166]/60 bg-black/80 text-white text-[11px] font-bold shadow-xl transition-transform"
            style={{ transform: `translate(-50%, ${Math.min(20, pullOffset * 0.25)}px)` }}
          >
            <Coin3DBadge size={22} spin={true} />
            <span>{isRefreshing ? t.feedRefreshing : t.feedReleaseHint}</span>
          </div>
        )}

        {/* Top Overlay Header (Mobile Safe-Area + >=40px Hit Targets) */}
        <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-5 bg-gradient-to-b from-black/75 via-black/30 to-transparent pointer-events-none">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('tap', preferences.hapticsEnabled);
              onNavigate({ name: 'LiveFeed' });
            }}
            className="pointer-events-auto inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-white text-xs font-bold hover:bg-black/75 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Radio size={14} className="text-[#F23868]" />
            <span>{t.live}</span>
            {liveActiveCount > 0 && (
              <span className="px-1.5 py-[1px] rounded-full bg-[#F23868] text-[10px] leading-none font-mono-num">
                {liveActiveCount}
              </span>
            )}
          </button>

          <div className="pointer-events-auto flex items-center gap-0.5 p-1 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/15">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', preferences.hapticsEnabled);
                setFeedTab('forYou');
                setActiveIndex(0);
              }}
              className={`px-3 h-8 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                feedTab === 'forYou'
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_14px_rgba(242,56,104,0.55)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {t.forYou}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', preferences.hapticsEnabled);
                setFeedTab('following');
                setActiveIndex(0);
              }}
              className={`px-3 h-8 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                feedTab === 'following'
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_14px_rgba(242,56,104,0.55)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {t.following}
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', preferences.hapticsEnabled);
                setShowRegionDrawer((s) => !s);
                setShowSpotlightTray(false);
                setShowStoriesBar(false);
              }}
              aria-label={t.feedProvinceFilterLabel}
              title={t.feedProvinceFilterLabel}
              className={`lg:hidden w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
                showRegionDrawer || selectedRegion !== 'all'
                  ? 'bg-[#25F4EE] border-[#25F4EE] text-[#0B0C10]'
                  : 'bg-black/50 border-white/15 text-white hover:bg-black/75'
              }`}
            >
              <MapPin size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', preferences.hapticsEnabled);
                setShowSpotlightTray((s) => !s);
                setShowStoriesBar(false);
                setShowRegionDrawer(false);
              }}
              aria-label={t.feedCreatorSpotlight}
              title={t.feedCreatorSpotlight}
              className={`lg:hidden w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
                showSpotlightTray
                  ? 'bg-[#F23868] border-[#F23868] text-white'
                  : 'bg-black/50 border-white/15 text-white hover:bg-black/75'
              }`}
            >
              <Users size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowStoriesBar((s) => !s);
                setShowSpotlightTray(false);
                setShowRegionDrawer(false);
              }}
              aria-label={t.storiesTrayTitle}
              title={t.storiesTrayTitle}
              className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center active:scale-95 transition-transform cursor-pointer ${
                showStoriesBar
                  ? 'bg-[#25F4EE] border-[#25F4EE] text-[#0B0C10]'
                  : 'bg-black/50 border-white/15 text-white hover:bg-black/75'
              }`}
            >
              <Sparkles size={14} />
            </button>
            <button
              type="button"
              onClick={triggerPullRefresh}
              aria-label={t.feedAriaRefresh}
              title={t.feedTitleRefresh}
              className="hidden sm:flex w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-white items-center justify-center hover:bg-black/75 active:scale-95 transition-transform cursor-pointer"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-[#FFD166]' : ''} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'Discover' })}
              aria-label={t.feedAriaSearch}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/75 active:scale-95 transition-transform cursor-pointer"
            >
              <Search size={15} />
            </button>
            <button
              type="button"
              onClick={onOpenMoreMenu}
              aria-label={t.feedAriaQuickMenu}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/75 active:scale-95 transition-transform cursor-pointer"
            >
              <Menu size={15} />
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Nepal Province, Calendar & Auto-Next Filter Tray */}
        {showRegionDrawer && (
          <div className="lg:hidden absolute top-[60px] inset-x-3 z-30 p-3 rounded-2xl tiknp-surface-4 shadow-2xl space-y-2.5 gift-pop-3d">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-[var(--text-primary)] truncate">
                {nepaliTimeContext.greeting} · {bsDateLabel}
              </span>
              <button
                type="button"
                onClick={() => setAutoAdvance((v) => !v)}
                className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                  autoAdvance
                    ? 'bg-[#25F4EE] text-[#090612]'
                    : 'bg-[var(--surface-2)] text-[var(--text-secondary)]'
                }`}
              >
                <FastForward size={12} />
                {autoAdvance ? t.feedAutoNextOn : t.feedAutoNextOff}
              </button>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {NEPAL_FEED_REGIONS.map((reg) => {
                const active = selectedRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => {
                      setSelectedRegion(reg.id);
                      setActiveIndex(0);
                      setShowRegionDrawer(false);
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#F23868] text-white'
                        : 'bg-[var(--surface-2)] border border-[var(--border-color)] text-[var(--text-primary)]'
                    }`}
                  >
                    {isNe ? reg.labelNe : reg.labelEn}
                  </button>
                );
              })}
            </div>
            {nextUpcomingFestival && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', preferences.hapticsEnabled);
                  setShowRegionDrawer(false);
                  setMobileTrayTab('festivals');
                  setShowSpotlightTray(true);
                }}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#5E1328]/45 border border-[#EAB308]/45 flex items-center justify-between gap-2 text-left text-xs cursor-pointer hover:border-[#EAB308]"
              >
                <span className="font-bold text-[#FEF6E4] truncate">
                  {t.festiveModuleTitle} ·{' '}
                  <span className="text-[#EAB308]">
                    {isNe ? nextUpcomingFestival.nameNe : nextUpcomingFestival.nameEn}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-[#EAB308] shrink-0">
                  {t.feedFestivalsTab} →
                </span>
              </button>
            )}
          </div>
        )}

        {/* Collapsible Compact Stories Tray */}
        {showStoriesBar && (
          <div className="absolute top-[60px] inset-x-3 z-30 p-2.5 rounded-2xl bg-black/80 backdrop-blur-lg border border-white/15 shadow-2xl">
            <StoriesTray compact />
          </div>
        )}

        {/* Mobile / Tablet Collapsible Creator Spotlight & Nepali Festive Events Drawer */}
        {showSpotlightTray && activeSpotlightCreator && (
          <div
            onMouseEnter={() => setIsSpotlightPaused(true)}
            onMouseLeave={() => setIsSpotlightPaused(false)}
            className="lg:hidden absolute top-[60px] inset-x-3 z-30 max-h-[calc(100dvh-160px)] overflow-y-auto no-scrollbar p-3.5 rounded-3xl tiknp-surface-4 shadow-2xl space-y-3 gift-pop-3d"
          >
            <TikNpTabs
              activeId={mobileTrayTab}
              onChange={(id) => setMobileTrayTab(id as 'spotlight' | 'festivals')}
              className="grid grid-cols-2"
              tabs={[
                { id: 'spotlight', label: t.feedCreatorSpotlight, icon: <Users size={13} /> },
                { id: 'festivals', label: t.feedFestivalsTab, icon: <Calendar size={13} /> },
              ]}
            />

            {mobileTrayTab === 'festivals' ? (
              <NepaliFestiveEventsModule
                compact
                onNavigate={(route) => {
                  setShowSpotlightTray(false);
                  onNavigate(route);
                }}
              />
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-extrabold text-[var(--text-primary)] truncate">
                      {t.feedCreatorSpotlight}
                    </h2>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      {t.feedCreatorSpotlightSub}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => stepSpotlight(-1)}
                      aria-label={t.feedSpotlightPrev}
                      className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSpotlight(1)}
                      aria-label={t.feedSpotlightNext}
                      className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>

                <CreatorCard
                  creator={activeSpotlightCreator}
                  variant="card"
                  isLoading={isInitialLoading || isRefreshing}
                  subtitleReason={t.feedSpotlightTrending}
                  onOpenProfile={() => {
                    setShowSpotlightTray(false);
                    onNavigate({ name: 'UserProfile', creatorId: activeSpotlightCreator.id });
                  }}
                  onToggleFollow={toggleFollow}
                />

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    {spotlightCreators.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSpotlightIndex(idx)}
                        aria-label={c.displayName}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === spotlightIndex % spotlightCreators.length
                            ? 'w-5 bg-[#F23868]'
                            : 'w-1.5 bg-[var(--border-color)]'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSpotlightTray(false);
                      onNavigate({ name: 'Discover' });
                    }}
                    className="text-[11px] font-bold text-[#25F4EE] hover:underline cursor-pointer"
                  >
                    {t.feedSpotlightExploreAll}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Offline Banner in Feed when disconnected */}
        {!isOnline && (
          <div className="absolute top-[60px] left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F59E0B]/95 text-[#090612] text-[10px] font-extrabold shadow-lg whitespace-nowrap">
            <WifiOff size={11} />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        {/* Desktop Up/Down Prev/Next Controls */}
        {posts.length > 1 && !isInitialLoading && (
          <div className="hidden md:flex flex-col gap-2 absolute left-3 top-1/2 -translate-y-1/2 z-30">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label={t.feedAriaPrev}
              className="w-9 h-9 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/80 cursor-pointer"
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= posts.length - 1}
              aria-label={t.feedAriaNext}
              className="w-9 h-9 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/80 cursor-pointer"
            >
              <ChevronDown size={16} />
            </button>
          </div>
        )}

        {/* 3D Glass-Morphism Skeleton Loader */}
        {isInitialLoading ? (
          <div className="w-full h-full bg-[#090612] p-4 flex flex-col justify-between">
            <div className="pt-12 flex justify-between items-center">
              <div className="h-8 w-24 rounded-full skeleton-3d" />
              <div className="h-8 w-32 rounded-full skeleton-3d" />
            </div>
            <div className="my-auto mx-auto w-56 h-56 rounded-3xl skeleton-3d flex items-center justify-center">
              <Coin3DBadge size={42} spin />
            </div>
            <div className="flex items-end justify-between pb-4 gap-4">
              <div className="flex-1 space-y-2.5">
                <div className="h-5 w-36 rounded-full skeleton-3d" />
                <div className="h-4 w-56 rounded-full skeleton-3d" />
                <div className="h-8 w-44 rounded-full skeleton-3d" />
              </div>
              <div className="flex flex-col gap-3">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="w-11 h-11 rounded-full skeleton-3d" />
                ))}
              </div>
            </div>
          </div>
        ) : posts.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center p-6 bg-[var(--bg-primary)]">
            <TikNpEmptyState
              title={feedPersonalization.notInterestedPostIds.length > 0 ? t.feedRestoreHidden : t.feedNoFollowingTitle}
              subtitle={t.feedNoFollowingDesc}
              actionLabel={
                feedPersonalization.notInterestedPostIds.length > 0
                  ? t.feedRestoreHidden
                  : t.feedBrowseForYou
              }
              onAction={() => {
                if (feedPersonalization.notInterestedPostIds.length > 0) {
                  restoreHiddenPosts();
                } else {
                  setFeedTab('forYou');
                }
              }}
            />
          </div>
        ) : (
          <div
            ref={containerRef}
            onScroll={handleScroll}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
          >
            {posts.map((post, idx) => {
              const creator = creatorsById[post.creatorId];
              const rankedMatch = rankedItems.find((r) => r.post.id === post.id);
              const isMe = post.creatorId === MY_USER_ID;
              const isFollowing = creator?.isFollowing ?? false;
              const isExpanded = Boolean(expandedCaptions[post.id]);
              const isActive = idx === activeIndex;

              const duetMeta = duetMetaByPostId[post.id];
              const carouselMeta = carouselMetaByPostId[post.id];
              const slideIdx = carouselIndices[post.id] ?? 0;

              return (
                <div
                  key={post.id}
                  className="relative w-full h-full snap-start shrink-0 overflow-hidden"
                >
                  {carouselMeta && carouselMeta.slides.length > 0 ? (
                    <div
                      onClick={() =>
                        setCarouselIndices((prev) => ({
                          ...prev,
                          [post.id]: (slideIdx + 1) % carouselMeta.slides.length,
                        }))
                      }
                      className="relative w-full h-full bg-black cursor-pointer"
                    >
                      <img
                        src={carouselMeta.slides[slideIdx % carouselMeta.slides.length]?.imageUrl}
                        alt={post.caption}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-[64px] inset-x-4 z-20 flex items-center gap-1">
                        {carouselMeta.slides.map((sl, sIdx) => (
                          <span
                            key={sl.id}
                            className={`h-1 flex-1 rounded-full ${
                              sIdx === slideIdx % carouselMeta.slides.length
                                ? 'bg-[#25F4EE]'
                                : 'bg-white/30'
                            }`}
                          />
                        ))}
                      </div>
                      {carouselMeta.slides[slideIdx % carouselMeta.slides.length]?.caption && (
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 px-4 py-2 rounded-2xl bg-black/60 text-white text-sm font-bold text-center max-w-[82%]">
                          {carouselMeta.slides[slideIdx % carouselMeta.slides.length].caption}
                        </div>
                      )}
                    </div>
                  ) : (
                    <TikNpVideoPlayer
                      videoUri={post.videoUri}
                      genreKey={post.genreKey}
                      isActive={isActive}
                      isMuted={isMuted}
                      onToggleMute={() => setIsMuted((m) => !m)}
                      onDoubleTapLike={() => {
                        triggerHaptic('button3d', preferences.hapticsEnabled);
                        if (!post.isLiked) toggleLike(post.id);
                      }}
                      onProgress={isActive ? setVideoProgress : undefined}
                      autoAdvance={autoAdvance && idx < posts.length - 1}
                      onEnded={() => {
                        if (autoAdvance && idx < posts.length - 1) {
                          scrollToIndex(idx + 1);
                        }
                      }}
                      playbackRate={playbackSpeed}
                      onCycleSpeed={cyclePlaybackSpeed}
                      unmuteHint={t.feedTapUnmute}
                      filterPreset={post.filterPreset}
                      textOverlay={post.textOverlay}
                      muteClassName="top-[64px] left-3"
                    />
                  )}
                  {duetMeta && (
                    <div className="absolute top-[64px] right-3 z-20 px-2.5 py-1 rounded-full bg-black/65 border border-[#B388FF]/50 text-[#D8B4FE] text-[10px] font-bold">
                      {t.duetModeLabel} · @{duetMeta.sourceCreatorUsername}
                    </div>
                  )}

                  {/* Floating Nepali Reaction Burst Overlay */}
                  {isActive && floatingReactions.length > 0 && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-44 z-30 flex justify-center">
                      {floatingReactions.map((item) => (
                        <span
                          key={item.id}
                          className="pk-float-reaction text-3xl drop-shadow-lg"
                          style={{ marginLeft: item.offsetX }}
                        >
                          {item.emoji}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Bottom Contrast Scrim for Crisp Metadata */}
                  <div className="absolute inset-x-0 bottom-0 h-60 pointer-events-none bg-gradient-to-t from-black/90 via-black/45 to-transparent z-20" />

                  {/* Right Action Rail (44px ergonomic hit targets) */}
                  <div className="absolute right-2.5 bottom-5 z-30 flex flex-col items-center gap-3">
                    <div className="relative mb-1">
                      <CreatorAvatar
                        displayName={post.creatorDisplayName}
                        size={44}
                        isLive={creator?.isLiveNow}
                        onClick={() =>
                          isMe
                            ? onNavigate({ name: 'Profile' })
                            : onNavigate({ name: 'UserProfile', creatorId: post.creatorId })
                        }
                      />
                      {!isMe && !isFollowing && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('button3d', preferences.hapticsEnabled);
                            toggleFollow(post.creatorId);
                          }}
                          aria-label={formatT(t.feedAriaFollowCreator, {
                            name: post.creatorDisplayName,
                          })}
                          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#F23868] text-white flex items-center justify-center border border-black shadow cursor-pointer active:scale-90 transition-transform"
                        >
                          <Plus size={12} strokeWidth={3} />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('button3d', preferences.hapticsEnabled);
                        toggleLike(post.id);
                      }}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group active:scale-90 transition-transform"
                    >
                      <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <Heart
                          size={21}
                          className={post.isLiked ? 'text-[#F23868]' : 'text-white'}
                          fill={post.isLiked ? '#F23868' : 'none'}
                        />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold leading-tight drop-shadow">
                        {formatCompactCount(post.likesCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('tap', preferences.hapticsEnabled);
                        setCommentsPost(post);
                      }}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group active:scale-90 transition-transform"
                    >
                      <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <MessageCircle size={20} />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold leading-tight drop-shadow">
                        {formatCompactCount(post.commentsCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('button3d', preferences.hapticsEnabled);
                        toggleSave(post.id);
                      }}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group active:scale-90 transition-transform"
                    >
                      <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <Bookmark
                          size={20}
                          className={post.isSaved ? 'text-[#FFD166]' : 'text-white'}
                          fill={post.isSaved ? '#FFD166' : 'none'}
                        />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold leading-tight drop-shadow">
                        {formatCompactCount(post.savesCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerNepaliFolkHaptic('gift_send', preferences.hapticsEnabled);
                        setGiftPost(post);
                      }}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group active:scale-90 transition-transform"
                    >
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#F23868]/90 to-[#9B5DE5]/90 border border-[#FFD166]/70 flex items-center justify-center group-hover:scale-105 transition-transform tilt-badge-3d">
                        <Gift size={19} className="text-[#FFD166]" />
                      </div>
                      <span className="text-[10px] font-bold leading-tight drop-shadow">{t.feedSendGift}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openShareModal(post)}
                      aria-label={t.feedShare}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group active:scale-90 transition-transform"
                    >
                      <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/25 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <Share2 size={19} className="text-[#25F4EE]" />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold leading-tight drop-shadow">
                        {formatCompactCount(post.sharesCount)}
                      </span>
                    </button>

                    {/* Spinning Sound Disc */}
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ name: 'SoundDetail', soundId: resolveSoundId(post.soundTitle) })
                      }
                      aria-label={post.soundTitle}
                      className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1B1829] to-[#090612] border-2 border-white/30 flex items-center justify-center shadow-lg cursor-pointer"
                    >
                      <Disc3 size={18} className="text-[#25F4EE] animate-spin-slow" />
                    </button>
                  </div>

                  {/* Bottom-Left Creator, Unboxed Metadata, Caption, Hashtags & Quick Actions */}
                  <div className="absolute left-3.5 right-[72px] bottom-5 z-30 space-y-2 text-white">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          isMe
                            ? onNavigate({ name: 'Profile' })
                            : onNavigate({ name: 'UserProfile', creatorId: post.creatorId })
                        }
                        className="inline-flex items-center gap-1 font-display font-bold text-[15px] hover:underline cursor-pointer drop-shadow"
                      >
                        <span>@{post.creatorUsername}</span>
                        {post.creatorVerified && <VerifiedBadge size={13} />}
                      </button>
                      {!isMe && !isFollowing && (
                        <button
                          type="button"
                          onClick={() => toggleFollow(post.creatorId)}
                          className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-[#F23868] hover:bg-[#ff4575] text-white text-[11px] font-bold shadow cursor-pointer"
                        >
                          {t.follow}
                        </button>
                      )}
                      {isMe && (
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'Create', editPostId: post.id })}
                          className="inline-flex items-center gap-1 min-h-[28px] px-2.5 py-0.5 rounded-full bg-[#25F4EE]/20 border border-[#25F4EE]/50 text-[#25F4EE] text-[11px] font-bold cursor-pointer"
                        >
                          <Edit3 size={11} /> {t.editVideoBtn}
                        </button>
                      )}
                      {creator?.isLiveNow && <LivePulseBadge label={t.live} />}
                      {post.isTemporary && (
                        <span className="inline-flex items-center gap-1 text-[#FFD166] text-[11px] font-bold drop-shadow">
                          <Clock size={11} /> {t.feed24hTemp}
                        </span>
                      )}
                      <span className="text-[11px] text-white/75 drop-shadow">
                        · {post.createdAtLabel} {rankedMatch ? `· ${rankedMatch.reasonTag}` : ''}
                      </span>
                    </div>

                    <p
                      onClick={() =>
                        setExpandedCaptions((prev) => ({
                          ...prev,
                          [post.id]: !isExpanded,
                        }))
                      }
                      className={`text-[13px] leading-snug text-white/95 drop-shadow cursor-pointer ${
                        isExpanded ? '' : 'line-clamp-2'
                      }`}
                    >
                      {post.caption}
                    </p>

                      <div className="flex flex-wrap gap-1.5">
                        {post.hashtags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onNavigate({ name: 'HashtagDetail', tag })}
                            className="text-xs font-bold text-[#25F4EE] hover:underline cursor-pointer drop-shadow"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>

                      {/* Interactive Nepali Quick Reaction Strip */}
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                        {NEPALI_QUICK_REACTIONS.map((rx) => {
                          const rxCount = reactionCounts[post.id]?.[rx.id] ?? 0;
                          return (
                            <button
                              key={rx.id}
                              type="button"
                              onClick={() => triggerQuickReaction(post, rx)}
                              className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md border border-white/15 hover:border-[#FFD166]/60 text-[11px] font-bold text-white/95 whitespace-nowrap shrink-0 active:scale-95 transition-all cursor-pointer"
                            >
                              <span>{rx.emoji}</span>
                              <span>{isNe ? rx.labelNe : rx.labelEn}</span>
                              {rxCount > 0 && (
                                <span className="font-mono-num text-[#FFD166] ml-0.5">
                                  {rxCount}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'SoundDetail', soundId: resolveSoundId(post.soundTitle) })
                        }
                        className="flex-1 min-w-0 inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-xs text-white/95 hover:border-[#25F4EE] transition-colors cursor-pointer"
                      >
                        <Music size={13} className="text-[#25F4EE] shrink-0" />
                        <span className="truncate">
                          {post.soundTitle} — {post.soundArtist}
                        </span>
                      </button>

                      {(() => {
                        const isFemale = creator?.gender === 'female';
                        const quickGift = isFemale
                          ? GIFT_CATALOG.find((g) => g.id === 'g_rose') ?? GIFT_CATALOG[0]
                          : GIFT_CATALOG.find((g) => g.id === 'g_momo') ?? GIFT_CATALOG[0];
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              triggerNepaliFolkHaptic('gift_quick', preferences.hapticsEnabled);
                              sendGift({
                                gift: quickGift,
                                recipientName: post.creatorDisplayName,
                                recipientUsername: post.creatorUsername,
                                recipientGender: creator?.gender,
                                quantity: 1,
                              });
                            }}
                            title={formatT(t.feedAriaQuickSend, {
                              gift: `${quickGift.name} (${quickGift.coinCost} ${t.coins})`,
                            })}
                            className="shrink-0 inline-flex items-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#140F24]/85 backdrop-blur-md border border-[#FFD166]/45 text-xs font-bold text-[#FFD166] hover:border-[#FFD166] active:scale-95 transition-all cursor-pointer"
                          >
                            <span>{quickGift.emoji}</span>
                            <span className="font-mono-num">{quickGift.coinCost}🪙</span>
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={() => setActionsPost(post)}
                        aria-label="Video actions"
                        className="shrink-0 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/85 hover:text-[#25F4EE] active:scale-95 transition-all cursor-pointer"
                      >
                        <MoreHorizontal size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportTarget(`@${post.creatorUsername}`)}
                        aria-label={t.feedAriaReport}
                        title={t.feedAriaReport}
                        className="shrink-0 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/75 hover:text-[#EF4444] active:scale-95 transition-all cursor-pointer"
                      >
                        <Flag size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Smooth Live Video Progress Bar */}
                  {isActive && (
                    <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/15 z-30 pointer-events-none">
                      <div
                        className="h-full bg-gradient-to-r from-[#F23868] via-[#FF7B54] to-[#25F4EE] transition-all duration-150"
                        style={{ width: `${videoProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Nepali Companion & Long-Watch Rail */}
      {activeSpotlightCreator && (
        <aside
          aria-label={t.feedCreatorSpotlight}
          onMouseEnter={() => setIsSpotlightPaused(true)}
          onMouseLeave={() => setIsSpotlightPaused(false)}
          className="hidden lg:flex flex-col w-[330px] xl:w-[370px] max-h-[calc(100%-16px)] shrink-0 rounded-3xl tiknp-surface-1 glass-3d p-4 space-y-3.5 overflow-y-auto no-scrollbar"
        >
          {/* Nepali Local Date & Time-of-Day Greeting + Session Watch Progress */}
          <div className="p-3.5 rounded-2xl tiknp-surface-2 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display text-sm font-extrabold text-[var(--text-primary)] truncate">
                  {nepaliTimeContext.greeting}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate">
                  {bsDateLabel} · {nepaliTimeContext.moodLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAutoAdvance((v) => !v)}
                className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  autoAdvance
                    ? 'bg-[#25F4EE] text-[#090612]'
                    : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                }`}
              >
                <FastForward size={12} />
                {autoAdvance ? t.feedAutoNextOn : t.feedAutoNextOff}
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  {t.feedWatchGoalLabel} · {formatT(t.feedWatchedCount, { count: watchedReelIds.length })}
                </span>
                <span className="font-mono-num text-[#FFD166] font-bold">
                  {Math.floor(sessionWatchSec / 60)}m {String(sessionWatchSec % 60).padStart(2, '0')}s /{' '}
                  {wellbeing.dailyGoalMin}m
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#25F4EE] via-[#FFD166] to-[#F23868] transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        6,
                        Math.round(
                          ((wellbeing.todayUsageMin * 60 + sessionWatchSec) /
                            Math.max(60, wellbeing.dailyGoalMin * 60)) *
                            100
                        )
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Upcoming Cultural Holiday Preview Strip (1-click opens Nepali Festive Events) */}
            {nextUpcomingFestival && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', preferences.hapticsEnabled);
                  setRailTab('festivals');
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#5E1328]/45 border border-[#EAB308]/40 hover:border-[#EAB308] flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#FEF6E4] truncate">
                    {t.festiveModuleTitle} ·{' '}
                    <span className="text-[#EAB308]">
                      {isNe ? nextUpcomingFestival.nameNe : nextUpcomingFestival.nameEn}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#DEC3A8] font-mono-num truncate">
                    {isNe
                      ? `${nextUpcomingFestival.bsDateFormattedNe} · ${toNepaliDigits(nextUpcomingFestival.daysUntil)} दिन`
                      : `${nextUpcomingFestival.bsDateFormattedEn} · ${formatT(t.festiveInDays, { days: nextUpcomingFestival.daysUntil })}`}
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#EAB308] shrink-0">
                  {t.feedFestivalsTab} →
                </span>
              </button>
            )}
          </div>

          {/* Nepal 7-Province Quick Filter Strip */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] px-0.5">
              <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <MapPin size={12} className="text-[#F23868]" /> {t.feedProvinceFilterLabel}
              </span>
              {selectedRegion !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRegion('all');
                    setActiveIndex(0);
                  }}
                  className="text-[11px] font-bold text-[#25F4EE] hover:underline cursor-pointer"
                >
                  {t.all}
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {NEPAL_FEED_REGIONS.map((reg) => {
                const active = selectedRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap', preferences.hapticsEnabled);
                      setSelectedRegion(reg.id);
                      setActiveIndex(0);
                    }}
                    className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#F23868] text-white'
                        : 'bg-[var(--surface-2)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isNe ? reg.labelNe : reg.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rail Companion Switcher: Up Next Queue vs Creator Spotlight vs Nepali Festive Events */}
          <TikNpTabs
            activeId={railTab}
            onChange={(id) => setRailTab(id as 'upNext' | 'spotlight' | 'festivals')}
            className="grid grid-cols-3"
            tabs={[
              {
                id: 'upNext',
                label: t.feedUpNextTab,
                badge: upNextPosts.length,
                icon: <ListVideo size={13} />,
              },
              {
                id: 'spotlight',
                label: t.feedSpotlightTab,
                icon: <Users size={13} />,
              },
              {
                id: 'festivals',
                label: t.feedFestivalsTab,
                icon: <Calendar size={13} />,
              },
            ]}
          />

          {railTab === 'festivals' ? (
            <NepaliFestiveEventsModule onNavigate={onNavigate} />
          ) : railTab === 'upNext' ? (
            <div className="space-y-2.5">
              {upNextPosts.length === 0 ? (
                <div className="p-5 rounded-2xl tiknp-surface-2 text-center space-y-2">
                  <p className="text-xs text-[var(--text-secondary)]">{t.feedUpNextEmpty}</p>
                  {posts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => scrollToIndex(0)}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
                    >
                      {t.feedBrowseForYou}
                    </button>
                  )}
                </div>
              ) : (
                upNextPosts.map((nextPost, offset) => {
                  const targetIdx = activeIndex + 1 + offset;
                  return (
                    <button
                      key={nextPost.id}
                      type="button"
                      onClick={() => scrollToIndex(targetIdx)}
                      className="w-full p-2.5 rounded-2xl tiknp-surface-2 hover:border-[#25F4EE]/60 flex items-center gap-3 text-left cursor-pointer transition-colors group"
                    >
                      <div className="relative w-14 h-20 rounded-xl overflow-hidden bg-black shrink-0 border border-[var(--border-color)]">
                        <img
                          src={getGenreCoverUrl(nextPost.genreKey)}
                          alt={nextPost.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1 right-1 px-1 py-0.2 rounded bg-black/75 text-[9px] font-mono-num font-bold text-white">
                          {nextPost.durationSec}s
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs font-bold text-[var(--text-primary)] line-clamp-2 leading-snug">
                          {nextPost.caption}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          @{nextPost.creatorUsername} · {nextPost.soundTitle}
                        </div>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] group-hover:border-[#25F4EE] flex items-center justify-center text-[#25F4EE] shrink-0">
                        <Play size={12} fill="currentColor" />
                      </span>
                    </button>
                  );
                })
              )}
              <button
                type="button"
                onClick={() => onNavigate({ name: 'Discover' })}
                className="w-full min-h-[40px] py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border-color)] hover:border-[#25F4EE] text-xs font-bold text-[#25F4EE] cursor-pointer transition-colors"
              >
                {t.feedSpotlightExploreAll}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-extrabold text-[var(--text-primary)] truncate">
                    {t.feedCreatorSpotlight}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {t.feedCreatorSpotlightSub}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => stepSpotlight(-1)}
                    aria-label={t.feedSpotlightPrev}
                    className="w-10 h-10 rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] hover:border-[var(--secondary-accent)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSpotlight(1)}
                    aria-label={t.feedSpotlightNext}
                    className="w-10 h-10 rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] hover:border-[var(--secondary-accent)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={isInitialLoading || isRefreshing ? 'spotlight-skeleton' : activeSpotlightCreator.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, x: -14 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                >
                  <CreatorCard
                    creator={activeSpotlightCreator}
                    variant="card"
                    isLoading={isInitialLoading || isRefreshing}
                    subtitleReason={t.feedSpotlightTrending}
                    onOpenProfile={() =>
                      onNavigate({ name: 'UserProfile', creatorId: activeSpotlightCreator.id })
                    }
                    onToggleFollow={toggleFollow}
                  />
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
                  {spotlightCreators.map((c, idx) => {
                    const active = idx === spotlightIndex % spotlightCreators.length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSpotlightIndex(idx)}
                        aria-label={c.displayName}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          active
                            ? 'w-6 bg-[#F23868]'
                            : 'w-2 bg-[var(--border-color)] hover:bg-[var(--text-secondary)]'
                        }`}
                      />
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'Discover' })}
                  className="text-xs font-bold text-[#25F4EE] hover:underline whitespace-nowrap cursor-pointer"
                >
                  {t.feedSpotlightExploreAll}
                </button>
              </div>
            </div>
          )}
        </aside>
      )}
      </div>

      {/* Sheets */}
      <CommentsBottomSheet post={commentsPost} onClose={() => setCommentsPost(null)} />
      <SendCoinsBottomSheet
        open={Boolean(giftPost)}
        recipientName={giftPost?.creatorDisplayName ?? ''}
        recipientUsername={giftPost?.creatorUsername ?? ''}
        recipientGender={giftPost ? creatorsById[giftPost.creatorId]?.gender : undefined}
        defaultTier="short_feed"
        onClose={() => setGiftPost(null)}
        onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
      />
      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />
      <ReportBottomSheet
        open={Boolean(reportTarget)}
        targetLabel={reportTarget ?? ''}
        onClose={() => setReportTarget(null)}
      />

      {/* Video Options Sheet (Duet, Playlist, Repost, Why Seeing This, Not Interested) */}
      {actionsPost && (
        <div
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setActionsPost(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl tiknp-surface-5 p-4 space-y-2 gift-pop-3d"
          >
            <div className="text-xs font-extrabold text-[var(--text-secondary)] px-2 pb-1 truncate">
              @{actionsPost.creatorUsername} · {actionsPost.caption}
            </div>

            <button
              type="button"
              onClick={() => {
                const target = actionsPost;
                setActionsPost(null);
                onNavigate({ name: 'Create', initialMode: 'duet', duetSourcePostId: target.id });
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] hover:border-[#B388FF] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              <Users size={15} className="text-[#B388FF]" /> {t.duetModeLabel}
            </button>

            <button
              type="button"
              onClick={() => {
                const target = actionsPost;
                setActionsPost(null);
                setPlaylistPost(target);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              <ListVideo size={15} className="text-[#25F4EE]" /> {t.playlistsAddBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                const active = toggleRepost(actionsPost.id);
                showMessage(active ? t.feedRepostedLabel : 'Removed repost');
                setActionsPost(null);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              <Repeat2 size={15} className={repostedPostIds.includes(actionsPost.id) ? 'text-[#22C55E]' : 'text-[var(--text-secondary)]'} />
              {repostedPostIds.includes(actionsPost.id) ? t.feedRepostedLabel : t.feedRepostBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                const target = actionsPost;
                setActionsPost(null);
                setWhyPost(target);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              <Info size={15} className="text-[#FFD166]" /> {t.feedWhySeeingThis}
            </button>

            <button
              type="button"
              onClick={() => {
                setActionsPost(null);
                setShowManageTopics(true);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold cursor-pointer"
            >
              <Sliders size={15} className="text-[#25F4EE]" /> {t.feedManageTopicsTitle}
            </button>

            <button
              type="button"
              onClick={() => {
                markNotInterested(actionsPost.id);
                showMessage('We will show fewer clips like this');
                setActionsPost(null);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/35 text-[#EF4444] text-xs font-bold cursor-pointer"
            >
              <EyeOff size={15} /> {t.feedNotInterested}
            </button>
          </div>
        </div>
      )}

      <AddToPlaylistModal post={playlistPost} onClose={() => setPlaylistPost(null)} />
      <WhySeeingThisModal
        post={whyPost}
        onClose={() => setWhyPost(null)}
        onOpenManage={() => setShowManageTopics(true)}
      />
      <FeedPersonalizationModal
        open={showManageTopics}
        onClose={() => setShowManageTopics(false)}
      />
    </div>
  );
};
