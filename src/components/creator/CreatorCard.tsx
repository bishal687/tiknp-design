import React, { useCallback, useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Check, Gift, MessageCircle, UserPlus } from 'lucide-react';
import { CreatorProfile } from '../../types/tiknp';
import { formatCompactCount, getGenreCoverUrl } from '../../data/seedData';
import { useTikNp } from '../../context/TikNpContext';
import { triggerHaptic } from '../../services/tiknpEffects';
import { translateGenre, useTikNpI18n } from '../../i18n/translations';
import { CreatorAvatar, LivePulseBadge, VerifiedBadge } from '../CommonComponents';

export interface CreatorCardProps {
  creator: CreatorProfile;
  variant?: 'card' | 'compact' | 'hero';
  subtitleReason?: string;
  onOpenProfile?: () => void;
  onToggleFollow: (creatorId: string) => void;
  onMessage?: () => void;
  onSendGift?: () => void;
  extraActions?: React.ReactNode;
  socialLinks?: React.ReactNode;
  isLiveAction?: React.ReactNode;
  className?: string;
}

export const CreatorCard: React.FC<CreatorCardProps> = ({
  creator,
  variant = 'card',
  subtitleReason,
  onOpenProfile,
  onToggleFollow,
  onMessage,
  onSendGift,
  extraActions,
  socialLinks,
  isLiveAction,
  className = '',
}) => {
  const { preferences } = useTikNp();
  const { t } = useTikNpI18n();
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Framer Motion pointer-driven 3D tilt + specular sheen coordinates
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(25);

  const springConfig = { stiffness: 260, damping: 22, mass: 0.6 };
  const smoothX = useSpring(pointerX, springConfig);
  const smoothY = useSpring(pointerY, springConfig);
  const smoothSheenX = useSpring(sheenX, { stiffness: 200, damping: 24 });
  const smoothSheenY = useSpring(sheenY, { stiffness: 200, damping: 24 });

  const tiltDeg = variant === 'hero' ? 2.5 : variant === 'compact' ? 4 : 6.5;
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [tiltDeg, -tiltDeg]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-tiltDeg, tiltDeg]);
  const avatarParallaxX = useTransform(smoothX, [-0.5, 0.5], [-3.5, 3.5]);
  const avatarParallaxY = useTransform(smoothY, [-0.5, 0.5], [-3.5, 3.5]);
  const specularSheen = useMotionTemplate`radial-gradient(280px circle at ${smoothSheenX}% ${smoothSheenY}%, rgba(255, 255, 255, 0.12), transparent 65%)`;

  const disableTilt =
    shouldReduceMotion || preferences.powerEfficiencyForced;

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (disableTilt) return;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerX.set(nx);
      pointerY.set(ny);
      sheenX.set((nx + 0.5) * 100);
      sheenY.set((ny + 0.5) * 100);
    },
    [disableTilt, pointerX, pointerY, sheenX, sheenY]
  );

  const handleMouseLeave = useCallback(() => {
    pointerX.set(0);
    pointerY.set(0);
    sheenX.set(50);
    sheenY.set(25);
  }, [pointerX, pointerY, sheenX, sheenY]);

  const hoverScale = disableTilt ? 1 : variant === 'hero' ? 1.008 : 1.022;
  const hoverLiftY = disableTilt ? 0 : variant === 'hero' ? -2 : -4;

  const coverUrl = getGenreCoverUrl(creator.genreKey);
  const genreLabel = translateGenre(creator.genreKey, t);
  const genderLabel =
    creator.gender === 'female'
      ? t.sendGiftGenderFemale
      : creator.gender === 'duo'
        ? t.sendGiftGenderDuo
        : t.sendGiftGenderMale;

  const handleFollowClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    triggerHaptic('button3d', preferences.hapticsEnabled);
    onToggleFollow(creator.id);
  };

  if (variant === 'compact') {
    return (
      <div className={`scene-3d ${className}`}>
        <motion.div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={
            disableTilt
              ? undefined
              : {
                  rotateX,
                  rotateY,
                  transformPerspective: 1050,
                  transformStyle: 'preserve-3d',
                }
          }
          whileHover={{ scale: hoverScale, y: hoverLiftY }}
          whileTap={disableTilt ? undefined : { scale: 0.99 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="creator-card-3d rounded-2xl p-3 flex items-center justify-between gap-3 overflow-hidden"
        >
          {!disableTilt && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0"
              style={{ background: specularSheen }}
            />
          )}

          <button
            type="button"
            onClick={onOpenProfile}
            disabled={!onOpenProfile}
            className={`relative z-10 flex items-center gap-3 min-w-0 flex-1 text-left ${
              onOpenProfile ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <div className="creator-avatar-plinth-3d shrink-0">
              <CreatorAvatar
                displayName={creator.displayName}
                size={42}
                isLive={creator.isLiveNow}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                  {creator.displayName}
                </span>
                {creator.verified && <VerifiedBadge size={13} />}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                @{creator.username} · {creator.location}
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px] font-mono-num text-[var(--text-secondary)] truncate">
                <span>
                  <strong className="text-[var(--text-primary)]">
                    {formatCompactCount(creator.followersCount)}
                  </strong>{' '}
                  {t.followers}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-[var(--secondary-accent)]">
                    {formatCompactCount(creator.likesCount)}
                  </strong>{' '}
                  {t.notifCatLikes}
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={handleFollowClick}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer btn-3d ${
              creator.isFollowing
                ? 'bg-[var(--surface-3)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--secondary-accent)]'
                : 'bg-gradient-to-r from-[#F23868] to-[#FF3158] text-white'
            }`}
          >
            {creator.isFollowing ? (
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
        </motion.div>
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div className={`scene-3d ${className}`}>
        <motion.div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={
            disableTilt
              ? undefined
              : {
                  rotateX,
                  rotateY,
                  transformPerspective: 1150,
                  transformStyle: 'preserve-3d',
                }
          }
          whileHover={{ scale: hoverScale, y: hoverLiftY }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="creator-card-3d creator-card-3d-hero rounded-3xl overflow-hidden"
        >
          {!disableTilt && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20"
              style={{ background: specularSheen }}
            />
          )}

          {/* Tier 1: Elevated Genre Cover Horizon */}
          <div
            className="relative h-28 sm:h-36 w-full overflow-hidden"
            style={{
              background:
                'linear-gradient(135deg, rgba(242,56,104,0.28), rgba(155,93,229,0.28), rgba(37,244,238,0.16))',
            }}
          >
            <img
              src={coverUrl}
              alt={creator.displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/35 to-[var(--surface-1)]" />
            {creator.isLiveNow && (
              <div className="absolute top-3.5 right-4 z-10">
                <LivePulseBadge />
              </div>
            )}
          </div>

          {/* Tier 2 & 3: Avatar Plinth + Identity + Quick Stats Pedestal */}
          <div className="px-5 sm:px-7 pb-6 -mt-12 relative z-10 flex flex-col items-center text-center space-y-4">
            <div className="creator-avatar-plinth-3d">
              <CreatorAvatar
                displayName={creator.displayName}
                size={88}
                isLive={creator.isLiveNow}
                genreKey={creator.genreKey}
              />
            </div>

            <div className="space-y-1 max-w-lg">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
                  {creator.displayName}
                </h1>
                {creator.verified && <VerifiedBadge size={18} />}
              </div>
              <div className="flex items-center justify-center gap-1.5 flex-wrap text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">@{creator.username}</span>
                <span aria-hidden="true">·</span>
                <span>{creator.location}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{genreLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{genderLabel}</span>
              </div>
              {creator.bio && (
                <p className="text-sm text-[var(--text-secondary)] pt-1.5 leading-relaxed">
                  {creator.bio}
                </p>
              )}
            </div>

            {socialLinks}

            {/* Quick Stats 3D Stepped Plinth */}
            <div className="creator-plinth-3d w-full max-w-md rounded-2xl grid grid-cols-3 divide-x divide-[var(--border-color)] py-3 px-2">
              <div className="px-2">
                <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                  {formatCompactCount(creator.followingCount)}
                </div>
                <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {t.following}
                </div>
              </div>
              <div className="px-2">
                <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--accent)]">
                  {formatCompactCount(creator.followersCount)}
                </div>
                <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {t.followers}
                </div>
              </div>
              <div className="px-2">
                <div className="font-mono-num text-base sm:text-lg font-extrabold text-[var(--secondary-accent)]">
                  {formatCompactCount(creator.likesCount)}
                </div>
                <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {t.notifCatLikes}
                </div>
              </div>
            </div>

            {/* Action Dock */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleFollowClick}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer btn-3d ${
                  creator.isFollowing
                    ? 'bg-[var(--surface-3)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--secondary-accent)]'
                    : 'bg-gradient-to-r from-[#F23868] to-[#FF3158] text-white'
                }`}
              >
                {creator.isFollowing ? (
                  <>
                    <Check size={14} className="text-[var(--secondary-accent)]" strokeWidth={2.8} />
                    <span>{t.following}</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={14} />
                    <span>{t.follow}</span>
                  </>
                )}
              </button>

              {onMessage && (
                <button
                  type="button"
                  onClick={onMessage}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-[var(--surface-2)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[var(--secondary-accent)] whitespace-nowrap cursor-pointer transition-colors"
                >
                  <MessageCircle size={14} /> {t.profileMessage}
                </button>
              )}

              {onSendGift && (
                <button
                  type="button"
                  onClick={onSendGift}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-[#FFD166] text-[#090612] text-xs font-extrabold whitespace-nowrap cursor-pointer btn-3d"
                >
                  <Gift size={14} /> {t.feedSendGift}
                </button>
              )}

              {extraActions}
              {isLiveAction}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // Default: Multi-layered 3D Grid Card with Framer Motion mouse-hover tilt & scale-up
  return (
    <div className={`scene-3d h-full ${className}`}>
      <motion.article
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={
          disableTilt
            ? undefined
            : {
                rotateX,
                rotateY,
                transformPerspective: 1050,
                transformStyle: 'preserve-3d',
              }
        }
        whileHover={{ scale: hoverScale, y: hoverLiftY }}
        whileTap={disableTilt ? undefined : { scale: 0.992 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="creator-card-3d rounded-3xl overflow-hidden flex flex-col justify-between h-full"
      >
        {!disableTilt && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{ background: specularSheen }}
          />
        )}

        <div className="relative z-10">
          {/* Elevated Atmospheric Cover Ribbon */}
          <div
            className="relative h-16 w-full overflow-hidden"
            style={{
              background:
                'linear-gradient(135deg, rgba(242,56,104,0.24), rgba(155,93,229,0.22), rgba(37,244,238,0.16))',
            }}
          >
            <img
              src={coverUrl}
              alt={creator.displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/30 to-[var(--surface-1)]" />
            {creator.isLiveNow && (
              <div className="absolute top-2.5 right-3 z-10">
                <LivePulseBadge />
              </div>
            )}
          </div>

          {/* Identity Header + Floating 3D Avatar Plinth */}
          <div className="px-4 -mt-7 relative z-10 flex items-end justify-between gap-2.5">
            <motion.div
              style={disableTilt ? undefined : { x: avatarParallaxX, y: avatarParallaxY }}
              className="creator-avatar-plinth-3d shrink-0"
            >
              <CreatorAvatar
                displayName={creator.displayName}
                size={54}
                isLive={creator.isLiveNow}
                genreKey={creator.genreKey}
                onClick={onOpenProfile}
              />
            </motion.div>

            <button
              type="button"
              onClick={handleFollowClick}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer btn-3d ${
                creator.isFollowing
                  ? 'bg-[var(--surface-3)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--secondary-accent)]'
                  : 'bg-gradient-to-r from-[#F23868] to-[#FF3158] text-white'
              }`}
            >
              {creator.isFollowing ? (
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
          </div>

          {/* Creator Name, Verified Badge & Unboxed Metadata */}
          <button
            type="button"
            onClick={onOpenProfile}
            disabled={!onOpenProfile}
            className={`w-full px-4 pt-3 text-left block ${
              onOpenProfile ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="font-display text-base font-extrabold text-[var(--text-primary)] truncate">
                {creator.displayName}
              </h3>
              {creator.verified && <VerifiedBadge size={15} />}
            </div>

            <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
              <span>@{creator.username}</span>
              <span aria-hidden="true"> · </span>
              <span>{creator.location}</span>
              <span aria-hidden="true"> · </span>
              <span className="capitalize">{genreLabel}</span>
              {subtitleReason && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-[var(--secondary-accent)] font-medium">{subtitleReason}</span>
                </>
              )}
            </div>

            {creator.bio && (
              <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mt-2 leading-relaxed">
                {creator.bio}
              </p>
            )}
          </button>
        </div>

        {/* Stepped 3D Quick Stats Plinth — Followers & Likes */}
        <div className="relative z-10 px-4 pb-4 pt-3">
          <div className="creator-plinth-3d rounded-2xl grid grid-cols-2 divide-x divide-[var(--border-color)] py-2.5 text-center">
            <div className="px-2">
              <div className="font-mono-num text-sm font-extrabold text-[var(--text-primary)]">
                {formatCompactCount(creator.followersCount)}
              </div>
              <div className="text-[10px] font-medium text-[var(--text-secondary)] truncate">
                {t.followers}
              </div>
            </div>
            <div className="px-2">
              <div className="font-mono-num text-sm font-extrabold text-[var(--secondary-accent)]">
                {formatCompactCount(creator.likesCount)}
              </div>
              <div className="text-[10px] font-medium text-[var(--text-secondary)] truncate">
                {t.notifCatLikes}
              </div>
            </div>
          </div>
        </div>
      </motion.article>
    </div>
  );
};
