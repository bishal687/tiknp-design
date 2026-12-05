import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Calendar,
  Clock,
  Edit3,
  Eye,
  Flame,
  Globe2,
  Hash,
  Heart,
  ListVideo,
  Loader2,
  MessageCircle,
  Mic,
  Music,
  Play,
  Radio,
  Search,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Trophy,
  Users,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import { AppRoute, CreatorGender } from '../types/tiknp';
import {
  formatCompactCount,
  getGenreCoverUrl,
  MUSIC_TRACKS,
  MY_USER_ID,
  TRENDING_HASHTAGS,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { SearchTab, searchTikNpCatalog } from '../engine/tiknpAlgorithms';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import {
  cacheLatestVideos,
  clearSearchHistory,
  getCachedOfflineVideos,
  loadSearchHistory,
  removeSearchHistoryTerm,
  saveSearchHistoryTerm,
  triggerHaptic,
} from '../services/tiknpEffects';
import { formatT, translateGenre, useTikNpI18n } from '../i18n/translations';
import {
  CreatorAvatar,
  LivePulseBadge,
  TikNpEmptyState,
  TikNpVideoPlayer,
  VerifiedBadge,
} from '../components/CommonComponents';
import { CreatorCard } from '../components/creator/CreatorCard';
import { CommentsBottomSheet, SendCoinsBottomSheet } from '../components/ModalsAndSheets';
import { ShareSheetModal, ShareTargetPayload } from '../components/ShareSheetModal';
import { StoriesTray } from '../components/StoriesSuite';
import { AddToPlaylistModal, PlaylistsGridSection } from '../components/PlaylistSuite';
import { ChallengeDetailModal, TrendingRadarPanel } from '../components/TrendingAndChallengesSuite';
import { PREVIEW_CHALLENGES } from '../data/previewFixtures';
import { ChallengeCampaign } from '../types/frontendGaps';
import { useFrontendGaps } from '../context/FrontendGapsContext';
import { TikNpButton, TikNpPageHeader, TikNpTabs } from '../components/DesignSystem';
import { FestiveHeader } from '../components/FestiveHeader';
import { NepaliFestiveEventsModule } from '../components/NepaliFestiveEventsModule';
import { FestivalsCalendar } from '../components/FestivalsCalendar';
import {
  NepalSearchCategory,
  NepalSearchGroundingResult,
  NepalTrendingTopicItem,
} from '../types/aiStudio';
import { searchNepalWithGrounding } from '../services/aiStudioClient';
import { useVoiceSearch } from '../hooks/useVoiceSearch';
import {
  NepalSearchGroundingPanel,
  VoiceSearchListeningBar,
} from '../components/NepalSearchGroundingPanel';
import { DiscoverSearchTrendsD3 } from '../components/DiscoverSearchTrendsD3';
import { TrendingTopicsGroundingWidget } from '../components/TrendingTopicsGroundingWidget';

const GENRE_CHIPS = ['All', 'Travel', 'Food', 'Music', 'Comedy', 'Gaming', 'Technology', 'Sports', 'Fashion'];

type DiscoverTab = SearchTab | 'playlists' | 'challenges' | 'festivals';

const SEARCH_TABS: { id: DiscoverTab; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'creators', label: 'Creators' },
  { id: 'music', label: 'Music' },
  { id: 'videos', label: 'Videos' },
  { id: 'hashtags', label: 'Hashtags' },
  { id: 'live', label: 'LIVE' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'festivals', label: 'Festivals' },
];

