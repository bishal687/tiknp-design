import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Flag,
  Gift,
  Heart,
  Menu,
  MessageCircle,
  Music,
  Plus,
  Radio,
  Search,
  Share2,
} from 'lucide-react';
import { AppRoute, VideoPost } from '../types/tiknp';
import { formatCompactCount, GIFT_CATALOG, MUSIC_TRACKS, MY_USER_ID } from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import {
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

export const FeedScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onOpenMoreMenu: () => void;
}> = ({ onNavigate, onOpenMoreMenu }) => {
  const {
    state,
    rankedForYouFeed,
    rankedFollowingFeed,
    toggleLike,
    toggleSave,
    incrementShare,
    toggleFollow,
    sendGift,
  } = useTikNp();

  const [feedTab, setFeedTab] = useState<'forYou' | 'following'>('forYou');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [expandedCaptions, setExpandedCaptions] = useState<Record<string, boolean>>({});
  const [commentsPost, setCommentsPost] = useState<VideoPost | null>(null);
  const [giftPost, setGiftPost] = useState<VideoPost | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);

  const rankedItems = feedTab === 'forYou' ? rankedForYouFeed : rankedFollowingFeed;
  const posts = useMemo(() => rankedItems.map((r) => r.post), [rankedItems]);

  const creatorsById = useMemo(() => {
    const map: Record<string, (typeof state.creators)[number]> = {};
    for (const c of state.creators) map[c.id] = c;
    return map;
  }, [state.creators]);

  const liveActiveCount = useMemo(
    () => state.liveSessions.filter((s) => !s.isScheduled).length,
    [state.liveSessions]
  );

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < posts.length) {
      setActiveIndex(idx);
    }
  };

  const scrollToIndex = (nextIdx: number) => {
    const el = containerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(posts.length - 1, nextIdx));
    el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
    setActiveIndex(clamped);
  };

  const resolveSoundId = (soundTitle: string) =>
    MUSIC_TRACKS.find((t) => t.title.toLowerCase() === soundTitle.toLowerCase())?.id ??
    MUSIC_TRACKS[0].id;

  return (
    <div className="relative w-full h-full bg-black flex justify-center overflow-hidden pb-[62px] md:pb-0 scene-3d">
      {/* Centered TikNP vertical stage on desktop, full width above bottom nav on mobile */}
      <div className="relative w-full max-w-[460px] h-full bg-black md:my-2 md:h-[calc(100%-16px)] md:rounded-3xl md:border md:border-[var(--border-color)] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        {/* Top Overlay Header */}
        <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between gap-2 px-3.5 pt-3 pb-4 bg-gradient-to-b from-black/65 via-black/25 to-transparent pointer-events-none">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'LiveFeed' })}
            className="pointer-events-auto inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-[#140F24]/80 glass-3d border border-white/15 text-white text-[11px] font-bold hover:bg-black/80 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Radio size={13} className="text-[#F23868]" />
            <span>LIVE</span>
            {liveActiveCount > 0 && (
              <span className="px-1.5 py-[1px] rounded-full bg-[#F23868] text-[10px] leading-none font-mono-num">
                {liveActiveCount}
              </span>
            )}
          </button>

          <div className="pointer-events-auto flex items-center gap-0.5 p-0.5 h-8 rounded-full bg-[#140F24]/80 glass-3d border border-white/15">
            <button
              type="button"
              onClick={() => {
                setFeedTab('forYou');
                setActiveIndex(0);
              }}
              className={`px-3 h-7 rounded-full text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                feedTab === 'forYou'
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_14px_rgba(242,56,104,0.6)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              For You
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedTab('following');
                setActiveIndex(0);
              }}
              className={`px-3 h-7 rounded-full text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer ${
                feedTab === 'following'
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_14px_rgba(242,56,104,0.6)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              Following
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'Discover' })}
              aria-label="Search & Discover"
              className="w-8 h-8 rounded-full bg-[#140F24]/80 glass-3d border border-white/15 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
            >
              <Search size={14} />
            </button>
            <button
              type="button"
              onClick={onOpenMoreMenu}
              aria-label="Quick Menu"
              className="w-8 h-8 rounded-full bg-[#140F24]/80 glass-3d border border-white/15 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
            >
              <Menu size={14} />
            </button>
          </div>
        </div>

        {/* Desktop Up/Down Prev/Next Controls (left-aligned to stay clear of right action rail) */}
        {posts.length > 1 && (
          <div className="hidden md:flex flex-col gap-2 absolute left-3 top-1/2 -translate-y-1/2 z-30">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous video"
              className="w-8 h-8 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/80 cursor-pointer"
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= posts.length - 1}
              aria-label="Next video"
              className="w-8 h-8 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center disabled:opacity-30 hover:bg-black/80 cursor-pointer"
            >
              <ChevronDown size={16} />
            </button>
          </div>
        )}

        {/* Snap Vertical Feed */}
        {posts.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center p-6 bg-[var(--bg-primary)]">
            <TikNpEmptyState
              title="No Following Videos Yet"
              subtitle="Follow creators in For You or Discover to populate your Following feed."
              actionLabel="Browse For You"
              onAction={() => setFeedTab('forYou')}
            />
          </div>
        ) : (
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
          >
            {rankedItems.map((ranked, idx) => {
              const post = ranked.post;
              const creator = creatorsById[post.creatorId];
              const isMe = post.creatorId === MY_USER_ID;
              const isFollowing = creator?.isFollowing ?? false;
              const isExpanded = Boolean(expandedCaptions[post.id]);

              return (
                <div
                  key={post.id}
                  className="relative w-full h-full snap-start shrink-0 overflow-hidden"
                >
                  <TikNpVideoPlayer
                    videoUri={post.videoUri}
                    genreKey={post.genreKey}
                    isActive={idx === activeIndex}
                    isMuted={isMuted}
                    onToggleMute={() => setIsMuted((m) => !m)}
                    onDoubleTapLike={() => {
                      if (!post.isLiked) toggleLike(post.id);
                    }}
                    filterPreset={post.filterPreset}
                    textOverlay={post.textOverlay}
                    muteClassName="top-[52px] left-3.5"
                  />

                  {/* Right Action Rail (compact sizing & clean lower positioning, never touches top bar) */}
                  <div className="absolute right-2.5 bottom-4 md:bottom-5 z-30 flex flex-col items-center gap-2.5">
                    <div className="relative mb-1">
                      <CreatorAvatar
                        displayName={post.creatorDisplayName}
                        size={42}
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
                          onClick={() => toggleFollow(post.creatorId)}
                          aria-label={`Follow ${post.creatorDisplayName}`}
                          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full bg-[#F23868] text-white flex items-center justify-center border border-black shadow cursor-pointer"
                        >
                          <Plus size={11} strokeWidth={3} />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleLike(post.id)}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-full bg-black/50 glass-3d border border-white/15 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Heart
                          size={20}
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
                      onClick={() => setCommentsPost(post)}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-full bg-black/50 glass-3d border border-white/15 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <MessageCircle size={19} />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold leading-tight drop-shadow">
                        {formatCompactCount(post.commentsCount)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleSave(post.id)}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-full bg-black/50 glass-3d border border-white/15 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Bookmark
                          size={19}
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
                      onClick={() => setGiftPost(post)}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F23868]/90 to-[#9B5DE5]/90 border border-[#FFD166]/70 flex items-center justify-center group-hover:scale-110 transition-transform tilt-badge-3d">
                        <Gift size={18} className="text-[#FFD166]" />
                      </div>
                      <span className="text-[10px] font-bold leading-tight drop-shadow">Gift</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => incrementShare(post.id)}
                      className="flex flex-col items-center gap-0.5 text-white cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm border border-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Share2 size={18} />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold leading-tight drop-shadow">
                        {formatCompactCount(post.sharesCount)}
                      </span>
                    </button>
                  </div>

                  {/* Bottom-Left Creator, Caption, Hashtags, Music & Quick-Chiya/Report Row */}
                  <div className="absolute left-3.5 right-[64px] bottom-4 md:bottom-5 z-30 space-y-1.5 text-white">
                    <div className="flex items-center gap-1.5 flex-wrap">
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
                          className="px-2.5 py-0.5 rounded-full bg-[#F23868] hover:bg-[#ff4575] text-white text-[10px] font-bold shadow cursor-pointer"
                        >
                          Follow
                        </button>
                      )}
                      {creator?.isLiveNow && <LivePulseBadge label="LIVE" />}
                      <span className="text-[11px] text-white/75 drop-shadow">
                        · {post.createdAtLabel} · {ranked.reasonTag}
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

                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'SoundDetail', soundId: resolveSoundId(post.soundTitle) })
                        }
                        className="flex-1 min-w-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] text-white/95 hover:border-[#25F4EE] transition-colors cursor-pointer"
                      >
                        <Music size={12} className="text-[#25F4EE] animate-spin-slow shrink-0" />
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
                              sendGift({
                                gift: quickGift,
                                recipientName: post.creatorDisplayName,
                                recipientUsername: post.creatorUsername,
                                recipientGender: creator?.gender,
                                quantity: 1,
                              });
                            }}
                            title={`Quick send ${quickGift.name} (${quickGift.coinCost} coins)`}
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#140F24]/85 border border-[#FFD166]/45 text-[11px] font-bold text-[#FFD166] hover:border-[#FFD166] cursor-pointer"
                          >
                            <span>{quickGift.emoji}</span>
                            <span className="font-mono-num">{quickGift.coinCost}🪙</span>
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={() => setReportTarget(`@${post.creatorUsername}'s video`)}
                        aria-label="Report video"
                        title="Report video"
                        className="shrink-0 w-7 h-7 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/75 hover:text-[#EF4444] cursor-pointer"
                      >
                        <Flag size={12} />
                      </button>
                    </div>
                  </div>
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
      <ReportBottomSheet
        open={Boolean(reportTarget)}
        targetLabel={reportTarget ?? ''}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
};
