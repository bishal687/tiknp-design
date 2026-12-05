import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Flame,
  Globe2,
  Hash,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  NepalTrendingTopicFocus,
  NepalTrendingTopicItem,
  NepalTrendingTopicsResult,
} from '../types/aiStudio';
import { fetchNepalTrendingTopics } from '../services/aiStudioClient';
import { useTikNpI18n } from '../i18n/translations';
import { TikNpButton, TikNpCard } from './DesignSystem';

function extractHost(uri: string): string {
  try {
    return new URL(uri).hostname.replace(/^www\./, '');
  } catch {
    return uri;
  }
}

export const TrendingTopicsGroundingWidget: React.FC<{
  isOnline: boolean;
  onSelectHashtag: (tag: string) => void;
  onLiveSearchTopic: (query: string) => void;
  onTopicsLoaded?: (topics: NepalTrendingTopicItem[]) => void;
}> = ({ isOnline, onSelectHashtag, onLiveSearchTopic, onTopicsLoaded }) => {
  const { t, isNe } = useTikNpI18n();
  const [focus, setFocus] = useState<NepalTrendingTopicFocus>('all');
  const [data, setData] = useState<NepalTrendingTopicsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasFetchedInitialRef = useRef(false);

  const loadTrendingTopics = useCallback(
    async (nextFocus: NepalTrendingTopicFocus) => {
      if (!isOnline) {
        setError(t.discoverLiveOfflineError);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetchNepalTrendingTopics({
          focus: nextFocus,
          languageHint: isNe ? 'ne' : 'en',
        });
        setData(res);
        const safeTopics = Array.isArray(res?.topics) ? res.topics : [];
        if (onTopicsLoaded && safeTopics.length > 0) {
          onTopicsLoaded(safeTopics);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t.discoverTrendingTopicsError
        );
      } finally {
        setLoading(false);
      }
    },
    [isNe, isOnline, onTopicsLoaded, t.discoverLiveOfflineError, t.discoverTrendingTopicsError]
  );

  useEffect(() => {
    if (hasFetchedInitialRef.current || !isOnline) return;
    hasFetchedInitialRef.current = true;
    void loadTrendingTopics('all');
  }, [isOnline, loadTrendingTopics]);

  const focusTabs: Array<{ id: NepalTrendingTopicFocus; label: string }> = [
    { id: 'all', label: t.discoverLiveCatAll },
    { id: 'news', label: t.discoverLiveCatNews },
    { id: 'entertainment', label: t.discoverTopicsFocusEnt },
    { id: 'sports', label: t.discoverTopicsFocusSports },
    { id: 'culture', label: t.discoverTopicsFocusCulture },
  ];

  return (
    <TikNpCard
      level={2}
      className="p-4 sm:p-5 space-y-3.5 border-[var(--border-color)] bg-gradient-to-r from-[#F23868]/10 via-[var(--bg-secondary)] to-[#FFD166]/10"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Flame size={17} className="text-[#F23868] shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
              {t.discoverTrendingTopicsTitle}
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#25F4EE]/15 text-[#25F4EE] border border-[#25F4EE]/30">
              {t.discoverLiveGroundedBadge}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {t.discoverTrendingTopicsSub}
          </p>
        </div>

        <TikNpButton
          size="sm"
          variant="secondary"
          disabled={loading || !isOnline}
          onClick={() => void loadTrendingTopics(focus)}
        >
          {loading ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <RefreshCw size={13} />
          )}
          {t.discoverTrendingTopicsRefresh}
        </TikNpButton>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {focusTabs.map((item) => {
          const active = focus === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={loading}
              onClick={() => {
                setFocus(item.id);
                void loadTrendingTopics(item.id);
              }}
              className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                active
                  ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white shadow'
                  : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-2xl bg-[var(--bg-primary)]/75 border border-[var(--border-color)] animate-pulse space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-4 w-28 rounded-full bg-white/10" />
                <div className="h-3.5 w-14 rounded-full bg-white/10" />
              </div>
              <div className="h-3.5 w-3/4 rounded bg-white/10" />
              <div className="h-3 w-full rounded bg-white/5" />
            </div>
          ))}
        </div>
      )}

      {/* Error / Configuration Needed State */}
      {error && !loading && (
        <div className="p-3.5 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/35 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 text-[#FCA5A5] font-semibold min-w-0">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
          {isOnline && (
            <TikNpButton
              size="sm"
              variant="secondary"
              onClick={() => void loadTrendingTopics(focus)}
            >
              <RefreshCw size={12} /> {t.discoverVoiceRetryBtn}
            </TikNpButton>
          )}
        </div>
      )}

      {/* Grounded Trending Hashtags List */}
      {!loading && !error && data && (
        <div className="space-y-3">
          {Array.isArray(data.topics) && data.topics.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {data.topics.map((topic, idx) => (
                <div
                  key={topic.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-primary)]/90 border border-[var(--border-color)] hover:border-[#25F4EE]/60 transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectHashtag(topic.hashtag)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F23868]/15 border border-[#F23868]/35 text-[#F23868] text-xs font-extrabold hover:bg-[#F23868]/25 cursor-pointer truncate max-w-[70%]"
                      >
                        <Hash size={11} className="shrink-0" />
                        <span className="truncate">{topic.hashtag.replace(/^#/, '')}</span>
                      </button>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[#FFD166] shrink-0">
                        #{idx + 1} · {topic.category}
                      </span>
                    </div>

                    <div className="font-display text-sm font-bold text-[var(--text-primary)] leading-snug">
                      {topic.title}
                    </div>
                    {topic.context && (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {topic.context}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/60">
                    <button
                      type="button"
                      onClick={() => onSelectHashtag(topic.hashtag)}
                      className="text-[11px] font-bold text-[var(--text-secondary)] hover:text-[#25F4EE] cursor-pointer"
                    >
                      {t.discoverTrendingExploreTag}
                    </button>
                    <button
                      type="button"
                      onClick={() => onLiveSearchTopic(`${topic.title} Nepal`)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#25F4EE] hover:underline cursor-pointer"
                    >
                      <Search size={11} /> {t.discoverTrendingLiveNews}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : data.summary ? (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)]/90 border border-[var(--border-color)] text-xs text-[var(--text-primary)] leading-relaxed">
              {data.summary}
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)]/80 border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
              {t.discoverTrendingTopicsEmpty}
            </div>
          )}

          {Array.isArray(data.sources) && data.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] inline-flex items-center gap-1">
                <Globe2 size={11} className="text-[#25F4EE]" />
                {t.discoverLiveSourcesTitle}:
              </span>
              {data.sources.slice(0, 4).map((src) => (
                <a
                  key={src.uri}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[#25F4EE]"
                >
                  <span className="truncate max-w-[140px]">{extractHost(src.uri)}</span>
                  <ExternalLink size={9} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </TikNpCard>
  );
};
