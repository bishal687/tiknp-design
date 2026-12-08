import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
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
  Menu,
  MessageCircle,
  MoreHorizontal,
  Music,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Share2,
  Sliders,
  Swords,
  WifiOff,
} from 'lucide-react';
import { AppRoute, LiveSession, VideoPost } from '../types/tiknp';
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
  Coin3DBadge,
  CreatorAvatar,
  LivePulseBadge,
  TikNpEmptyState,
  TikNpVideoPlayer,
  VerifiedBadge,
} from '../components/CommonComponents';
import {
  CommentsBottomSheet,
  ReportBottomSheet,
  SendCoinsBottomSheet,
} from '../components/ModalsAndSheets';
import { ShareSheetModal, ShareTargetPayload } from '../components/ShareSheetModal';
import { AddToPlaylistModal } from '../components/PlaylistSuite';
import {
  FeedPersonalizationModal,
  WhySeeingThisModal,
} from '../components/SafetyWellbeingAndEconomySuite';
import { ShortFeedPkBattleCard } from '../components/ShortFeedPkBattleCard';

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
    getSupporters,
    boostPkScore,
    showMessage,
  } = useTikNp();

  const isOnline = useOnlineStatus();
  const { t } = useTikNpI18n();

  const {
    feedPersonalization,
    markNotInterested,
    restoreHiddenPosts,
    duetMetaByPostId,
    carouselMetaByPostId,
  } = useFrontendGaps();

  const [feedTab, setFeedTab] = useState<'forYou' | 'following'>('forYou');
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

  const [expandedCaptions, setExpandedCaptions] = useState<Record<string, boolean>>({});
  const [commentsPost, setCommentsPost] = useState<VideoPost | null>(null);
  const [giftPost, setGiftPost] = useState<VideoPost | null>(null);
  const [pkGiftTarget, setPkGiftTarget] = useState<{
    session: LiveSession;
    side: 'host' | 'opponent';
  } | null>(null);
  const [dismissedPkIds, setDismissedPkIds] = useState<string[]>([]);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [actionsPost, setActionsPost] = useState<VideoPost | null>(null);
  const [playlistPost, setPlaylistPost] = useState<VideoPost | null>(null);
  const [whyPost, setWhyPost] = useState<VideoPost | null>(null);
  const [showManageTopics, setShowManageTopics] = useState(false);
  const [carouselIndices, setCarouselIndices] = useState<Record<string, number>>({});

  // Pull-to-refresh & skeleton state
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullOffset, setPullOffset] = useState(0);
  const touchStartYRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsInitialLoading(false), 360);
    return () => {
      window.clearTimeout(timer);
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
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
        return true;
      });
  }, [
    rankedItems,
    feedPersonalization.notInterestedPostIds,
    feedPersonalization.mutedKeywords,
  ]);

  // Cache last 5 loaded videos locally for offline unstable connectivity
  useEffect(() => {
    if (isOnline && livePosts.length > 0) {
      cacheLatestVideos(livePosts);
    }
  }, [isOnline, livePosts]);

  const offlineCachedPosts = useMemo(() => getCachedOfflineVideos(), []);
  const posts = !isOnline && offlineCachedPosts.length > 0 ? offlineCachedPosts : livePosts;

  const activePkSessions = useMemo(
    () =>
      state.liveSessions.filter(
        (s) =>
          !s.isScheduled &&
          s.pkBattle?.isActive &&
          s.pkBattle.status === 'active' &&
          !dismissedPkIds.includes(s.id)
      ),
    [state.liveSessions, dismissedPkIds]
  );

  const feedSlides = useMemo<
    Array<{ kind: 'video'; post: VideoPost } | { kind: 'pk'; session: LiveSession }>
  >(() => {
    if (posts.length === 0) {
      return activePkSessions.map((session) => ({ kind: 'pk' as const, session }));
    }
    const result: Array<
      { kind: 'video'; post: VideoPost } | { kind: 'pk'; session: LiveSession }
    > = [];
    let pkCursor = 0;
    posts.forEach((post, idx) => {
      result.push({ kind: 'video', post });
      if (pkCursor < activePkSessions.length && (idx === 0 || (idx + 1) % 4 === 0)) {
        result.push({ kind: 'pk', session: activePkSessions[pkCursor] });
        pkCursor += 1;
      }
    });
    while (pkCursor < activePkSessions.length) {
      result.push({ kind: 'pk', session: activePkSessions[pkCursor] });
      pkCursor += 1;
    }
    return result;
  }, [posts, activePkSessions]);

  const currentSlide = feedSlides[activeIndex];
  const isPkSlideActive = currentSlide?.kind === 'pk';
  const firstPkSlideIndex = useMemo(
    () => feedSlides.findIndex((sl) => sl.kind === 'pk'),
    [feedSlides]
  );

  const liveActiveCount = useMemo(
    () => state.liveSessions.filter((s) => !s.isScheduled).length,
    [state.liveSessions]
  );

  const triggerPullRefresh = () => {
    if (isRefreshing) return;
    triggerHaptic('button3d', preferences.hapticsEnabled);
    setIsRefreshing(true);
    setPullOffset(56);
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      setIsRefreshing(false);
      setPullOffset(0);
      showMessage(isOnline ? t.feedForYouRefreshed : t.feedOfflineLoaded);
      refreshTimerRef.current = null;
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
    if (idx !== activeIndex && idx >= 0 && idx < feedSlides.length) {
      setActiveIndex(idx);
      setVideoProgress(0);
    }
  };

  const scrollToIndex = (nextIdx: number) => {
    const el = containerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(feedSlides.length - 1, nextIdx));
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
  }, [activeIndex, feedSlides.length]);

  const cyclePlaybackSpeed = () => {
    const speeds: (1 | 1.25 | 1.5 | 2)[] = [1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length];
    triggerHaptic('tap', preferences.hapticsEnabled);
    setPlaybackSpeed(next);
    showMessage(formatT(t.feedSpeedLabel, { speed: next }));
  };

  const upNextPosts = useMemo(
    () =>
      feedSlides
        .slice(activeIndex + 1)
        .filter((sl): sl is { kind: 'video'; post: VideoPost } => sl.kind === 'video')
        .map((sl) => sl.post)
        .slice(0, 5),
    [feedSlides, activeIndex]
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
      <div className="relative flex-1 min-h-0 w-full bg-black md:bg-transparent flex items-center justify-center lg:gap-5 lg:px-4 overflow-hidden">
        <div className="relative w-full max-w-[460px] lg:max-w-[420px] xl:max-w-[460px] h-full bg-black md:my-2 md:h-[calc(100%-16px)] md:rounded-3xl md:border md:border-[var(--border-color)] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)] shrink-0">
        {/* Pull-to-Refresh 3D Coin-Spin Indicator */}
        {(pullOffset > 6 || isRefreshing) && (
          <div
            className="absolute top-16 left-1/2 -translate-x-1/2 z-[var(--z-drawer)] flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-3d border border-[#FFD166]/60 bg-black/80 text-white text-[11px] font-bold shadow-xl transition-transform"
            style={{ transform: `translate(-50%, ${Math.min(20, pullOffset * 0.25)}px)` }}
          >
            <Coin3DBadge size={22} spin={true} />
            <span>{isRefreshing ? t.feedRefreshing : t.feedReleaseHint}</span>
          </div>
        )}

        {/* Top Overlay Header (hidden when fullscreen PK Battle viewer card is centered) */}
        {!isPkSlideActive && (
        <div className="absolute top-0 inset-x-0 z-[var(--z-controls)] flex items-center justify-between gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))] pb-4 bg-gradient-to-b from-black/32 via-black/10 to-transparent pointer-events-none">
<button
              type="button"
              onClick={() => {
                const target = actionsPost;
                setActionsPost(null);
                setPlaylistPost(target);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl lg-floating text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <ListVideo size={15} className="text-[#25F4EE]" /> {t.playlistsAddBtn}
            </button>

            <button
              type="button"
              onClick={() => {
                const target = actionsPost;
                setActionsPost(null);
                setWhyPost(target);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl lg-floating text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <Info size={15} className="text-[#FFD166]" /> {t.feedWhySeeingThis}
            </button>

            <button
              type="button"
              onClick={() => {
                setActionsPost(null);
                setShowManageTopics(true);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl lg-floating text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <Sliders size={15} className="text-[#25F4EE]" /> {t.feedManageTopicsTitle}
            </button>

            <button
              type="button"
              onClick={() => {
                const target = actionsPost;
                setActionsPost(null);
                setReportTarget(`@${target.creatorUsername}`);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl lg-floating text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <Flag size={15} className="text-[#F59E0B]" /> {t.feedAriaReport}
            </button>

            <button
              type="button"
              onClick={() => {
                markNotInterested(actionsPost.id);
                showMessage('We will show fewer clips like this');
                setActionsPost(null);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/35 text-[#EF4444] text-xs font-bold cursor-pointer"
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

