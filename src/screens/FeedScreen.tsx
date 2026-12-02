import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Clock,
  Disc3,
  Edit3,
  EyeOff,
  Flag,
  Gift,
  Heart,
  Info,
  ListVideo,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Music,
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
import { formatCompactCount, GIFT_CATALOG, MUSIC_TRACKS, MY_USER_ID } from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { useFrontendGaps } from '../context/FrontendGapsContext';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import {
  cacheLatestVideos,
  getCachedOfflineVideos,
  triggerHaptic,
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
import { StoriesTray } from '../components/StoriesSuite';
import { AddToPlaylistModal } from '../components/PlaylistSuite';
import {
  FeedPersonalizationModal,
  WhySeeingThisModal,
} from '../components/SafetyWellbeingAndEconomySuite';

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
  const { t } = useTikNpI18n();

  const {
    feedPersonalization,
    markNotInterested,
    restoreHiddenPosts,
    repostedPostIds,
    toggleRepost,
    duetMetaByPostId,
    carouselMetaByPostId,
  } = useFrontendGaps();

  const [feedTab, setFeedTab] = useState<'forYou' | 'following'>('forYou');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [expandedCaptions, setExpandedCaptions] = useState<Record<string, boolean>>({});
  const [commentsPost, setCommentsPost] = useState<VideoPost | null>(null);
  const [giftPost, setGiftPost] = useState<VideoPost | null>(null);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [showStoriesBar, setShowStoriesBar] = useState(false);
  const [actionsPost, setActionsPost] = useState<VideoPost | null>(null);
  const [playlistPost, setPlaylistPost] = useState<VideoPost | null>(null);
  const [whyPost, setWhyPost] = useState<VideoPost | null>(null);
  const [showManageTopics, setShowManageTopics] = useState(false);
  const [carouselIndices, setCarouselIndices] = useState<Record<string, number>>({});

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
  }, [rankedItems, feedPersonalization.notInterestedPostIds, feedPersonalization.mutedKeywords]);

  // Cache last 5 loaded videos locally for offline unstable connectivity
  useEffect(() => {
    if (isOnline && livePosts.length > 0) {
      cacheLatestVideos(livePosts);
    }
  }, [isOnline, livePosts]);

  const offlineCachedPosts = useMemo(() => getCachedOfflineVideos(), []);
  const posts = !isOnline && offlineCachedPosts.length > 0 ? offlineCachedPosts : livePosts;

  const creatorsById = useMemo(() => {
    const map: Record<string, (typeof state.creators)[number]> = {};
    for (const c of state.creators) map[c.id] = c;
    return map;
  }, [state.creators]);

  const liveActiveCount = useMemo(
    () => state.liveSessions.filter((s) => !s.isScheduled).length,
    [state.liveSessions]
  );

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
    <div className="relative w-full h-full bg-black flex justify-center overflow-hidden pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0">
      <div className="relative w-full max-w-[460px] h-full bg-black md:my-2 md:h-[calc(100%-16px)] md:rounded-3xl md:border md:border-[var(--border-color)] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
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
              onClick={() => setShowStoriesBar((s) => !s)}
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

        {/* Collapsible Compact Stories Tray */}
        {showStoriesBar && (
          <div className="absolute top-[60px] inset-x-3 z-30 p-2.5 rounded-2xl bg-black/80 backdrop-blur-lg border border-white/15 shadow-2xl">
            <StoriesTray compact />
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
                        triggerHaptic('gift', preferences.hapticsEnabled);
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
                              triggerHaptic('gift', preferences.hapticsEnabled);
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
