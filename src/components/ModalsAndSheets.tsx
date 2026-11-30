import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  Clapperboard,
  Coins,
  Compass,
  Flag,
  Gift,
  Heart,
  Minus,
  Plus,
  Radio,
  Reply,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppRoute,
  CreatorGender,
  CreatorProfile,
  GiftCelebrationEvent,
  GiftCategory,
  GiftItem,
  VideoPost,
} from '../types/tiknp';
import {
  EXPENSE_GIFT_PACKAGES,
  formatCompactCount,
  getRarityColor,
  GIFT_CATALOG,
  GIFT_CATEGORIES,
  resolveCreatorGender,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { computeGiftCoinSplit } from '../engine/tiknpAlgorithms';
import {
  BackendHealthBadge,
  Coin3DBadge,
  CreatorAvatar,
  ThemeSelectorRow,
  VerifiedBadge,
} from './CommonComponents';

const SheetOverlay: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-md p-0 sm:p-4 scene-3d"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-secondary)] glass-3d gift-pop-3d border border-[var(--border-color)] overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-color)] shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const CommentsBottomSheet: React.FC<{
  post: VideoPost | null;
  onClose: () => void;
}> = ({ post, onClose }) => {
  const { state, addComment, toggleCommentLike } = useTikNp();
  const [text, setText] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; username: string } | null>(null);

  const postComments = useMemo(() => {
    if (!post) return [];
    return state.comments.filter((c) => c.postId === post.id);
  }, [post, state.comments]);

  const topLevel = useMemo(
    () => postComments.filter((c) => !c.parentCommentId),
    [postComments]
  );

  const repliesByParent = useMemo(() => {
    const map: Record<string, typeof postComments> = {};
    for (const c of postComments) {
      if (c.parentCommentId) {
        map[c.parentCommentId] = [...(map[c.parentCommentId] ?? []), c];
      }
    }
    return map;
  }, [postComments]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || !text.trim()) return;
    addComment(post.id, text, replyTarget?.id ?? null);
    setText('');
    setReplyTarget(null);
  };

  return (
    <SheetOverlay
      open={Boolean(post)}
      onClose={onClose}
      title={`${postComments.length} Comments`}
      subtitle={post ? `On @${post.creatorUsername}'s video` : undefined}
    >
      <div className="flex flex-col h-full max-h-[70vh]">
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {topLevel.length === 0 ? (
            <div className="text-center py-10 text-sm text-[var(--text-secondary)]">
              Be the first to drop a comment!
            </div>
          ) : (
            topLevel.map((comment) => {
              const replies = repliesByParent[comment.id] ?? [];
              return (
                <div key={comment.id} className="space-y-2.5">
                  <div className="flex items-start gap-3">
                    <CreatorAvatar displayName={comment.authorName} size={34} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[var(--text-primary)]">
                          @{comment.authorUsername}
                        </span>
                        <span className="text-[var(--text-secondary)]">{comment.createdAtLabel}</span>
                      </div>
                      <p className="text-sm text-[var(--text-primary)] mt-1 break-words">
                        {comment.text}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyTarget({ id: comment.id, username: comment.authorUsername })
                        }
                        className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        <Reply size={12} /> Reply
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCommentLike(comment.id)}
                      className="flex flex-col items-center gap-0.5 text-xs text-[var(--text-secondary)] cursor-pointer shrink-0"
                    >
                      <Heart
                        size={15}
                        className={comment.isLiked ? 'text-[#F23868]' : ''}
                        fill={comment.isLiked ? '#F23868' : 'none'}
                      />
                      <span className="font-mono-num text-[11px]">{comment.likesCount}</span>
                    </button>
                  </div>

                  {replies.length > 0 && (
                    <div className="pl-11 space-y-2 border-l border-[var(--border-color)] ml-4">
                      {replies.map((reply) => (
                        <div key={reply.id} className="flex items-start gap-2.5">
                          <CreatorAvatar displayName={reply.authorName} size={26} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-semibold text-[var(--text-primary)]">
                                @{reply.authorUsername}
                              </span>
                              <span className="text-[var(--text-secondary)]">
                                {reply.createdAtLabel}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-primary)] mt-0.5 break-words">
                              {reply.text}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCommentLike(reply.id)}
                            className="flex items-center gap-1 text-xs text-[var(--text-secondary)] cursor-pointer"
                          >
                            <Heart
                              size={13}
                              className={reply.isLiked ? 'text-[#F23868]' : ''}
                              fill={reply.isLiked ? '#F23868' : 'none'}
                            />
                            <span className="font-mono-num text-[11px]">{reply.likesCount}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-3 space-y-2"
        >
          {replyTarget && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[var(--bg-tertiary)] text-xs text-[var(--text-secondary)]">
              <span>Replying to @{replyTarget.username}</span>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="text-[var(--accent)] font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={replyTarget ? `Reply to @${replyTarget.username}...` : 'Add a comment...'}
              className="flex-1 px-4 py-2.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="w-10 h-10 rounded-full bg-[var(--accent)] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send size={16} />
            </button>
          </div>
        </form>
      </div>
    </SheetOverlay>
  );
};

export const SendCoinsBottomSheet: React.FC<{
  open: boolean;
  recipientName: string;
  recipientUsername: string;
  recipientGender?: CreatorGender;
  liveSessionId?: string;
  defaultTier?: 'short_feed' | 'live_premium';
  pkSide?: 'host' | 'opponent';
  pkOpponentName?: string;
  pkOpponentUsername?: string;
  onClose: () => void;
  onNavigateWallet: () => void;
}> = ({
  open,
  recipientName,
  recipientUsername,
  recipientGender,
  liveSessionId,
  defaultTier,
  pkSide,
  pkOpponentName,
  pkOpponentUsername,
  onClose,
  onNavigateWallet,
}) => {
  const { state, preferences, sendGift, sendGiftPackage } = useTikNp();
  const initialTab: 'short_feed' | 'live_premium' | 'all' =
    defaultTier ?? (liveSessionId ? 'live_premium' : 'short_feed');

  const [tierTab, setTierTab] = useState<'short_feed' | 'live_premium' | 'all'>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<'All' | GiftCategory>('All');
  const [selectedGift, setSelectedGift] = useState<GiftItem>(GIFT_CATALOG[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedSide, setSelectedSide] = useState<'host' | 'opponent'>(pkSide ?? 'host');

  const hasPkChoice = Boolean(pkOpponentName && pkOpponentUsername);
  const targetName =
    hasPkChoice && selectedSide === 'opponent' ? pkOpponentName! : recipientName;
  const targetUsername =
    hasPkChoice && selectedSide === 'opponent' ? pkOpponentUsername! : recipientUsername;

  const matchedCreator = useMemo(
    () =>
      state.creators.find(
        (c) => c.username.toLowerCase() === targetUsername.toLowerCase()
      ),
    [state.creators, targetUsername]
  );

  const resolvedGender: CreatorGender = useMemo(() => {
    if (matchedCreator?.gender) return matchedCreator.gender;
    if (recipientGender && selectedSide !== 'opponent') return recipientGender;
    return resolveCreatorGender(targetUsername, state.creators);
  }, [matchedCreator, recipientGender, selectedSide, state.creators, targetUsername]);

  const genderTargetForPackages: 'female' | 'male' =
    resolvedGender === 'female' ? 'female' : 'male';

  const recommendedPackages = useMemo(
    () => EXPENSE_GIFT_PACKAGES.filter((p) => p.targetGender === genderTargetForPackages),
    [genderTargetForPackages]
  );

  const primaryRecommendedPkg = useMemo(() => {
    const preferredBand = liveSessionId ? 'Weekly Social' : 'Daily Micro';
    return (
      recommendedPackages.find((p) => p.expenseBand === preferredBand) ??
      recommendedPackages[0]
    );
  }, [liveSessionId, recommendedPackages]);

  React.useEffect(() => {
    const resolvedTab: 'short_feed' | 'live_premium' | 'all' =
      defaultTier ?? (liveSessionId ? 'live_premium' : 'short_feed');
    setTierTab(resolvedTab);
    setCategoryFilter('All');
    const firstMatch =
      GIFT_CATALOG.find(
        (g) =>
          g.tier === resolvedTab &&
          (g.recommendedFor === genderTargetForPackages || g.recommendedFor === 'all')
      ) ??
      GIFT_CATALOG.find((g) => g.tier === resolvedTab) ??
      GIFT_CATALOG[0];
    setSelectedGift(firstMatch);
    setQuantity(1);
    if (pkSide) setSelectedSide(pkSide);
    else setSelectedSide('host');
  }, [pkSide, open, defaultTier, liveSessionId, genderTargetForPackages]);

  const visibleGifts = useMemo(() => {
    return GIFT_CATALOG.filter((g) => {
      if (tierTab !== 'all' && g.tier !== tierTab) return false;
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      return true;
    });
  }, [tierTab, categoryFilter]);

  const totalCost = selectedGift.coinCost * quantity;
  const coinSplit = useMemo(() => computeGiftCoinSplit(totalCost), [totalCost]);
  const canAffordSelected = preferences.coinBalance >= totalCost;

  const handleSend = () => {
    const ok = sendGift({
      gift: selectedGift,
      recipientName: targetName,
      recipientUsername: targetUsername,
      recipientGender: resolvedGender,
      liveSessionId,
      pkSide: hasPkChoice || pkSide ? selectedSide : undefined,
      quantity,
    });
    if (ok) {
      onClose();
    }
  };

  const handleSendPackage = (pkg: (typeof EXPENSE_GIFT_PACKAGES)[number]) => {
    const ok = sendGiftPackage({
      pkg,
      recipientName: targetName,
      recipientUsername: targetUsername,
      recipientGender: resolvedGender,
      liveSessionId,
      pkSide: hasPkChoice || pkSide ? selectedSide : undefined,
    });
    if (ok) {
      onClose();
    }
  };

  const genderBadgeText =
    resolvedGender === 'female'
      ? '♀ Female Creator'
      : resolvedGender === 'duo'
        ? '👥 Co-Ed Duo'
        : '♂ Male Creator';

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title="Send Gift & Packages"
      subtitle={`To ${targetName} (@${targetUsername})`}
    >
      <div className="p-5 space-y-4">
        {hasPkChoice && (
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setSelectedSide('host')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer truncate ${
                selectedSide === 'host'
                  ? 'bg-[#F23868] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              🔴 {recipientName}
            </button>
            <button
              type="button"
              onClick={() => setSelectedSide('opponent')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer truncate ${
                selectedSide === 'opponent'
                  ? 'bg-[#25F4EE] text-[#0A0A0F]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              ⚡ {pkOpponentName}
            </button>
          </div>
        )}

        {/* Creator Detail Analysis + Gender-Matched Quick Package */}
        {primaryRecommendedPkg && (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#231438] via-[#1B122E] to-[#12182C] border border-[#F23868]/35 card-3d space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    resolvedGender === 'female'
                      ? 'bg-[#F23868]/20 text-[#FF7AA2] border border-[#F23868]/40'
                      : 'bg-[#25F4EE]/15 text-[#25F4EE] border border-[#25F4EE]/35'
                  }`}
                >
                  {genderBadgeText}
                </span>
                {matchedCreator?.genreKey && (
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/80 text-[10px] font-semibold capitalize">
                    {matchedCreator.genreKey}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-bold text-[#FFD166]">
                {primaryRecommendedPkg.expenseBand} Pick
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-display text-xs font-extrabold text-white truncate">
                  {primaryRecommendedPkg.name}
                </div>
                <div className="text-[11px] text-[#A89EC4] truncate">
                  {primaryRecommendedPkg.tagline}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSendPackage(primaryRecommendedPkg)}
                className="shrink-0 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-[11px] font-extrabold btn-3d cursor-pointer whitespace-nowrap"
              >
                Send Pack • {primaryRecommendedPkg.totalCoins}🪙
              </button>
            </div>
          </div>
        )}

        {/* Balance Pill */}
        <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)]">
          <div className="flex items-center gap-2.5">
            <Coin3DBadge size={34} spin />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Your Sender Balance
              </div>
              <div className="font-mono-num font-extrabold text-sm text-[var(--text-primary)]">
                {preferences.coinBalance.toLocaleString()} coins
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateWallet();
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#FFD166] text-[#0A0A0F] text-xs font-extrabold hover:opacity-90 whitespace-nowrap cursor-pointer"
          >
            + Recharge
          </button>
        </div>

        {/* Tier Tabs: Short Feed (Small) | LIVE Premium | All */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          {[
            { id: 'short_feed' as const, label: 'Short Feed' },
            { id: 'live_premium' as const, label: 'LIVE Premium' },
            { id: 'all' as const, label: 'All Gifts' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTierTab(t.id);
                const first = GIFT_CATALOG.find(
                  (g) =>
                    (t.id === 'all' || g.tier === t.id) &&
                    (categoryFilter === 'All' || g.category === categoryFilter)
                );
                if (first) setSelectedGift(first);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tierTab === t.id
                  ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white shadow'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Gifted Category Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['All', ...GIFT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategoryFilter(cat);
                const first = GIFT_CATALOG.find(
                  (g) =>
                    (tierTab === 'all' || g.tier === tierTab) &&
                    (cat === 'All' || g.category === cat)
                );
                if (first) setSelectedGift(first);
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#25F4EE] text-[#090612]'
                  : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {visibleGifts.length === 0 ? (
          <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
            No gifts in this tier + category. Switch to All Gifts to view full Nepal catalog.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {visibleGifts.map((gift) => {
              const selected = selectedGift.id === gift.id;
              const rarityColor = getRarityColor(gift.rarity);
              const isGenderMatch = gift.recommendedFor === genderTargetForPackages;
              return (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => setSelectedGift(gift)}
                  className={`relative p-3 rounded-2xl border text-center card-3d cursor-pointer flex flex-col items-center ${
                    selected
                      ? 'border-[#F23868] bg-gradient-to-b from-[#F23868]/25 to-[#9B5DE5]/20 shadow-[0_0_22px_rgba(242,56,104,0.34)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[#9B5DE5]/60'
                  }`}
                >
                  {isGenderMatch && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-[1px] rounded-full text-[8px] font-extrabold bg-[#FFD166]/20 text-[#FFD166]">
                      {genderTargetForPackages === 'female' ? '♀ Match' : '♂ Match'}
                    </span>
                  )}
                  {gift.animated && (
                    <span
                      className="absolute top-1.5 right-1.5 px-1.5 py-[1px] rounded-full text-[8px] font-extrabold uppercase"
                      style={{ backgroundColor: `${rarityColor}25`, color: rarityColor }}
                    >
                      FX
                    </span>
                  )}
                  <span className="text-3xl drop-shadow mt-1">{gift.emoji}</span>
                  <div className="mt-1.5 font-semibold text-[11px] text-[var(--text-primary)] truncate w-full">
                    {gift.name}
                  </div>
                  <div className="text-[9px] text-[var(--text-secondary)] truncate w-full">
                    {gift.category}
                  </div>
                  <div className="mt-0.5 font-mono-num text-[11px] font-extrabold text-[#FFD166] inline-flex items-center gap-1">
                    <span>🪙</span>
                    <span>{gift.coinCost.toLocaleString()}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Gift + Live Sender-to-Receiver Coin Flow + Send CTA */}
        <div className="pt-2 border-t border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-2xl">{selectedGift.emoji}</span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {selectedGift.name}
                </div>
                <div className="text-[11px] font-mono-num text-[#FFD166]">
                  {selectedGift.coinCost} coin{selectedGift.coinCost > 1 ? 's' : ''} •{' '}
                  <span className="text-[var(--text-secondary)]">{selectedGift.category}</span>
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-2 py-1 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-7 h-7 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
              >
                <Minus size={13} />
              </button>
              <span className="font-mono-num text-xs font-extrabold w-6 text-center text-[var(--text-primary)]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                aria-label="Increase quantity"
                className="w-7 h-7 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[1, 5, 10, 25].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuantity(q)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono-num font-bold cursor-pointer ${
                    quantity === q
                      ? 'bg-[#F23868] text-white'
                      : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                  }`}
                >
                  ×{q}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono-num text-[var(--text-secondary)]">
              ≈ NPR {Math.max(1, Math.round(totalCost * 0.9)).toLocaleString()}
            </span>
          </div>

          {/* Double-Entry Coin Flow Preview */}
          <div className="px-3 py-2 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono-num font-bold text-[#F23868] truncate">
              You (-{coinSplit.senderDebitCoins.toLocaleString()} 🪙)
            </span>
            <span className="text-[var(--text-secondary)] shrink-0">→</span>
            <span className="font-mono-num font-bold text-[#22C55E] truncate">
              @{targetUsername} (+{coinSplit.receiverCreditCoins.toLocaleString()} 🪙 · {coinSplit.creatorSharePct}%)
            </span>
            {coinSplit.platformFeeCoins > 0 && (
              <span className="font-mono-num text-[10px] text-[var(--text-secondary)] shrink-0">
                Pool {coinSplit.platformFeeCoins}
              </span>
            )}
          </div>

          {canAffordSelected ? (
            <button
              type="button"
              onClick={handleSend}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm btn-3d cursor-pointer"
            >
              Send {selectedGift.name} ×{quantity} • {totalCost.toLocaleString()} coins
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateWallet();
              }}
              className="w-full py-3 rounded-full bg-[#FFD166] text-[#090612] font-display font-extrabold text-sm btn-3d cursor-pointer"
            >
              Need {(totalCost - preferences.coinBalance).toLocaleString()} more coins • Recharge
            </button>
          )}
        </div>
      </div>
    </SheetOverlay>
  );
};

export const GiftCelebrationOverlay: React.FC<{
  celebration: GiftCelebrationEvent | null;
  onDismiss: () => void;
}> = ({ celebration, onDismiss }) => {
  if (!celebration) return null;
  const fallbackSplit = computeGiftCoinSplit(celebration.totalCoins);
  const senderDebited = celebration.totalCoins ?? fallbackSplit.senderDebitCoins;
  const receiverCredited = celebration.receiverCreditedCoins ?? fallbackSplit.receiverCreditCoins;
  const hasPkSurge = (celebration.pkMultiplierApplied ?? 1) > 1;

  return (
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-md p-6 cursor-pointer scene-3d"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs rounded-3xl bg-gradient-to-b from-[#2A1848] via-[#150E26] to-[#0B0714] border border-[#F23868]/60 p-6 text-center text-white shadow-[0_0_55px_rgba(242,56,104,0.52)] gift-pop-3d space-y-3"
      >
        <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full bg-[#F23868]/35 blur-2xl" />
        <div className="relative z-10 flex items-center justify-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFD166]/20 border border-[#FFD166]/45 text-[#FFD166] text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles size={11} />
            {celebration.isPremium ? 'LIVE Premium Gift' : 'Short Feed Gift'}
          </span>
          {hasPkSurge && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#25F4EE]/20 border border-[#25F4EE]/50 text-[#25F4EE] text-[10px] font-extrabold uppercase tracking-wider">
              ⚡ {celebration.pkMultiplierApplied}× PK SURGE
            </span>
          )}
        </div>

        <div className="relative z-10 text-6xl py-1 float-3d drop-shadow-[0_10px_22px_rgba(255,209,102,0.6)]">
          {celebration.giftEmoji}
        </div>

        <div className="relative z-10 space-y-1">
          <div className="font-display font-extrabold text-base">
            @{celebration.senderUsername} sent {celebration.giftName}
            {celebration.quantity > 1 ? ` ×${celebration.quantity}` : ''}
          </div>
          <div className="text-xs text-white/75">To {celebration.recipientName}</div>
        </div>

        {/* Double-entry Coin Settlement Banner */}
        <div className="relative z-10 rounded-2xl bg-black/40 border border-white/10 px-3 py-2.5 space-y-1.5">
          <div className="flex items-center justify-center gap-2 font-mono-num font-extrabold text-xs">
            <span className="text-[#FF7AA2]">-{senderDebited.toLocaleString()}</span>
            <Coin3DBadge size={18} spin />
            <span className="text-white/60">→</span>
            <span className="text-[#22C55E]">+{receiverCredited.toLocaleString()}</span>
          </div>
          <div className="text-[10px] text-white/65">
            Sender deducted · Creator credited
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="relative z-10 w-full py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-bold text-xs btn-3d cursor-pointer"
        >
          Awesome!
        </button>
      </div>
    </div>
  );
};

export const CreateMenuBottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ open, onClose, onNavigate }) => (
  <SheetOverlay
    open={open}
    onClose={onClose}
    title="Create on TikNP"
    subtitle="Share a Nepal short video or start a LIVE stage"
  >
    <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 scene-3d">
      <button
        type="button"
        onClick={() => {
          onClose();
          onNavigate({ name: 'Create' });
        }}
        className="flex items-center gap-3.5 p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent)] text-left card-3d cursor-pointer"
      >
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F23868] to-[#FF7B54] text-white flex items-center justify-center shrink-0 tilt-badge-3d">
          <Video size={22} />
        </div>
        <div>
          <div className="font-display font-bold text-sm text-[var(--text-primary)]">
            Create Short Video
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">
            Record clip, upload video, LUT filters & Nepali sounds
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={() => {
          onClose();
          onNavigate({ name: 'GoLivePreview' });
        }}
        className="flex items-center gap-3.5 p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[#25F4EE] text-left card-3d cursor-pointer"
      >
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#9B5DE5] to-[#25F4EE] text-white flex items-center justify-center shrink-0 tilt-badge-3d">
          <Radio size={22} />
        </div>
        <div>
          <div className="font-display font-bold text-sm text-[var(--text-primary)]">
            Go LIVE Studio
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">
            Host live stage, set gift goal & invite up to 16 guests
          </div>
        </div>
      </button>
    </div>
  </SheetOverlay>
);

export const MoreMenuBottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ open, onClose, onNavigate }) => {
  const { preferences, unreadNotificationsCount } = useTikNp();

  const shortcuts: { label: string; route: AppRoute; icon: React.ReactNode; badge?: string }[] = [
    { label: 'Discover', route: { name: 'Discover' }, icon: <Compass size={18} /> },
    { label: 'LIVE Rooms', route: { name: 'LiveDiscovery' }, icon: <Radio size={18} className="text-[#F23868]" /> },
    { label: 'Notifications', route: { name: 'Notifications' }, icon: <Bell size={18} />, badge: unreadNotificationsCount > 0 ? String(unreadNotificationsCount) : undefined },
    { label: 'Coin Wallet', route: { name: 'Wallet' }, icon: <Wallet size={18} className="text-[#FFD166]" /> },
    { label: 'Gift Catalog', route: { name: 'GiftCatalog' }, icon: <Gift size={18} className="text-[#9B5DE5]" /> },
    { label: 'Creator Studio', route: { name: 'Studio' }, icon: <Clapperboard size={18} className="text-[#25F4EE]" /> },
    { label: 'Earnings', route: { name: 'Earnings' }, icon: <TrendingUp size={18} className="text-[#22C55E]" /> },
    { label: 'Settings', route: { name: 'Settings' }, icon: <Settings size={18} /> },
    { label: 'Backend Center', route: { name: 'BackendCenter' }, icon: <Activity size={18} /> },
  ];

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title="TikNP Quick Menu"
      subtitle={`@${preferences.myUsername} • ${preferences.isGuest ? 'Guest Preview' : 'Signed In'}`}
    >
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FFD166]/15 border border-[#FFD166]/35 text-xs font-bold text-[#FFD166]">
            <Coins size={14} />
            <span className="font-mono-num">
              {preferences.hideBalance ? '••••••' : `${preferences.coinBalance.toLocaleString()} coins`}
            </span>
          </div>
          <BackendHealthBadge
            onClick={() => {
              onClose();
              onNavigate({ name: 'BackendCenter' });
            }}
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Theme Appearance
          </div>
          <ThemeSelectorRow />
        </div>

        <div className="grid grid-cols-3 gap-2.5 scene-3d">
          {shortcuts.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onClose();
                onNavigate(item.route);
              }}
              className="relative flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent)] card-3d cursor-pointer"
            >
              {item.badge && (
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-[#F23868] text-white text-[10px] font-bold">
                  {item.badge}
                </span>
              )}
              <div className="text-[var(--text-primary)]">{item.icon}</div>
              <span className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </SheetOverlay>
  );
};

export const SupportersBottomSheet: React.FC<{
  open: boolean;
  sessionId: string;
  onClose: () => void;
}> = ({ open, sessionId, onClose }) => {
  const { getSupporters } = useTikNp();
  const supporters = getSupporters(sessionId);

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title="Top Room Supporters"
      subtitle="Coin contributions during this LIVE session"
    >
      <div className="p-5 space-y-3">
        {supporters.length === 0 ? (
          <div className="text-center py-8 text-sm text-[var(--text-secondary)]">
            No gifts sent yet. Be the first supporter!
          </div>
        ) : (
          supporters.map((s, idx) => (
            <div
              key={s.username}
              className="flex items-center justify-between p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-full bg-[var(--bg-tertiary)] font-mono-num text-xs font-bold flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  #{idx + 1}
                </div>
                <CreatorAvatar displayName={s.displayName} size={36} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {s.displayName}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">@{s.username}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-lg">{s.topGiftEmoji}</span>
                <span className="font-mono-num text-xs font-bold text-[#FFD166]">
                  {s.coinsContributed.toLocaleString()} coins
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </SheetOverlay>
  );
};

const REPORT_REASONS = [
  'Spam or misleading engagement',
  'Harassment or hate speech',
  'Intellectual property or repost',
  'Unsafe or dangerous challenge',
  'Scam or fraudulent promotion',
];

export const ReportBottomSheet: React.FC<{
  open: boolean;
  targetLabel: string;
  onClose: () => void;
}> = ({ open, targetLabel, onClose }) => {
  const { reportContent } = useTikNp();
  const [selected, setSelected] = useState(REPORT_REASONS[0]);

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title="Report Content"
      subtitle={`Target: ${targetLabel}`}
    >
      <div className="p-5 space-y-4">
        <div className="space-y-2">
          {REPORT_REASONS.map((reason) => (
            <button
              key={reason}
              type="button"
              onClick={() => setSelected(reason)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left text-sm cursor-pointer ${
                selected === reason
                  ? 'border-[#EF4444] bg-[#EF4444]/10 text-[var(--text-primary)] font-semibold'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
              }`}
            >
              <span>{reason}</span>
              <Flag size={14} className={selected === reason ? 'text-[#EF4444]' : 'opacity-40'} />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            reportContent(targetLabel, selected);
            onClose();
          }}
          className="w-full py-3 rounded-full bg-[#EF4444] text-white text-sm font-bold hover:opacity-90 cursor-pointer"
        >
          Submit Safety Report
        </button>
      </div>
    </SheetOverlay>
  );
};

export const ConnectionsBottomSheet: React.FC<{
  open: boolean;
  initialTab?: 'followers' | 'following';
  onClose: () => void;
  onOpenCreator: (creator: CreatorProfile) => void;
}> = ({ open, initialTab = 'following', onClose, onOpenCreator }) => {
  const { state, toggleFollow } = useTikNp();
  const [tab, setTab] = useState<'followers' | 'following'>(initialTab);

  const list = useMemo(() => {
    if (tab === 'following') return state.creators.filter((c) => c.isFollowing && !c.isBlocked);
    return state.creators.filter((c) => !c.isBlocked);
  }, [state.creators, tab]);

  return (
    <SheetOverlay open={open} onClose={onClose} title="Creator Connections">
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          {(['following', 'followers'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-2 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                tab === t
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {list.length === 0 ? (
            <div className="text-center py-8 text-sm text-[var(--text-secondary)]">
              No creators in this list yet.
            </div>
          ) : (
            list.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCreator(c);
                  }}
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                >
                  <CreatorAvatar displayName={c.displayName} size={40} isLive={c.isLiveNow} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {c.displayName}
                      </span>
                      {c.verified && <VerifiedBadge size={13} />}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      @{c.username} • {formatCompactCount(c.followersCount)} followers
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFollow(c.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    c.isFollowing
                      ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-color)]'
                      : 'bg-[var(--accent)] text-white'
                  }`}
                >
                  {c.isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </SheetOverlay>
  );
};

export const HelpGuidelinesDialog: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => (
  <SheetOverlay
    open={open}
    onClose={onClose}
    title="TikNP Safety & Creator Guidelines"
    subtitle="Community standards for Nepal creators & viewers"
  >
    <div className="p-5 space-y-4 text-sm text-[var(--text-secondary)]">
      <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
        <ShieldCheck size={20} className="text-[#22C55E] shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-[var(--text-primary)]">Respectful Nepal Community</div>
          <p className="text-xs mt-1">
            Keep videos, LIVE chats, and comments welcoming. Harassment, hate speech, and impersonation are removed.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
        <Award size={20} className="text-[#FFD166] shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-[var(--text-primary)]">Coins & Creator Payout Policy</div>
          <p className="text-xs mt-1">
            Coin recharges include a 10% platform service fee notice for Khalti & eSewa. Creator cash-out remains paused during Nepal compliance review.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
        <Users size={20} className="text-[#25F4EE] shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-[var(--text-primary)]">Multi-Guest LIVE Safety</div>
          <p className="text-xs mt-1">
            LIVE hosts can invite up to 16 creators onto the stage, mute microphones, or remove guests at any moment.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
        <UserPlus size={20} className="text-[var(--accent)] shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-[var(--text-primary)]">Creator Support</div>
          <p className="text-xs mt-1">
            Need help with your account or safety report? Contact support@tiknp.np from your registered email.
          </p>
        </div>
      </div>
    </div>
  </SheetOverlay>
);
