import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flag, Play, UserPlus, X } from 'lucide-react';
import { CreatorProfile, VideoPost } from '../types/tiknp';
import { formatCompactCount, getGenreCoverUrl } from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { translateGenre, useTikNpI18n } from '../i18n/translations';
import { CreatorAvatar, VerifiedBadge } from './CommonComponents';

/**
 * TikTok-style creator quick-view popup shown when tapping a feed avatar.
 * Shows bio, follower/following/likes counts, and a recent-videos grid.
 */
export const CreatorQuickViewModal: React.FC<{
  creator: CreatorProfile | null;
  posts: VideoPost[];
  onClose: () => void;
  onOpenFullProfile: (creatorId: string) => void;
}> = ({ creator, posts, onClose, onOpenFullProfile }) => {
  const { toggleFollow } = useTikNp();
  const { t } = useTikNpI18n();
  const [showReportHint, setShowReportHint] = useState(false);

  useEffect(() => {
    setShowReportHint(false);
  }, [creator?.id]);

  useEffect(() => {
    if (!creator) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [creator, onClose]);

  const recentPosts = useMemo(() => {
    if (!creator) return [];
    return posts
      .filter((p) => p.creatorId === creator.id && !p.isDraft)
      .sort((a, b) => b.createdAtEpoch - a.createdAtEpoch)
      .slice(0, 6);
  }, [creator, posts]);

  if (!creator || typeof document === 'undefined') return null;

  const isFollowing = creator.isFollowing;
  const genreLabel = translateGenre(creator.genreKey, t);
  const totalLikes = recentPosts.reduce((sum, p) => sum + p.likesCount, 0);

  const handleFollow = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFollow(creator.id);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={creator.displayName}
      onClick={onClose}
      className="fixed inset-0 z-[var(--z-modal-base)] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[86dvh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-[0_28px_70px_rgba(0,0,0,0.75)] gift-pop-3d"
      >
        {/* Header with genre cover backdrop */}
        <div className="relative h-24 overflow-hidden">
          <img
            src={getGenreCoverUrl(creator.genreKey)}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[var(--bg-secondary)]" />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <X size={15} />
          </button>
        </div>

        {/* Identity */}
        <div className="px-5 -mt-9 relative z-[var(--z-stage)] flex flex-col items-center text-center">
          <div className="rounded-full ring-2 ring-[var(--bg-secondary)]">
            <CreatorAvatar displayName={creator.displayName} size={68} isLive={creator.isLiveNow} />
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <h3 className="font-display text-base font-extrabold text-[var(--text-primary)]">
              {creator.displayName}
            </h3>
            {creator.verified && <VerifiedBadge size={15} />}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            @{creator.username} · {creator.location} · {genreLabel}
          </div>
          {creator.bio && (
            <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3">
              {creator.bio}
            </p>
          )}
        </div>

        {/* Stats Row */}
        <div className="px-5 mt-4">
          <div className="rounded-2xl grid grid-cols-3 divide-x divide-[var(--border-color)] bg-[var(--bg-primary)] border border-[var(--border-color)] py-2.5 text-center">
            <div>
              <div className="font-mono-num text-sm font-extrabold text-[var(--text-primary)]">
                {formatCompactCount(creator.followingCount)}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">{t.following}</div>
            </div>
            <div>
              <div className="font-mono-num text-sm font-extrabold text-[var(--accent)]">
                {formatCompactCount(creator.followersCount)}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">{t.followers}</div>
            </div>
            <div>
              <div className="font-mono-num text-sm font-extrabold text-[var(--secondary-accent)]">
                {formatCompactCount(creator.likesCount + totalLikes)}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">{t.notifCatLikes}</div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-5 mt-3 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleFollow}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-5 py-1.5 rounded-full text-xs font-bold cursor-pointer btn-3d whitespace-nowrap ${
              isFollowing
                ? 'bg-[var(--surface-3)] border border-[var(--border-color)] text-[var(--text-primary)]'
                : 'bg-gradient-to-r from-[#F23868] to-[#FF3158] text-white'
            }`}
          >
            {isFollowing ? (
              <>
                <Check size={13} className="text-[var(--secondary-accent)]" strokeWidth={2.8} />
                <span>{t.following}</span>
              </>
            ) : (
              <>
                <UserPlus size={13} />
                <span>{t.follow}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenFullProfile(creator.id)}
            className="inline-flex items-center justify-center min-h-[40px] px-5 py-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--secondary-accent)] cursor-pointer whitespace-nowrap"
          >
            View Profile
          </button>
          <button
            type="button"
            onClick={() => setShowReportHint(true)}
            aria-label={t.reportBtn}
            title={t.reportBtn}
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[#EF4444] hover:border-[#EF4444]/60 cursor-pointer transition-colors"
          >
            <Flag size={13} />
          </button>
        </div>
        {showReportHint && (
          <p className="px-5 mt-2 text-center text-[11px] text-[var(--text-secondary)]">
            {t.reportBtn}: open the full profile, then use the report action there.
          </p>
        )}

        {/* Recent Videos */}
        <div className="px-5 pt-4 pb-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
            {t.feedUpNextTab}
          </div>
          {recentPosts.length === 0 ? (
            <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
              {t.feedUpNextEmpty}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {recentPosts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenFullProfile(creator.id)}
                  className="relative rounded-xl overflow-hidden aspect-[9/14] bg-[var(--bg-tertiary)] group cursor-pointer"
                >
                  <img
                    src={getGenreCoverUrl(p.genreKey)}
                    alt={p.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center gap-1 text-[9px] font-mono-num font-bold text-white">
                    <Play size={9} fill="currentColor" />
                    {formatCompactCount(p.viewsCount)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
