import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Eye,
  Flame,
  Hash,
  Heart,
  MessageCircle,
  Music,
  Play,
  Radio,
  Search,
  Share2,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { AppRoute } from '../types/tiknp';
import {
  formatCompactCount,
  getGenreCoverUrl,
  MUSIC_TRACKS,
  TRENDING_HASHTAGS,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import {
  CreatorAvatar,
  LivePulseBadge,
  TikNpEmptyState,
  TikNpVideoPlayer,
  VerifiedBadge,
} from '../components/CommonComponents';
import { CommentsBottomSheet, SendCoinsBottomSheet } from '../components/ModalsAndSheets';

const GENRE_CHIPS = ['All', 'Travel', 'Food', 'Music', 'Comedy', 'Gaming', 'Technology', 'Sports', 'Fashion'];

export const DiscoverScreen: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const { state, publishedPosts, toggleFollow } = useTikNp();
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState<'trending' | 'recent' | 'liked'>('trending');

  const q = query.trim().toLowerCase();

  const liveNow = useMemo(
    () => state.liveSessions.filter((s) => !s.isScheduled),
    [state.liveSessions]
  );

  const filteredCreators = useMemo(() => {
    return state.creators.filter((c) => {
      if (c.isBlocked) return false;
      if (selectedGenre !== 'All' && c.genreKey.toLowerCase() !== selectedGenre.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  }, [state.creators, selectedGenre, q]);

  const filteredPosts = useMemo(() => {
    const base = publishedPosts.filter((p) => {
      if (selectedGenre !== 'All' && p.genreKey.toLowerCase() !== selectedGenre.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        p.caption.toLowerCase().includes(q) ||
        p.creatorUsername.toLowerCase().includes(q) ||
        p.soundTitle.toLowerCase().includes(q) ||
        p.hashtags.some((h) => h.toLowerCase().includes(q))
      );
    });
    if (sortBy === 'recent') return [...base].sort((a, b) => b.createdAtEpoch - a.createdAtEpoch);
    if (sortBy === 'liked') return [...base].sort((a, b) => b.likesCount - a.likesCount);
    return [...base].sort((a, b) => b.viewsCount - a.viewsCount);
  }, [publishedPosts, selectedGenre, q, sortBy]);

  const filteredSounds = useMemo(() => {
    if (!q) return MUSIC_TRACKS;
    return MUSIC_TRACKS.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredHashtags = useMemo(() => {
    if (!q) return TRENDING_HASHTAGS;
    return TRENDING_HASHTAGS.filter((h) => h.tag.toLowerCase().includes(q));
  }, [q]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 pb-24 md:pb-8 space-y-6">
      {/* Header & Search */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
              Discover Nepal
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Trending creators, hashtags, sounds & live streams across Nepal
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'LiveDiscovery' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F23868]/15 border border-[#F23868]/40 text-[#F23868] text-xs font-bold hover:bg-[#F23868]/25 whitespace-nowrap cursor-pointer"
          >
            <Radio size={14} /> LIVE Hub
          </button>
        </div>

        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creators, #Pokhara, Sarangi, momo..."
            className="w-full pl-11 pr-10 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Genre + Sort Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {GENRE_CHIPS.map((g) => {
              const active = selectedGenre === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGenre(g)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_12px_rgba(242,56,104,0.45)]'
                      : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            {(['trending', 'recent', 'liked'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSortBy(s)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize cursor-pointer ${
                  sortBy === s
                    ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* LIVE Now Strip */}
      {liveNow.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Radio size={16} className="text-[#F23868]" /> LIVE Now
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'LiveDiscovery' })}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {liveNow.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onNavigate({ name: 'LiveRoom', sessionId: s.id })}
                className="w-64 shrink-0 rounded-2xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[#F23868] text-left transition-colors cursor-pointer"
              >
                <div className="relative h-28 bg-black">
                  <img
                    src={getGenreCoverUrl(s.genreKey)}
                    alt={s.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                  <div className="absolute top-2.5 left-2.5">
                    <LivePulseBadge label="LIVE" />
                  </div>
                  <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-mono-num font-bold flex items-center gap-1">
                    <Eye size={11} /> {formatCompactCount(s.viewerCount)}
                  </div>
                  <div className="absolute bottom-2 left-2.5 right-2.5 text-white text-xs font-bold line-clamp-1">
                    {s.title}
                  </div>
                </div>
                <div className="p-2.5 flex items-center gap-2">
                  <CreatorAvatar displayName={s.hostName} size={26} />
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    @{s.hostUsername}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Trending Hashtags */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Flame size={16} className="text-[#FF7B54]" /> Trending Hashtags
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {filteredHashtags.map((h) => (
            <button
              key={h.tag}
              type="button"
              onClick={() => onNavigate({ name: 'HashtagDetail', tag: h.tag })}
              className="p-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[#25F4EE] text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                <Hash size={14} className="text-[#25F4EE]" />
                <span className="truncate">{h.tag.replace(/^#/, '')}</span>
              </div>
              <div className="mt-1 text-[11px] font-mono-num text-[var(--text-secondary)]">
                {formatCompactCount(h.viewsCount)} views • {formatCompactCount(h.postsCount)} posts
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Popular Creators */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Users size={16} className="text-[#25F4EE]" /> Popular Creators
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredCreators.map((c) => (
            <div
              key={c.id}
              className="p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => onNavigate({ name: 'UserProfile', creatorId: c.id })}
                className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
              >
                <CreatorAvatar displayName={c.displayName} size={46} isLive={c.isLiveNow} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="font-semibold text-sm text-[var(--text-primary)] truncate">
                      {c.displayName}
                    </span>
                    {c.verified && <VerifiedBadge size={13} />}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">
                    @{c.username} • {c.location}
                  </div>
                  <div className="text-[11px] font-mono-num text-[var(--text-secondary)] mt-0.5">
                    {formatCompactCount(c.followersCount)} followers
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => toggleFollow(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  c.isFollowing
                    ? 'bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-primary)]'
                    : 'bg-[var(--accent)] text-white'
                }`}
              >
                {c.isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Trending Sounds */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Music size={16} className="text-[#9B5DE5]" /> Trending Sounds
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSounds.map((sound) => (
            <button
              key={sound.id}
              type="button"
              onClick={() => onNavigate({ name: 'SoundDetail', soundId: sound.id })}
              className="p-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[#9B5DE5] flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <img
                src={getGenreCoverUrl(sound.genreKey)}
                alt={sound.title}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {sound.title}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">{sound.artist}</div>
                <div className="text-[11px] font-mono-num text-[var(--text-secondary)] mt-0.5">
                  {formatCompactCount(sound.usesCount)} videos • {sound.durationSec}s
                </div>
              </div>
              <Play size={16} className="text-[var(--accent)] shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* Explore Videos Grid */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Sparkles size={16} className="text-[#FFD166]" /> Explore Videos
        </h2>
        {filteredPosts.length === 0 ? (
          <TikNpEmptyState
            title="No Matching Videos"
            subtitle="Try clearing your search filter or switching to another Nepal genre."
            actionLabel="Reset Filters"
            onAction={() => {
              setQuery('');
              setSelectedGenre('All');
            }}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onNavigate({ name: 'VideoDetail', postId: post.id })}
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden border border-[var(--border-color)] bg-black text-left cursor-pointer"
              >
                <img
                  src={getGenreCoverUrl(post.genreKey)}
                  alt={post.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/55 text-white text-[10px] font-mono-num font-semibold flex items-center gap-1">
                  <Play size={10} fill="currentColor" /> {formatCompactCount(post.viewsCount)}
                </div>
                <div className="absolute bottom-2.5 inset-x-2.5 text-white space-y-1">
                  <p className="text-xs font-medium line-clamp-2">{post.caption}</p>
                  <div className="flex items-center justify-between text-[11px] text-white/80">
                    <span className="truncate font-semibold">@{post.creatorUsername}</span>
                    <span className="font-mono-num shrink-0 flex items-center gap-1">
                      <Heart size={10} fill="currentColor" className="text-[#F23868]" />
                      {formatCompactCount(post.likesCount)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export const HashtagDetailScreen: React.FC<{
  tag: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ tag, onBack, onNavigate }) => {
  const { publishedPosts } = useTikNp();
  const normalized = tag.startsWith('#') ? tag : `#${tag}`;
  const summary = TRENDING_HASHTAGS.find(
    (h) => h.tag.toLowerCase() === normalized.toLowerCase()
  );
  const matchingPosts = publishedPosts.filter((p) =>
    p.hashtags.some((t) => t.toLowerCase() === normalized.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">{normalized}</h1>
      </div>

      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#25F4EE]/15 border border-[#25F4EE]/35 text-[#25F4EE] flex items-center justify-center">
            <Hash size={28} />
          </div>
          <div>
            <div className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              {normalized}
            </div>
            <div className="text-xs font-mono-num text-[var(--text-secondary)] mt-1">
              {formatCompactCount(summary?.viewsCount ?? matchingPosts.length * 140000)} views •{' '}
              {formatCompactCount(summary?.postsCount ?? matchingPosts.length)} videos
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'Create' })}
          className="px-5 py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
        >
          Use Hashtag in Studio
        </button>
      </div>

      {matchingPosts.length === 0 ? (
        <TikNpEmptyState
          title={`No videos for ${normalized}`}
          subtitle="Be the first creator to publish a clip with this Nepal hashtag."
          actionLabel="Create Video"
          onAction={() => onNavigate({ name: 'Create' })}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {matchingPosts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onNavigate({ name: 'VideoDetail', postId: post.id })}
              className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[var(--border-color)] bg-black text-left cursor-pointer"
            >
              <img
                src={getGenreCoverUrl(post.genreKey)}
                alt={post.caption}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute bottom-2.5 inset-x-2.5 text-white">
                <p className="text-xs font-medium line-clamp-2">{post.caption}</p>
                <div className="mt-1 text-[11px] text-white/75">@{post.creatorUsername}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const SoundDetailScreen: React.FC<{
  soundId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ soundId, onBack, onNavigate }) => {
  const { publishedPosts } = useTikNp();
  const track = MUSIC_TRACKS.find((m) => m.id === soundId) ?? MUSIC_TRACKS[0];
  const matchingPosts = publishedPosts.filter(
    (p) => p.soundTitle.toLowerCase() === track.title.toLowerCase()
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">Sound</h1>
      </div>

      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={getGenreCoverUrl(track.genreKey)}
            alt={track.title}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover shrink-0"
          />
          <div>
            <div className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              {track.title}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {track.artist} • {track.durationSec}s
            </div>
            <div className="text-xs font-mono-num text-[#25F4EE] mt-1">
              {formatCompactCount(track.usesCount)} videos using this sound
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'Create', initialSoundId: track.id })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
        >
          <Video size={14} /> Use This Sound
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {matchingPosts.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => onNavigate({ name: 'VideoDetail', postId: post.id })}
            className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[var(--border-color)] bg-black text-left cursor-pointer"
          >
            <img
              src={getGenreCoverUrl(post.genreKey)}
              alt={post.caption}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
            <div className="absolute bottom-2.5 inset-x-2.5 text-white">
              <p className="text-xs font-medium line-clamp-2">{post.caption}</p>
              <div className="mt-1 text-[11px] text-white/75">@{post.creatorUsername}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const VideoDetailScreen: React.FC<{
  postId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ postId, onBack, onNavigate }) => {
  const { state, toggleLike, toggleSave, incrementShare } = useTikNp();
  const post = state.posts.find((p) => p.id === postId);
  const [isMuted, setIsMuted] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showGift, setShowGift] = useState(false);

  if (!post) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <TikNpEmptyState
          title="Video Not Found"
          subtitle="This video may have been deleted or saved only as a draft."
          actionLabel="Go Back"
          onAction={onBack}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 pb-24">
      <div className="flex items-center gap-3 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
          @{post.creatorUsername}&apos;s Video
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[380px_1fr] gap-6 items-start">
        <div className="relative aspect-[9/16] max-h-[640px] w-full rounded-3xl overflow-hidden border border-[var(--border-color)] bg-black shadow-2xl">
          <TikNpVideoPlayer
            videoUri={post.videoUri}
            genreKey={post.genreKey}
            isActive={true}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted((m) => !m)}
            onDoubleTapLike={() => !post.isLiked && toggleLike(post.id)}
            filterPreset={post.filterPreset}
            textOverlay={post.textOverlay}
          />
        </div>

        <div className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'UserProfile', creatorId: post.creatorId })}
              className="flex items-center gap-3 text-left cursor-pointer"
            >
              <CreatorAvatar displayName={post.creatorDisplayName} size={46} />
              <div>
                <div className="flex items-center gap-1.5 font-display font-bold text-base text-[var(--text-primary)]">
                  <span>{post.creatorDisplayName}</span>
                  {post.creatorVerified && <VerifiedBadge size={14} />}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  @{post.creatorUsername} • {post.createdAtLabel}
                </div>
              </div>
            </button>
            <span className="px-2.5 py-1 rounded-full bg-[var(--bg-tertiary)] text-xs font-semibold text-[var(--text-secondary)]">
              {post.visibility}
            </span>
          </div>

          <p className="text-sm text-[var(--text-primary)] leading-relaxed">{post.caption}</p>

          <div className="flex flex-wrap gap-1.5">
            {post.hashtags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onNavigate({ name: 'HashtagDetail', tag })}
                className="px-2.5 py-1 rounded-full bg-[#25F4EE]/10 text-[#25F4EE] text-xs font-semibold cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-2 pt-2">
            <button
              type="button"
              onClick={() => toggleLike(post.id)}
              className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer"
            >
              <Heart
                size={18}
                className={post.isLiked ? 'text-[#F23868]' : 'text-[var(--text-primary)]'}
                fill={post.isLiked ? '#F23868' : 'none'}
              />
              <span className="font-mono-num text-xs font-bold">
                {formatCompactCount(post.likesCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowComments(true)}
              className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer"
            >
              <MessageCircle size={18} />
              <span className="font-mono-num text-xs font-bold">
                {formatCompactCount(post.commentsCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleSave(post.id)}
              className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer"
            >
              <Bookmark
                size={18}
                className={post.isSaved ? 'text-[#FFD166]' : 'text-[var(--text-primary)]'}
                fill={post.isSaved ? '#FFD166' : 'none'}
              />
              <span className="font-mono-num text-xs font-bold">
                {formatCompactCount(post.savesCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => incrementShare(post.id)}
              className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] cursor-pointer"
            >
              <Share2 size={18} />
              <span className="font-mono-num text-xs font-bold">
                {formatCompactCount(post.sharesCount)}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGift(true)}
            className="w-full py-3 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#0A0A0F] font-bold text-sm cursor-pointer"
          >
            Send Gift to @{post.creatorUsername}
          </button>
        </div>
      </div>

      <CommentsBottomSheet
        post={showComments ? post : null}
        onClose={() => setShowComments(false)}
      />
      <SendCoinsBottomSheet
        open={showGift}
        recipientName={post.creatorDisplayName}
        recipientUsername={post.creatorUsername}
        defaultTier="short_feed"
        onClose={() => setShowGift(false)}
        onNavigateWallet={() => onNavigate({ name: 'Wallet' })}
      />
    </div>
  );
};
