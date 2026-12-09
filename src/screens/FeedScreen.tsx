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
  MessageCircle,
  MoreHorizontal,
  Music,
  Play,
  Plus,
  Radio,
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
import { CreatorQuickViewModal } from '../components/CreatorQuickViewModal';

export const FeedScreen: React.FC<{
  initialPostId?: string;
  onNavigate: (route: AppRoute) => void;
}> = ({ initialPostId, onNavigate }) => {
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
  const [quickViewCreatorId, setQuickViewCreatorId] = useState<string | null>(null);

  // Pull-to-refresh & skeleton state
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullOffset, setPullOffset] = useState(0);
  const touchStartYRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialPostId) {
      setIsInitialLoading(false);
      setFeedTab('forYou');
      return;
    }
    const timer = window.setTimeout(() => setIsInitialLoading(false), 320);
    return () => {
      window.clearTimeout(timer);
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, [initialPostId]);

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

  const effectivePosts = useMemo(() => {
    if (!initialPostId) return posts;
    const requestedPost =
      posts.find((p) => p.id === initialPostId) ??
      state.posts.find((p) => p.id === initialPostId && !p.isDraft);
    if (!requestedPost) return posts;
    return [requestedPost, ...posts.filter((p) => p.id !== initialPostId)];
  }, [initialPostId, posts, state.posts]);

  const feedSlides = useMemo<
    Array<{ kind: 'video'; post: VideoPost } | { kind: 'pk'; session: LiveSession }>
  >(() => {
    if (effectivePosts.length === 0) {
      return activePkSessions.map((session) => ({ kind: 'pk' as const, session }));
    }
    const result: Array<
      { kind: 'video'; post: VideoPost } | { kind: 'pk'; session: LiveSession }
    > = [];
    let pkCursor = 0;
    effectivePosts.forEach((post, idx) => {
      result.push({ kind: 'video', post });
      if (pkCursor < activePkSessions.length && (idx + 1) % 3 === 0) {
        result.push({ kind: 'pk', session: activePkSessions[pkCursor] });
        pkCursor += 1;
      }
    });
    while (pkCursor < activePkSessions.length) {
      result.push({ kind: 'pk', session: activePkSessions[pkCursor] });
      pkCursor += 1;
    }
    return result;
  }, [effectivePosts, activePkSessions]);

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

  const scrollToIndex = (nextIdx: number, behavior: ScrollBehavior = 'smooth') => {
    const el = containerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(feedSlides.length - 1, nextIdx));
    el.scrollTo({ top: clamped * el.clientHeight, behavior });
    setActiveIndex(clamped);
    setVideoProgress(0);
  };

  useEffect(() => {
    if (!initialPostId || isInitialLoading) return;
    const targetIdx = feedSlides.findIndex(
      (sl) => sl.kind === 'video' && sl.post.id === initialPostId
    );
    if (targetIdx < 0) return;
    setActiveIndex(targetIdx);
    setVideoProgress(0);
    const rafId = window.requestAnimationFrame(() => {
      const el = containerRef.current;
      if (el) {
        el.scrollTo({ top: targetIdx * el.clientHeight, behavior: 'auto' });
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [initialPostId, isInitialLoading, feedSlides]);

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
    <div className="relative w-full h-full bg-[var(--bg-primary)] flex flex-col overflow-hidden">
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

        {/* Centered Top Overlay Header (clean For You | Following | LIVE switcher) */}
        {!isPkSlideActive && (
        <div className="absolute top-0 inset-x-0 z-[var(--z-drawer)] flex items-center justify-center px-3 pt-[max(10px,env(safe-area-inset-top))] pb-3.5 bg-gradient-to-b from-black/55 via-black/18 to-transparent pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-full feed-glass-pill min-w-0 max-w-full overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setFeedTab('forYou');
                setActiveIndex(0);
              }}
              className={`px-3 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                feedTab === 'forYou' ? 'bg-white text-[#090612]' : 'text-white/80 hover:text-white'
              }`}
            >
              {t.forYou}
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedTab('following');
                setActiveIndex(0);
              }}
              className={`px-3 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                feedTab === 'following' ? 'bg-white text-[#090612]' : 'text-white/80 hover:text-white'
              }`}
            >
              {t.following}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'LiveFeed' })}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#F23868]/90 text-white text-[10px] sm:text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Radio size={10} />
              <span>{t.live}</span>
              {liveActiveCount > 0 && (
                <span className="font-mono-num text-[10px] opacity-90">{liveActiveCount}</span>
              )}
            </button>
          </div>
        </div>
        )}

        {/* Offline Banner */}
        {!isOnline && (
          <div className="absolute top-16 inset-x-4 z-[var(--z-fx)] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F59E0B]/90 text-[#090612] text-[11px] font-bold shadow-lg">
            <WifiOff size={13} />
            <span>{t.feedCachedNotice}</span>
          </div>
        )}

        {/* Snap-Scroll Reel Viewport */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-full h-full overflow-y-auto snap-y snap-mandatory no-scrollbar"
        >
          {isInitialLoading ? (
            <div className="w-full h-full flex items-center justify-center bg-black p-6">
              <div className="w-full h-full rounded-3xl skeleton-3d" />
            </div>
          ) : feedSlides.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center p-6 bg-[var(--bg-primary)]">
              <TikNpEmptyState
                title={t.feedNoFollowingTitle}
                subtitle={t.feedNoFollowingDesc}
                actionLabel={
                  feedPersonalization.notInterestedPostIds.length > 0
                    ? t.feedRestoreHidden
                    : t.feedExploreForYou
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
            feedSlides.map((slide, idx) => {
              if (slide.kind === 'pk') {
                return (
                  <ShortFeedPkBattleCard
                    key={`pk-${slide.session.id}`}
                    session={slide.session}
                    isActive={idx === activeIndex}
                    creatorsById={creatorsById}
                    supporters={getSupporters(slide.session.id)}
                    onDismiss={() => setDismissedPkIds((prev) => [...prev, slide.session.id])}
                    onEnterLiveRoom={(sessionId) => onNavigate({ name: 'LiveRoom', sessionId })}
                    onOpenCreator={(creatorId) => onNavigate({ name: 'UserProfile', creatorId })}
                    onToggleFollow={toggleFollow}
                    onOpenGiftSheet={(session, side) => setPkGiftTarget({ session, side })}
                    onCheerSide={(session, side) => boostPkScore(session.id, side, 1)}
                    onShareBattle={(session) =>
                      setShareTarget({
                        kind: 'live',
                        id: session.id,
                        title: session.title,
                        subtitle: `@${session.hostUsername} LIVE PK`,
                        shareUrl: `https://tiknp.np/live/${session.id}`,
                      })
                    }
                    soundEnabled={preferences.soundEffectsEnabled}
                  />
                );
              }

              const post = slide.post;
              const creator = creatorsById[post.creatorId];
              const isFollowing = Boolean(creator?.isFollowing);
              const isExpanded = Boolean(expandedCaptions[post.id]);
              const duetMeta = duetMetaByPostId[post.id];
              const carouselMeta = carouselMetaByPostId[post.id];
              const carouselIdx = carouselIndices[post.id] ?? 0;

              return (
                <div
                  key={post.id}
                  className="relative w-full h-full snap-start shrink-0 bg-black overflow-hidden"
                >
                  {carouselMeta && carouselMeta.slides.length > 0 ? (
                    <div className="relative w-full h-full">
                      <img
                        src={
                          carouselMeta.slides[carouselIdx]?.imageUrl ||
                          getGenreCoverUrl(post.genreKey)
                        }
                        alt={post.caption}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-20 inset-x-4 z-[var(--z-fx)] flex gap-1">
                        {carouselMeta.slides.map((s, sIdx) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() =>
                              setCarouselIndices((prev) => ({ ...prev, [post.id]: sIdx }))
                            }
                            aria-label={`Slide ${sIdx + 1}`}
                            className={`h-1 flex-1 rounded-full cursor-pointer ${
                              sIdx === carouselIdx ? 'bg-white' : 'bg-white/35'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <TikNpVideoPlayer
                      videoUri={post.videoUri}
                      genreKey={post.genreKey}
                      isActive={idx === activeIndex}
                      isMuted={isMuted}
                      onToggleMute={() => setIsMuted((m) => !m)}
                      onDoubleTapLike={() => {
                        if (!post.isLiked) toggleLike(post.id);
                        triggerHaptic('tap', preferences.hapticsEnabled);
                      }}
                      onProgress={(pct) => {
                        if (idx === activeIndex) setVideoProgress(pct);
                      }}
                      autoAdvance={autoAdvance}
                      onEnded={() => scrollToIndex(idx + 1)}
                      playbackRate={playbackSpeed}
                      onCycleSpeed={cyclePlaybackSpeed}
                      muteClassName="top-[64px] left-3 flex-col !items-start"
                      filterPreset={post.filterPreset}
                      textOverlay={post.textOverlay}
                      unmuteHint={t.feedTapUnmute}
                    />
                  )}

                  {/* Right Vertical Action Rail (responsive proportions, cleanly anchored above bottom bar) */}
                  <div className="absolute right-2 sm:right-3 top-[56px] bottom-3.5 z-[var(--z-controls)] flex flex-col items-center justify-end gap-2 sm:gap-2.5 md:gap-3 text-white max-h-[calc(100%-70px)] overflow-y-auto no-scrollbar py-1 pr-1">
                    <div className="relative flex flex-col items-center shrink-0">
                      <CreatorAvatar
                        displayName={post.creatorDisplayName}
                        size={40}
                        isLive={creator?.isLiveNow}
                        onClick={() => setQuickViewCreatorId(post.creatorId)}
                      />
                      {post.creatorId !== MY_USER_ID && !isFollowing && (
                        <button
                          type="button"
                          onClick={() => toggleFollow(post.creatorId)}
                          aria-label={formatT(t.feedAriaFollowCreator, {
                            name: post.creatorDisplayName,
                          })}
                          className="-mt-2.5 w-5 h-5 rounded-full bg-gradient-to-r from-[#25F4EE] to-[#F23868] text-white flex items-center justify-center border border-white/60 shadow-[0_2px_8px_rgba(37,244,238,0.4)] cursor-pointer hover:scale-110 transition-transform"
                        >
                          <Plus size={12} strokeWidth={3} />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        toggleLike(post.id);
                        triggerHaptic('tap', preferences.hapticsEnabled);
                      }}
                      aria-label={t.feedLike}
                      className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform shrink-0 min-w-[44px]"
                    >
                      <span className={`w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full feed-glass-pill flex items-center justify-center ${post.isLiked ? 'bg-gradient-to-br from-[#F23868]/30 to-[#FF7B54]/30 border border-[#F23868]/50' : ''}`}>
                        <Heart
                          size={19}
                          className={post.isLiked ? 'text-[#F23868]' : 'text-white'}
                          fill={post.isLiked ? '#F23868' : 'none'}
                        />
                      </span>
                      <span className={`text-[10px] sm:text-[11px] font-mono-num font-bold feed-text-shadow ${post.isLiked ? 'text-[#F23868]' : ''}`}>
                        {formatCompactCount(post.likesCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCommentsPost(post)}
                      aria-label={t.feedComment}
                      className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform shrink-0 min-w-[44px]"
                    >
                      <span className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full feed-glass-pill flex items-center justify-center border border-[#25F4EE]/30">
                        <MessageCircle size={18} className="text-[#25F4EE]" />
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-mono-num font-bold feed-text-shadow text-[#25F4EE]">
                        {formatCompactCount(post.commentsCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleSave(post.id)}
                      aria-label={post.isSaved ? t.feedSaved : t.feedSave}
                      className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform shrink-0 min-w-[44px]"
                    >
                      <span className={`w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full feed-glass-pill flex items-center justify-center ${post.isSaved ? 'bg-gradient-to-br from-[#B388FF]/30 to-[#9B5DE5]/30 border border-[#B388FF]/50' : ''}`}>
                        <Bookmark
                          size={18}
                          className={post.isSaved ? 'text-[#B388FF]' : 'text-white'}
                          fill={post.isSaved ? '#B388FF' : 'none'}
                        />
                      </span>
                      <span className={`text-[10px] sm:text-[11px] font-mono-num font-bold feed-text-shadow ${post.isSaved ? 'text-[#B388FF]' : ''}`}>
                        {formatCompactCount(post.savesCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setGiftPost(post)}
                      aria-label={t.feedSendGift}
                      className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform shrink-0 min-w-[44px]"
                    >
                      <span className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full feed-glass-pill border border-[#FFD166]/60 flex items-center justify-center bg-gradient-to-br from-[#FFD166]/20 to-[#FF7B54]/20 text-[#FFD166] shadow-[0_0_12px_rgba(255,209,102,0.3)]">
                        <Gift size={18} />
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-bold feed-text-shadow text-[#FFD166]">{t.feedSendGift}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openShareModal(post)}
                      aria-label={t.feedShare}
                      className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform shrink-0 min-w-[44px]"
                    >
                      <span className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full feed-glass-pill flex items-center justify-center border border-[#38BDF8]/30">
                        <Share2 size={17} className="text-[#38BDF8]" />
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-mono-num font-bold feed-text-shadow text-[#38BDF8]">
                        {formatCompactCount(post.sharesCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ name: 'SoundDetail', soundId: resolveSoundId(post.soundTitle) })
                      }
                      aria-label={t.feedUseSound}
                      className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full bg-gradient-to-br from-[#1f1735] to-[#090612] border border-[#25F4EE]/40 flex items-center justify-center animate-spin cursor-pointer shrink-0 shadow-[0_0_12px_rgba(37,244,238,0.3)]"
                      style={{ animationDuration: '6s' }}
                    >
                      <Disc3 size={17} className="text-[#25F4EE]" />
                    </button>
                  </div>

                  {/* Bottom-Left Creator & Caption Overlay */}
                  <div className="absolute left-3.5 right-16 bottom-3.5 z-[var(--z-controls)] text-white space-y-1.5 pointer-events-auto">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setActionsPost(post)}
                        aria-label={t.feedMoreMenu}
                        className="w-7 h-7 rounded-full feed-glass-pill flex items-center justify-center cursor-pointer shrink-0 active:scale-90 transition-transform"
                      >
                        <MoreHorizontal size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ name: 'UserProfile', creatorId: post.creatorId })}
                        className="inline-flex items-center gap-1.5 font-display font-extrabold text-sm feed-text-shadow cursor-pointer"
                      >
                        <span>@{post.creatorUsername}</span>
                        {post.creatorVerified && <VerifiedBadge size={14} />}
                      </button>
                      {creator?.isLiveNow && <LivePulseBadge />}
                      {duetMeta && (
                        <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
                          {duetMeta.layout} @{duetMeta.sourceCreatorUsername}
                        </span>
                      )}
                      {post.creatorId === MY_USER_ID && (
                        <button
                          type="button"
                          onClick={() => onNavigate({ name: 'Create', editPostId: post.id })}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-bold cursor-pointer"
                        >
                          <Edit3 size={10} /> {t.editVideoBtn}
                        </button>
                      )}
                    </div>

                    <div className="text-xs leading-relaxed feed-text-shadow">
                      <p className={isExpanded ? '' : 'line-clamp-2'}>{post.caption}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                        {post.hashtags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onNavigate({ name: 'HashtagDetail', tag })}
                            className="font-bold text-[#25F4EE] hover:underline cursor-pointer"
                          >
                            {tag}
                          </button>
                        ))}
                        {post.caption.length > 72 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCaptions((prev) => ({
                                ...prev,
                                [post.id]: !isExpanded,
                              }))
                            }
                            className="text-white/75 font-bold cursor-pointer"
                          >
                            {isExpanded ? t.feedPkLessBtn : t.feedPkMoreBtn}
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ name: 'SoundDetail', soundId: resolveSoundId(post.soundTitle) })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full feed-glass-pill text-[11px] font-semibold max-w-full cursor-pointer"
                    >
                      <Music size={12} className="text-[#25F4EE] shrink-0" />
                      <span className="truncate">
                        {post.soundTitle} — {post.soundArtist}
                      </span>
                    </button>
                  </div>

                  {/* Video Playback Progress Bar (sits flush on top of the mobile nav dock) */}
                  {idx === activeIndex && (
                    <div className="absolute bottom-[calc(62px+env(safe-area-inset-bottom))] md:bottom-0 inset-x-0 h-0.5 bg-white/20 z-[var(--z-controls)]">
                      <div
                        className="h-full bg-gradient-to-r from-[#F23868] to-[#25F4EE] transition-[width] duration-150"
                        style={{ width: `${videoProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
        </div>

        {/* Desktop Companion Up-Next & Controls Panel */}
        <div className="hidden lg:flex flex-col w-72 xl:w-80 h-[calc(100%-24px)] rounded-3xl lg-primary p-4 space-y-4 overflow-y-auto shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollToIndex(activeIndex - 1)}
                disabled={activeIndex <= 0}
                aria-label={t.feedAriaPrev}
                className="w-9 h-9 rounded-full lg-floating flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronUp size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeIndex + 1)}
                disabled={activeIndex >= feedSlides.length - 1}
                aria-label={t.feedAriaNext}
                className="w-9 h-9 rounded-full lg-floating flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronDown size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAutoAdvance((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                autoAdvance
                  ? 'bg-[#25F4EE]/20 border border-[#25F4EE]/50 text-[#25F4EE]'
                  : 'lg-floating text-[var(--text-secondary)]'
              }`}
            >
              <FastForward size={12} />
              <span>{autoAdvance ? t.feedAutoNextOn : t.feedAutoNextOff}</span>
            </button>
          </div>

          {firstPkSlideIndex >= 0 && (
            <button
              type="button"
              onClick={() => scrollToIndex(firstPkSlideIndex)}
              className="w-full p-2.5 rounded-2xl bg-gradient-to-r from-[#F23868]/20 to-[#25F4EE]/15 border border-[#F23868]/45 flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Swords size={14} className="text-[#F23868] shrink-0" />
                <span className="truncate">{t.livePkArena}</span>
              </span>
              <span className="text-[10px] font-extrabold text-[#25F4EE] shrink-0">
                {t.feedJumpToReel}
              </span>
            </button>
          )}

          {currentSlide?.kind === 'video' && (
            <button
              type="button"
              onClick={() => {
                const chiyaGift = GIFT_CATALOG[0];
                if (chiyaGift) {
                  sendGift({
                    gift: chiyaGift,
                    recipientName: currentSlide.post.creatorDisplayName,
                    recipientUsername: currentSlide.post.creatorUsername,
                    quantity: 1,
                  });
                }
              }}
              className="w-full p-2.5 rounded-2xl lg-crystal flex items-center justify-between gap-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <span>{GIFT_CATALOG[0]?.emoji ?? '☕'}</span>
                <span className="truncate">
                  {formatT(t.feedAriaQuickSend, {
                    gift: GIFT_CATALOG[0]?.name ?? 'Himalayan Chiya',
                  })}
                </span>
              </span>
              <span className="font-mono-num text-[11px] text-[#FFD166] shrink-0">
                {GIFT_CATALOG[0]?.coinCost ?? 1} {t.coins}
              </span>
            </button>
          )}

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
              <Clock size={12} className="text-[#25F4EE]" /> {t.feedUpNextTab}
            </div>
            {upNextPosts.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">{t.feedUpNextEmpty}</p>
            ) : (
              <div className="space-y-2">
                {upNextPosts.map((p) => {
                  const slideIdx = feedSlides.findIndex(
                    (sl) => sl.kind === 'video' && sl.post.id === p.id
                  );
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => slideIdx >= 0 && scrollToIndex(slideIdx)}
                      className="w-full p-2 rounded-2xl lg-floating flex items-center gap-2.5 text-left hover:border-[#25F4EE]/60 cursor-pointer"
                    >
                      <img
                        src={getGenreCoverUrl(p.genreKey)}
                        alt={p.caption}
                        className="w-11 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          @{p.creatorUsername}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                          {p.caption}
                        </div>
                      </div>
                      <Play size={13} className="text-[#25F4EE] shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feed Modals & Bottom Sheets */}
      <CommentsBottomSheet post={commentsPost} onClose={() => setCommentsPost(null)} />

      <SendCoinsBottomSheet
        open={Boolean(giftPost || pkGiftTarget)}
        recipientName={
          pkGiftTarget
            ? pkGiftTarget.session.hostName
            : giftPost?.creatorDisplayName ?? ''
        }
        recipientUsername={
          pkGiftTarget
            ? pkGiftTarget.session.hostUsername
            : giftPost?.creatorUsername ?? ''
        }
        liveSessionId={pkGiftTarget?.session.id}
        defaultTier={pkGiftTarget ? 'live_premium' : 'short_feed'}
        pkSide={pkGiftTarget?.side}
        pkOpponentName={pkGiftTarget?.session.pkBattle?.opponentName}
        pkOpponentUsername={pkGiftTarget?.session.pkBattle?.opponentUsername}
        onClose={() => {
          setGiftPost(null);
          setPkGiftTarget(null);
        }}
        onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
      />

      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />

      <ReportBottomSheet
        open={Boolean(reportTarget)}
        targetLabel={reportTarget ?? ''}
        onClose={() => setReportTarget(null)}
      />

      {actionsPost && (
        <div
          className="fixed inset-0 z-[var(--z-modal-base)] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setActionsPost(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl lg-frosted p-4 space-y-2 gift-pop-3d"
          >
            <div className="flex items-center justify-between pb-1">
              <span className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                @{actionsPost.creatorUsername}
              </span>
              <button
                type="button"
                onClick={() => setActionsPost(null)}
                className="text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {t.close}
              </button>
            </div>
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

      <CreatorQuickViewModal
        creator={quickViewCreatorId ? creatorsById[quickViewCreatorId] ?? null : null}
        posts={state.posts}
        onClose={() => setQuickViewCreatorId(null)}
        onOpenFullProfile={(creatorId) => {
          setQuickViewCreatorId(null);
          onNavigate({ name: 'UserProfile', creatorId });
        }}
      />
    </div>
  );
};