export const DiscoverScreen: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const { state, preferences, publishedPosts, toggleFollow } = useTikNp();
  const isOnline = useOnlineStatus();
  const { t, isNe } = useTikNpI18n();

  const [query, setQuery] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>(() => loadSearchHistory());
  const [activeTab, setActiveTab] = useState<DiscoverTab>('top');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [genderFilter, setGenderFilter] = useState<'all' | CreatorGender>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'popular' | 'recent'>('relevance');
  const [activeChallenge, setActiveChallenge] = useState<ChallengeCampaign | null>(null);
  const { playlists } = useFrontendGaps();

  const [liveCategory, setLiveCategory] = useState<NepalSearchCategory>('all');
  const [liveResult, setLiveResult] = useState<NepalSearchGroundingResult | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [autoVoiceWebSearch, setAutoVoiceWebSearch] = useState(true);
  const [groundedTopics, setGroundedTopics] = useState<NepalTrendingTopicItem[]>([]);

  useEffect(() => {
    if (isOnline && publishedPosts.length > 0) {
      cacheLatestVideos(publishedPosts);
    }
  }, [isOnline, publishedPosts]);

  const offlineVideos = useMemo(() => getCachedOfflineVideos(), []);
  const top5NepalHashtags = useMemo(
    () => [...TRENDING_HASHTAGS].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 5),
    []
  );

  const commitSearchTerm = useCallback((term: string) => {
    if (!term.trim()) return;
    setSearchHistory(saveSearchHistoryTerm(term));
  }, []);

  const runNepalLiveSearch = useCallback(
    async (searchQuery: string, cat?: NepalSearchCategory) => {
      const trimmed = searchQuery.trim();
      if (!trimmed) return;
      if (!isOnline) {
        setLiveError(t.discoverLiveOfflineError);
        return;
      }
      commitSearchTerm(trimmed);
      setLiveLoading(true);
      setLiveError(null);
      try {
        const res = await searchNepalWithGrounding({
          query: trimmed,
          category: cat ?? liveCategory,
          languageHint: isNe ? 'ne' : 'auto',
        });
        setLiveResult(res);
      } catch (err) {
        setLiveError(
          err instanceof Error ? err.message : t.discoverLiveFetchError
        );
      } finally {
        setLiveLoading(false);
      }
    },
    [commitSearchTerm, isNe, isOnline, liveCategory, t.discoverLiveFetchError, t.discoverLiveOfflineError]
  );

  const voiceSearch = useVoiceSearch({
    defaultLanguageMode: isNe ? 'ne-NP' : 'auto',
    isOnline,
    onTranscriptReady: (transcript) => {
      triggerHaptic('tap', preferences.hapticsEnabled);
      setQuery(transcript);
      commitSearchTerm(transcript);
      if (autoVoiceWebSearch && isOnline) {
        void runNepalLiveSearch(transcript, liveCategory);
      }
    },
  });

  const searchResults = useMemo(
    () =>
      searchTikNpCatalog({
        query,
        selectedGenre,
        genderFilter,
        sortBy,
        creators: state.creators,
        tracks: MUSIC_TRACKS,
        posts: !isOnline && offlineVideos.length > 0 ? offlineVideos : publishedPosts,
        hashtags: TRENDING_HASHTAGS,
        liveSessions: state.liveSessions,
      }),
    [query, selectedGenre, genderFilter, sortBy, state.creators, isOnline, offlineVideos, publishedPosts, state.liveSessions]
  );

  const matchingChallenges = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PREVIEW_CHALLENGES.filter(
      (c) =>
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.hashtag.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q)
    );
  }, [query]);

  const matchingPlaylistsCount = useMemo(() => {
    const q = query.trim().toLowerCase();
    return playlists.filter(
      (p) => !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    ).length;
  }, [playlists, query]);

  const totalHits =
    searchResults.creators.length +
    searchResults.music.length +
    searchResults.videos.length +
    searchResults.hashtags.length +
    searchResults.live.length +
    matchingChallenges.length +
    matchingPlaylistsCount;

  const showSection = (section: Exclude<DiscoverTab, 'top'>) =>
    activeTab === 'top' || activeTab === section;

  return (
    <div className="tiknp-page-container space-y-6">
      {/* Offline Indicator Banner */}
      {!isOnline && (
        <div className="p-3 rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/45 flex items-center justify-between gap-2 text-xs font-bold text-[#FFD166]">
          <span className="flex items-center gap-2">
            <WifiOff size={15} /> {t.offlineBanner}
          </span>
          <span className="font-mono-num">
            {offlineVideos.length} {t.discoverCachedBadge}
          </span>
        </div>
      )}

      {/* Header & Search */}
      <div className="space-y-4">
        <TikNpPageHeader
          title={t.discoverHeaderTitle}
          subtitle={t.discoverHeaderSubtitle}
          actions={
            <>
              <TikNpButton
                size="sm"
                variant="primary"
                onClick={() => onNavigate({ name: 'Home' })}
              >
                <Play size={13} fill="currentColor" /> {t.discoverBingeBtn}
              </TikNpButton>
              <TikNpButton
                size="sm"
                variant="secondary"
                onClick={() => onNavigate({ name: 'LiveDiscovery' })}
              >
                <Radio size={14} className="text-[#F23868]" /> {t.liveHub}
              </TikNpButton>
            </>
          }
        />

        <FestiveHeader
          onOpenFestivals={() => setActiveTab('festivals')}
          className="rounded-2xl border border-[#eab308]/30 shadow-md"
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            commitSearchTerm(query);
          }}
          className="relative"
        >
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => {
              if (query.trim().length >= 2) commitSearchTerm(query);
            }}
            placeholder={t.discoverSearchPlaceholder}
            className="w-full pl-11 pr-40 sm:pr-44 py-3 rounded-2xl bg-[var(--bg-secondary)] glass-3d border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t.discoverClearSearchAria}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 cursor-pointer"
              >
                <X size={15} />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                triggerHaptic('tap', preferences.hapticsEnabled);
                void voiceSearch.startListening();
              }}
              aria-label={
                voiceSearch.status === 'listening'
                  ? t.discoverVoiceStopAria
                  : t.discoverVoiceStartAria
              }
              title={
                voiceSearch.status === 'listening'
                  ? t.discoverVoiceStopAria
                  : t.discoverVoiceStartAria
              }
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                voiceSearch.status === 'listening'
                  ? 'bg-[#F23868] text-white shadow-[0_0_12px_rgba(242,56,104,0.6)] animate-pulse'
                  : voiceSearch.status === 'transcribing'
                    ? 'bg-[#25F4EE]/20 text-[#25F4EE] border border-[#25F4EE]/45'
                    : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[#25F4EE] hover:border-[#25F4EE]/60'
              }`}
            >
              {voiceSearch.status === 'listening' ? (
                <Square size={14} fill="currentColor" />
              ) : voiceSearch.status === 'transcribing' ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Mic size={16} />
              )}
            </button>

            <button
              type="button"
              disabled={!query.trim() || liveLoading || !isOnline}
              onClick={() => {
                triggerHaptic('tap', preferences.hapticsEnabled);
                void runNepalLiveSearch(query, liveCategory);
              }}
              title={t.discoverLiveSearchAction}
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-[#25F4EE] to-[#0EA5A4] text-[#090612] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {liveLoading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Globe2 size={13} />
              )}
              <span className="hidden sm:inline">{t.discoverLiveBtnShort}</span>
            </button>
          </div>
        </form>

        <VoiceSearchListeningBar
          status={voiceSearch.status}
          languageMode={voiceSearch.languageMode}
          onChangeLanguageMode={voiceSearch.setLanguageMode}
          micLevel={voiceSearch.micLevel}
          elapsedSec={voiceSearch.elapsedSec}
          interimText={voiceSearch.interimText}
          errorMessage={voiceSearch.errorMessage}
          autoWebSearch={autoVoiceWebSearch}
          onToggleAutoWebSearch={() => setAutoVoiceWebSearch((prev) => !prev)}
          onStopAndSearch={voiceSearch.stopAndTranscribe}
          onCancel={voiceSearch.cancelListening}
          onRetry={() => {
            voiceSearch.clearError();
            void voiceSearch.startListening();
          }}
        />

        <NepalSearchGroundingPanel
          query={query}
          category={liveCategory}
          onChangeCategory={setLiveCategory}
          result={liveResult}
          isLoading={liveLoading}
          error={liveError}
          isOnline={isOnline}
          onSearchLive={(sq, cat) => {
            void runNepalLiveSearch(sq, cat);
          }}
          onApplyQueryToDiscover={(text) => {
            setQuery(text);
            commitSearchTerm(text);
          }}
          onClearResult={() => {
            setLiveResult(null);
            setLiveError(null);
          }}
        />

        {/* Recent Search History (3D styled list before typing) */}
        {!query.trim() && searchHistory.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] glass-3d border border-[var(--border-color)] space-y-2 card-3d">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Clock size={13} className="text-[#25F4EE]" /> {t.discoverRecentSearches}
              </span>
              <button
                type="button"
                onClick={() => setSearchHistory(clearSearchHistory())}
                className="text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[#EF4444] inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={11} /> {t.discoverClearHistory}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {searchHistory.map((term) => (
                <div
                  key={term}
                  className="inline-flex items-center gap-1 pl-3.5 pr-1.5 min-h-[36px] rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] card-3d"
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('tap', preferences.hapticsEnabled);
                      setQuery(term);
                    }}
                    className="hover:text-[#25F4EE] cursor-pointer py-1"
                  >
                    {term}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchHistory(removeSearchHistoryTerm(term))}
                    aria-label={formatT(t.discoverRemoveTermAria, { term })}
                    className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top 5 Trending Hashtags in Nepal */}
        <div className="p-4 rounded-3xl bg-gradient-to-r from-[#F23868]/10 via-[var(--bg-secondary)] to-[#25F4EE]/10 glass-3d border border-[var(--border-color)] space-y-2.5 card-3d scene-3d">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-extrabold text-[var(--text-primary)] flex items-center gap-1.5">
              <Flame size={15} className="text-[#F23868]" /> {t.discoverTrendingHashtags}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#25F4EE]">
              {t.discoverTapExplore}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {top5NepalHashtags.map((h, idx) => (
              <button
                key={h.tag}
                type="button"
                onClick={() => {
                  triggerHaptic('button3d', preferences.hapticsEnabled);
                  onNavigate({ name: 'HashtagDetail', tag: h.tag });
                }}
                className="p-2.5 rounded-2xl bg-[var(--bg-primary)]/85 border border-[var(--border-color)] hover:border-[#25F4EE] text-left card-3d cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono-num text-[#FFD166] font-bold">
                  <span>#{idx + 1} {t.discoverTrendingBadge}</span>
                  <span>{formatCompactCount(h.viewsCount)}</span>
                </div>
                <div className="text-xs font-extrabold text-[var(--text-primary)] truncate mt-0.5">
                  {h.tag}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Live Search-Grounded Trending Topics in Nepal */}
        {!query.trim() && activeTab === 'top' && (
          <TrendingTopicsGroundingWidget
            isOnline={isOnline}
            onTopicsLoaded={setGroundedTopics}
            onSelectHashtag={(tag) => {
              triggerHaptic('button3d', preferences.hapticsEnabled);
              onNavigate({ name: 'HashtagDetail', tag });
            }}
            onLiveSearchTopic={(topicQuery) => {
              triggerHaptic('tap', preferences.hapticsEnabled);
              setQuery(topicQuery);
              void runNepalLiveSearch(topicQuery, 'trending');
            }}
          />
        )}

        {/* D3 Daily Search Volume Line Chart for Trending Nepali Keywords */}
        {!query.trim() && activeTab === 'top' && (
          <DiscoverSearchTrendsD3
            groundedTopics={groundedTopics}
            onSelectKeyword={(kw) => {
              triggerHaptic('tap', preferences.hapticsEnabled);
              const clean = kw.replace(/^#/, '');
              setQuery(clean);
              commitSearchTerm(clean);
            }}
          />
        )}

        {/* Stories Tray on Discover */}
        <div className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
          <StoriesTray />
        </div>

        {/* Nepal 7-Province Trending Radar */}
        {!query.trim() && activeTab === 'top' && (
          <TrendingRadarPanel onNavigate={onNavigate} />
        )}

        {/* TikTok-style Search Entity Tabs */}
        <TikNpTabs
          activeId={activeTab}
          onChange={setActiveTab}
          tabs={SEARCH_TABS.map((tabItem) => {
            const count =
              tabItem.id === 'top'
                ? totalHits
                : tabItem.id === 'creators'
                  ? searchResults.creators.length
                  : tabItem.id === 'music'
                    ? searchResults.music.length
                    : tabItem.id === 'videos'
                      ? searchResults.videos.length
                      : tabItem.id === 'hashtags'
                        ? searchResults.hashtags.length
                        : tabItem.id === 'playlists'
                          ? matchingPlaylistsCount
                          : tabItem.id === 'challenges'
                            ? matchingChallenges.length
                            : tabItem.id === 'festivals'
                              ? undefined
                              : searchResults.live.length;
            const tabLabel =
              tabItem.id === 'top'
                ? t.discoverTabAll
                : tabItem.id === 'creators'
                  ? t.discoverTabCreators
                  : tabItem.id === 'music'
                    ? t.discoverTabSounds
                    : tabItem.id === 'videos'
                      ? t.discoverTabVideos
                      : tabItem.id === 'hashtags'
                        ? t.discoverTabHashtags
                        : tabItem.id === 'playlists'
                          ? t.playlistsTabLabel
                          : tabItem.id === 'challenges'
                            ? t.challengesTitle
                            : tabItem.id === 'festivals'
                              ? t.feedFestivalsTab
                              : t.discoverTabLive;
            return {
              id: tabItem.id,
              label: tabLabel,
              count,
              icon: tabItem.id === 'festivals' ? <Calendar size={13} /> : undefined,
            };
          })}
        />

        {/* Genre + Gender + Sort Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {GENRE_CHIPS.map((g) => {
              const active = selectedGenre === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGenre(g)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white shadow-[0_0_12px_rgba(242,56,104,0.45)]'
                      : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {translateGenre(g, t)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
              {[
                { id: 'all' as const, label: t.all },
                { id: 'female' as const, label: t.catalogFemale },
                { id: 'male' as const, label: t.catalogMale },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenderFilter(g.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    genderFilter === g.id
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
              {(['relevance', 'popular', 'recent'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSortBy(s)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                    sortBy === s
                      ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {s === 'relevance'
                    ? t.discoverSortRelevance
                    : s === 'popular'
                      ? t.discoverSortPopular
                      : t.discoverSortRecent}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {activeTab === 'festivals' ? (
        <section className="space-y-5">
          <NepaliFestiveEventsModule onNavigate={onNavigate} />
          <FestivalsCalendar
            onScheduleBundle={() => onNavigate({ name: 'GiftCatalog' })}
          />
        </section>
      ) : totalHits === 0 ? (
        <TikNpEmptyState
          title={t.discoverNoResults}
          subtitle={t.discoverTryDifferent}
          actionLabel={t.discoverResetSearch}
          onAction={() => {
            setQuery('');
            setSelectedGenre('All');
            setGenderFilter('all');
            setActiveTab('top');
          }}
        />
      ) : (
        <>
          {/* LIVE Now Strip (3D animated cards with real-time viewers & creator status) */}
          {showSection('live') && searchResults.live.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Radio size={16} className="text-[#F23868]" /> {t.discoverActiveLive} ({searchResults.live.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'LiveDiscovery' })}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {t.discoverSeeAll}
                </button>
              </div>
              <div
                className={
                  activeTab === 'live'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 scene-3d'
                    : 'flex gap-3 overflow-x-auto no-scrollbar pb-2 scene-3d'
                }
              >
                {searchResults.live.map(({ item: s, matchReason }) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('button3d', preferences.hapticsEnabled);
                      onNavigate({ name: 'LiveRoom', sessionId: s.id });
                    }}
                    className={`${
                      activeTab === 'live' ? 'w-full' : 'w-64 shrink-0'
                    } rounded-2xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-secondary)] glass-3d hover:border-[#F23868] text-left card-3d cursor-pointer`}
                  >
                    <div className="relative h-32 bg-black">
                      <img
                        src={getGenreCoverUrl(s.genreKey)}
                        alt={s.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-85"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30" />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <LivePulseBadge label={s.pkBattle?.isActive ? t.pkLiveTag : t.live} />
                      </div>
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-mono-num font-bold flex items-center gap-1 border border-white/15">
                        <Eye size={11} className="text-[#25F4EE]" /> {formatCompactCount(s.viewerCount)}
                      </div>
                      <div className="absolute bottom-2 left-2.5 right-2.5 text-white text-xs font-bold line-clamp-1">
                        {s.title}
                      </div>
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CreatorAvatar displayName={s.hostName} size={28} isLive />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            @{s.hostUsername}
                          </div>
                          <div className="text-[10px] text-[#22C55E] font-semibold">
                            {t.discoverBroadcasting} · {s.category}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-[#25F4EE] font-semibold shrink-0">
                        {matchReason}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Popular / Matched Creators */}
          {showSection('creators') && searchResults.creators.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Users size={16} className="text-[#25F4EE]" /> {t.discoverTabCreators}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.creators.map(({ item: c, matchReason }) => (
                  <CreatorCard
                    key={c.id}
                    creator={c}
                    variant="card"
                    subtitleReason={matchReason}
                    onOpenProfile={() => onNavigate({ name: 'UserProfile', creatorId: c.id })}
                    onToggleFollow={toggleFollow}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Trending / Matched Sounds */}
          {showSection('music') && searchResults.music.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Music size={16} className="text-[#9B5DE5]" /> {t.discoverMusicSounds}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchResults.music.map(({ item: sound, matchReason }) => (
                  <button
                    key={sound.id}
                    type="button"
                    onClick={() => onNavigate({ name: 'SoundDetail', soundId: sound.id })}
                    className="p-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[#9B5DE5] flex items-center gap-3 text-left card-3d cursor-pointer"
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
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {sound.artist} · {matchReason}
                      </div>
                      <div className="text-[11px] font-mono-num text-[var(--text-secondary)] mt-0.5">
                        {formatCompactCount(sound.usesCount)} {t.discoverTabVideos} · {sound.durationSec}s
                      </div>
                    </div>
                    <Play size={16} className="text-[var(--accent)] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Trending Hashtags */}
          {showSection('hashtags') && searchResults.hashtags.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Flame size={16} className="text-[#FF7B54]" /> {t.discoverTabHashtags}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {searchResults.hashtags.map(({ item: h, matchReason }) => (
                  <button
                    key={h.tag}
                    type="button"
                    onClick={() => onNavigate({ name: 'HashtagDetail', tag: h.tag })}
                    className="p-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[#25F4EE] text-left card-3d cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                      <Hash size={14} className="text-[#25F4EE]" />
                      <span className="truncate">{h.tag.replace(/^#/, '')}</span>
                    </div>
                    <div className="mt-1 text-[11px] font-mono-num text-[var(--text-secondary)]">
                      {formatCompactCount(h.viewsCount)} {t.discoverViews} · {matchReason}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Explore Videos Grid */}
          {showSection('videos') && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Sparkles size={16} className="text-[#FFD166]" /> {t.discoverTabVideos}
              </h2>
              {searchResults.videos.length === 0 ? (
                <TikNpEmptyState
                  title={t.discoverNoResults}
                  subtitle={t.discoverTryDifferent}
                  actionLabel={t.discoverResetFilters}
                  onAction={() => {
                    setQuery('');
                    setSelectedGenre('All');
                  }}
                />
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {searchResults.videos.map(({ item: post, matchReason }) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => onNavigate({ name: 'VideoDetail', postId: post.id })}
                      className="group relative aspect-[3/4] rounded-2xl overflow-hidden border border-[var(--border-color)] bg-black text-left card-3d cursor-pointer"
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
                          <span className="truncate font-semibold">
                            @{post.creatorUsername} · {matchReason}
                          </span>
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
          )}
          {/* Challenges & Community Campaigns */}
          {showSection('challenges') && matchingChallenges.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Trophy size={16} className="text-[#FFD166]" /> {t.challengesTitle}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {matchingChallenges.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChallenge(ch)}
                    className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[#FFD166] text-left space-y-2 card-3d cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold text-[#25F4EE]">{ch.hashtag}</span>
                      <span className="text-[var(--text-secondary)]">{ch.endsInLabel}</span>
                    </div>
                    <div className="font-display text-sm font-extrabold">{ch.title}</div>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{ch.subtitle}</p>
                    <div className="flex items-center justify-between text-[11px] font-mono-num text-[#FFD166]">
                      <span>{ch.prizePoolLabel}</span>
                      <span>{formatCompactCount(ch.entriesCount)} entries</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Playlists Section */}
          {showSection('playlists') && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <ListVideo size={16} className="text-[#25F4EE]" /> {t.playlistsTitle}
              </h2>
              <PlaylistsGridSection onNavigate={onNavigate} />
            </section>
          )}
        </>
      )}

      <ChallengeDetailModal
        challenge={activeChallenge}
        onClose={() => setActiveChallenge(null)}
        onOpenPost={(postId) => {
          setActiveChallenge(null);
          onNavigate({ name: 'VideoDetail', postId });
        }}
        onJoinChallenge={(ch) => {
          setActiveChallenge(null);
          onNavigate({ name: 'Create', initialMode: 'short', initialChallengeTag: ch.hashtag });
        }}
      />
    </div>
  );
};

export const HashtagDetailScreen: React.FC<{
  tag: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ tag, onBack, onNavigate }) => {
  const { publishedPosts } = useTikNp();
  const { t } = useTikNpI18n();
  const normalized = tag.startsWith('#') ? tag : `#${tag}`;
  const summary = TRENDING_HASHTAGS.find(
    (h) => h.tag.toLowerCase() === normalized.toLowerCase()
  );
  const matchingPosts = publishedPosts.filter((p) =>
    p.hashtags.some((tg) => tg.toLowerCase() === normalized.toLowerCase())
  );

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader
        onBack={onBack}
        title={normalized}
        subtitle={`${formatCompactCount(summary?.viewsCount ?? matchingPosts.length * 140000)} ${t.discoverViews} · ${formatCompactCount(summary?.postsCount ?? matchingPosts.length)} ${t.discoverTabVideos}`}
        actions={
          <TikNpButton size="sm" onClick={() => onNavigate({ name: 'Create' })}>
            {formatT(t.hashtagCreateWith, { tag: normalized })}
          </TikNpButton>
        }
      />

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
              {formatCompactCount(summary?.viewsCount ?? matchingPosts.length * 140000)} {t.discoverViews} ·{' '}
              {formatCompactCount(summary?.postsCount ?? matchingPosts.length)} {t.discoverTabVideos}
            </div>
          </div>
        </div>
        <TikNpButton size="sm" onClick={() => onNavigate({ name: 'Create' })}>
          {formatT(t.hashtagCreateWith, { tag: normalized })}
        </TikNpButton>
      </div>

      {matchingPosts.length === 0 ? (
        <TikNpEmptyState
          title={formatT(t.discoverNoHashtagVideos, { tag: normalized })}
          subtitle={t.discoverNoHashtagVideosSub}
          actionLabel={t.createShortTitle}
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
  const { t } = useTikNpI18n();
  const track = MUSIC_TRACKS.find((m) => m.id === soundId) ?? MUSIC_TRACKS[0];
  const matchingPosts = publishedPosts.filter(
    (p) => p.soundTitle.toLowerCase() === track.title.toLowerCase()
  );

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader
        onBack={onBack}
        title={t.soundTitle}
        subtitle={`${track.title} · ${track.artist}`}
        actions={
          <TikNpButton
            size="sm"
            onClick={() => onNavigate({ name: 'Create', initialSoundId: track.id })}
          >
            <Video size={14} /> {t.soundUseTrack}
          </TikNpButton>
        }
      />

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
              {track.artist} · {track.durationSec}s
            </div>
            <div className="text-xs font-mono-num text-[#25F4EE] mt-1">
              {formatT(t.soundUsingCount, { count: formatCompactCount(track.usesCount) })}
            </div>
          </div>
        </div>
        <TikNpButton
          size="sm"
          onClick={() => onNavigate({ name: 'Create', initialSoundId: track.id })}
        >
          <Video size={14} /> {t.soundUseTrack}
        </TikNpButton>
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
  const { state, toggleLike, toggleSave, toggleFollow } = useTikNp();
  const { t } = useTikNpI18n();
  const post = state.posts.find((p) => p.id === postId);
  const postCreator = post ? state.creators.find((c) => c.id === post.creatorId) : undefined;
  const [isMuted, setIsMuted] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showGift, setShowGift] = useState(false);
  const [showAddPlaylist, setShowAddPlaylist] = useState(false);
  const [shareTarget, setShareTarget] = useState<ShareTargetPayload | null>(null);

  if (!post) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <TikNpEmptyState
          title={t.videoNotFound}
          subtitle={t.videoNotFoundSub}
          actionLabel={t.back}
          onAction={onBack}
        />
      </div>
    );
  }

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader
        onBack={onBack}
        title={formatT(t.videoDetailOwner, { username: post.creatorUsername })}
        subtitle={post.soundTitle}
        metaText={`${post.createdAtLabel} · ${post.visibility}`}
      />

      <div className="grid grid-cols-1 md:grid-cols-[minmax(280px,380px)_1fr] gap-6 items-start">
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

        <div className="rounded-3xl bg-[var(--bg-secondary)] glass-3d border border-[var(--border-color)] p-5 space-y-4">
          {postCreator && post.creatorId !== MY_USER_ID ? (
            <div className="space-y-2">
              <CreatorCard
                creator={postCreator}
                variant="compact"
                onOpenProfile={() => onNavigate({ name: 'UserProfile', creatorId: postCreator.id })}
                onToggleFollow={toggleFollow}
              />
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] px-1">
                <span>{post.createdAtLabel}</span>
                <span>{post.visibility}</span>
              </div>
            </div>
          ) : (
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
              <div className="flex items-center gap-2">
                {post.creatorId === MY_USER_ID && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'Create', editPostId: post.id })}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/40 text-[#25F4EE] text-xs font-bold hover:bg-[#25F4EE]/25 transition-colors cursor-pointer"
                  >
                    <Edit3 size={14} /> {t.editVideoBtn}
                  </button>
                )}
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {post.visibility}
                </span>
              </div>
            </div>
          )}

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
              onClick={() =>
                setShareTarget({
                  kind: 'video',
                  id: post.id,
                  postId: post.id,
                  title: `@${post.creatorUsername}: ${post.caption.slice(0, 64)}`,
                  subtitle: `${post.hashtags.join(' ')} on TikNP Nepal`,
                  shareUrl: `https://tiknp.np/video/${post.id}`,
                })
              }
              className="flex flex-col items-center gap-1 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[#25F4EE]/35 cursor-pointer btn-3d"
            >
              <Share2 size={18} className="text-[#25F4EE]" />
              <span className="font-mono-num text-xs font-bold">
                {formatCompactCount(post.sharesCount)}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGift(true)}
            className="w-full py-3 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#0A0A0F] font-bold text-sm cursor-pointer btn-3d"
          >
            {formatT(t.videoSendGiftTo, { username: post.creatorUsername })}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'Create', initialMode: 'duet', duetSourcePostId: post.id })}
              className="py-2.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Users size={14} className="text-[#B388FF]" /> {t.duetModeLabel}
            </button>
            <button
              type="button"
              onClick={() => setShowAddPlaylist(true)}
              className="py-2.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ListVideo size={14} className="text-[#25F4EE]" /> {t.playlistsAddBtn}
            </button>
          </div>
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
      <AddToPlaylistModal
        post={showAddPlaylist ? post : null}
        onClose={() => setShowAddPlaylist(false)}
      />
      <ShareSheetModal target={shareTarget} onClose={() => setShareTarget(null)} />
    </div>
  );
};
