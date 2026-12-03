import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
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
  Play,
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
  ExpenseGiftPackage,
  GiftCelebrationEvent,
  GiftCategory,
  GiftItem,
  VideoPost,
} from '../types/tiknp';
import {
  EXPENSE_GIFT_PACKAGES,
  getRarityColor,
  GIFT_CATALOG,
  GIFT_CATEGORIES,
  resolveCreatorGender,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { computeGiftCoinSplit } from '../engine/tiknpAlgorithms';
import { giftAnimationEngine } from '../engine/GiftAnimationEngine';
import { triggerHaptic, triggerNepaliFolkHaptic } from '../services/tiknpEffects';
import { formatT, translateCategory, useTikNpI18n } from '../i18n/translations';
import { GiftAnimationStage } from './GiftAnimationStage';
import {
  BackendHealthBadge,
  Coin3DBadge,
  CreatorAvatar,
  ThemeSelectorRow,
} from './CommonComponents';
import { CreatorCard } from './creator/CreatorCard';

const SheetOverlay: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, footer, children }) => {
  const { t } = useTikNpI18n();
  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg md:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-secondary)] glass-3d gift-pop-3d border border-[var(--border-color)] overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-color)] shrink-0">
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
            aria-label={t.modalCloseAria}
            className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 min-h-0">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-[var(--border-color)] bg-[var(--bg-secondary)]/95 backdrop-blur-md px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export const CommentsBottomSheet: React.FC<{
  post: VideoPost | null;
  onClose: () => void;
}> = ({ post, onClose }) => {
  const { state, addComment, toggleCommentLike } = useTikNp();
  const { t } = useTikNpI18n();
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
      title={`${postComments.length} ${t.commentsCount}`}
      subtitle={post ? formatT(t.commentsOnVideo, { username: post.creatorUsername }) : undefined}
      footer={
        <form onSubmit={handleSubmit} className="space-y-2">
          {replyTarget && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[var(--bg-tertiary)] text-xs text-[var(--text-secondary)]">
              <span>{formatT(t.commentsReplyingTo, { username: replyTarget.username })}</span>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="text-[var(--accent)] font-semibold cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                replyTarget
                  ? formatT(t.commentsReplyPlaceholder, { username: replyTarget.username })
                  : t.commentsPlaceholder
              }
              className="flex-1 px-4 py-2.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)]"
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
      }
    >
      <div className="px-5 py-4 space-y-4">
        {topLevel.length === 0 ? (
          <div className="text-center py-10 text-sm text-[var(--text-secondary)]">
            {t.commentsEmpty}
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
                      <Reply size={12} /> {t.commentsReply}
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
  const { t } = useTikNpI18n();
  type GiftSheetTab = 'short_feed' | 'live_premium' | 'packages' | 'all';
  const initialTab: GiftSheetTab =
    defaultTier ?? (liveSessionId ? 'live_premium' : 'short_feed');

  const [tierTab, setTierTab] = useState<GiftSheetTab>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<'All' | GiftCategory>('All');
  const [selectedGift, setSelectedGift] = useState<GiftItem>(GIFT_CATALOG[0]);
  const [selectedPackage, setSelectedPackage] = useState<ExpenseGiftPackage>(
    EXPENSE_GIFT_PACKAGES[0]
  );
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

  useEffect(() => {
    const resolvedTab: GiftSheetTab =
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
    if (primaryRecommendedPkg) {
      setSelectedPackage(primaryRecommendedPkg);
    }
    setQuantity(1);
    if (pkSide) setSelectedSide(pkSide);
    else setSelectedSide('host');
  }, [pkSide, open, defaultTier, liveSessionId, genderTargetForPackages, primaryRecommendedPkg]);

  const visibleGifts = useMemo(() => {
    return GIFT_CATALOG.filter((g) => {
      if (tierTab !== 'all' && tierTab !== 'packages' && g.tier !== tierTab) return false;
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      return true;
    });
  }, [tierTab, categoryFilter]);

  const isPackageMode = tierTab === 'packages';
  const totalCost = isPackageMode
    ? selectedPackage.totalCoins
    : selectedGift.coinCost * quantity;
  const coinSplit = useMemo(() => computeGiftCoinSplit(totalCost), [totalCost]);
  const canAffordSelected = preferences.coinBalance >= totalCost;

  const handleSend = () => {
    triggerNepaliFolkHaptic(
      isPackageMode ? 'gift_package' : 'gift_send',
      preferences.hapticsEnabled
    );
    if (isPackageMode) {
      const ok = sendGiftPackage({
        pkg: selectedPackage,
        recipientName: targetName,
        recipientUsername: targetUsername,
        recipientGender: resolvedGender,
        liveSessionId,
        pkSide: hasPkChoice || pkSide ? selectedSide : undefined,
      });
      if (ok) onClose();
      return;
    }

    const ok = sendGift({
      gift: selectedGift,
      recipientName: targetName,
      recipientUsername: targetUsername,
      recipientGender: resolvedGender,
      liveSessionId,
      pkSide: hasPkChoice || pkSide ? selectedSide : undefined,
      quantity,
    });
    if (ok) onClose();
  };

  const handleSendPackage = (pkg: ExpenseGiftPackage) => {
    triggerNepaliFolkHaptic('gift_package', preferences.hapticsEnabled);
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
      ? t.sendGiftGenderFemale
      : resolvedGender === 'duo'
        ? t.sendGiftGenderDuo
        : t.sendGiftGenderMale;

  const selectedPkgItems = useMemo(
    () =>
      selectedPackage.giftIds
        .map((id) => GIFT_CATALOG.find((g) => g.id === id))
        .filter((g): g is GiftItem => Boolean(g)),
    [selectedPackage]
  );

  // Sticky Footer — Guarantees Send Gift / Send Package CTA is ALWAYS visible above the fold
  const pinnedFooter = (
    <div className="space-y-2.5">
      {isPackageMode ? (
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex -space-x-1 shrink-0">
              {selectedPkgItems.map((it) => (
                <span key={it.id} className="text-xl drop-shadow">
                  {it.emoji}
                </span>
              ))}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                {selectedPackage.name}
              </div>
              <div className="text-[11px] font-mono-num text-[#FFD166] truncate">
                {selectedPackage.totalCoins.toLocaleString()} {t.coins} · ≈ NPR{' '}
                {selectedPackage.priceNprEst.toLocaleString()}
              </div>
            </div>
          </div>
          <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#9B5DE5]/20 text-[#D8B4FE] border border-[#9B5DE5]/40">
            {selectedPackage.expenseBand}
          </span>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-2xl shrink-0">{selectedGift.emoji}</span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {selectedGift.name}
                </div>
                <div className="text-[11px] font-mono-num text-[#FFD166] truncate">
                  {selectedGift.coinCost} {t.coins} •{' '}
                  <span className="text-[var(--text-secondary)]">
                    {translateCategory(selectedGift.category, t)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('tap', preferences.hapticsEnabled);
                  giftAnimationEngine.enqueue({
                    id: Date.now(),
                    giftId: selectedGift.id,
                    category: selectedGift.category,
                    rarity: selectedGift.rarity,
                    senderUsername: preferences.myUsername,
                    recipientName: targetName,
                    recipientUsername: targetUsername,
                    giftName: selectedGift.name,
                    giftEmoji: selectedGift.emoji,
                    quantity,
                    totalCoins: totalCost,
                    isPremium: selectedGift.tier === 'live_premium',
                    isPreview: true,
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--bg-primary)] border border-[#25F4EE]/45 text-[#25F4EE] text-[10px] font-extrabold hover:bg-[#25F4EE]/15 cursor-pointer"
                title={t.preview3d}
              >
                <Play size={10} fill="currentColor" />
                <span>3D</span>
              </button>

              <div className="inline-flex items-center gap-1.5 px-1.5 py-1 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label={t.sendGiftDecQtyAria}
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
                aria-label={t.sendGiftIncQtyAria}
                className="w-7 h-7 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
              >
                <Plus size={13} />
              </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[1, 5, 10, 25].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuantity(q)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-bold cursor-pointer ${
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
        </>
      )}

      {/* Double-Entry Coin Flow Preview */}
      <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-between gap-2 text-[11px]">
        <span className="font-mono-num font-bold text-[#F23868] truncate">
          {formatT(t.sendGiftYouSplit, { amount: coinSplit.senderDebitCoins.toLocaleString() })}
        </span>
        <span className="text-[var(--text-secondary)] shrink-0">→</span>
        <span className="font-mono-num font-bold text-[#22C55E] truncate">
          @{targetUsername} (+{coinSplit.receiverCreditCoins.toLocaleString()} 🪙 · {coinSplit.creatorSharePct}%)
        </span>
        {coinSplit.platformFeeCoins > 0 && (
          <span className="font-mono-num text-[10px] text-[var(--text-secondary)] shrink-0">
            {formatT(t.sendGiftPoolSplit, { amount: coinSplit.platformFeeCoins })}
          </span>
        )}
      </div>

      {canAffordSelected ? (
        <button
          type="button"
          onClick={handleSend}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm btn-3d cursor-pointer flex items-center justify-center gap-2"
        >
          <Send size={15} />
          <span className="truncate">
            {isPackageMode
              ? formatT(t.sendGiftSendPackBtn, {
                  name: selectedPackage.name,
                  cost: totalCost.toLocaleString(),
                })
              : formatT(t.sendGiftSendBtn, {
                  name: selectedGift.name,
                  qty: quantity,
                  cost: totalCost.toLocaleString(),
                })}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigateWallet();
          }}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-[#FFD166] text-[#090612] font-display font-extrabold text-sm btn-3d cursor-pointer"
        >
          {formatT(t.sendGiftNeedCoins, {
            amount: (totalCost - preferences.coinBalance).toLocaleString(),
          })}
        </button>
      )}
    </div>
  );

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title={t.sendGiftTitle}
      subtitle={formatT(t.sendGiftTo, { name: targetName, username: targetUsername })}
      footer={pinnedFooter}
    >
      <div className="p-4 space-y-3.5">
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
        {primaryRecommendedPkg && !isPackageMode && (
          <div className="p-3 rounded-2xl bg-gradient-to-r from-[#231438] via-[#1B122E] to-[#12182C] border border-[#F23868]/35 card-3d space-y-2">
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
                {primaryRecommendedPkg.expenseBand} {t.sendGiftQuickPick}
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
                {formatT(t.sendGiftQuickSendPack, {
                  cost: primaryRecommendedPkg.totalCoins,
                })}
              </button>
            </div>
          </div>
        )}

        {/* Balance Pill */}
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)]">
          <div className="flex items-center gap-2.5">
            <Coin3DBadge size={32} spin />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                {t.sendGiftBalance}
              </div>
              <div className="font-mono-num font-extrabold text-sm text-[var(--text-primary)]">
                {preferences.coinBalance.toLocaleString()} {t.coins}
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
            {t.sendGiftRecharge}
          </button>
        </div>

        {/* Tier Tabs: Short Feed | LIVE Premium | Packages | All Gifts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          {(
            [
              { id: 'short_feed', label: t.sendGiftTabShort },
              { id: 'live_premium', label: t.sendGiftTabLive },
              { id: 'packages', label: `${t.sendGiftTabPackages} (${EXPENSE_GIFT_PACKAGES.length})` },
              { id: 'all', label: t.sendGiftTabAll },
            ] as const
          ).map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => {
                setTierTab(tabItem.id);
                if (tabItem.id !== 'packages') {
                  const first = GIFT_CATALOG.find(
                    (g) =>
                      (tabItem.id === 'all' || g.tier === tabItem.id) &&
                      (categoryFilter === 'All' || g.category === categoryFilter)
                  );
                  if (first) setSelectedGift(first);
                }
              }}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-colors cursor-pointer truncate ${
                tierTab === tabItem.id
                  ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white shadow'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>

        {isPackageMode ? (
          <div className="space-y-2.5">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t.sendGiftPkgSelectPrompt}
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {EXPENSE_GIFT_PACKAGES.map((pkg) => {
                const active = selectedPackage.id === pkg.id;
                const pkgItems = pkg.giftIds
                  .map((id) => GIFT_CATALOG.find((g) => g.id === id))
                  .filter((g): g is GiftItem => Boolean(g));
                const affordable = preferences.coinBalance >= pkg.totalCoins;
                return (
                  <div
                    key={pkg.id}
                    onClick={() => setSelectedPackage(pkg)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setSelectedPackage(pkg)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer card-3d ${
                      active
                        ? 'border-[#F23868] bg-gradient-to-r from-[#F23868]/20 to-[#9B5DE5]/20 shadow-[0_0_20px_rgba(242,56,104,0.28)]'
                        : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[#9B5DE5]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider"
                            style={{
                              backgroundColor: `${pkg.accentColor}22`,
                              color: pkg.accentColor,
                            }}
                          >
                            {pkg.badge}
                          </span>
                          <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                            {pkg.expenseBand}
                          </span>
                        </div>
                        <div className="font-display text-sm font-extrabold text-[var(--text-primary)] mt-1">
                          {pkg.name}
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {pkg.tagline}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-sm font-extrabold text-[#FFD166]">
                          {pkg.totalCoins.toLocaleString()} 🪙
                        </div>
                        <div className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                          ≈ NPR {pkg.priceNprEst.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/60">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          {t.sendGiftIncludes}
                        </span>
                        {pkgItems.map((it) => (
                          <span
                            key={it.id}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs"
                          >
                            <span>{it.emoji}</span>
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!affordable) {
                            onClose();
                            onNavigateWallet();
                            return;
                          }
                          handleSendPackage(pkg);
                        }}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold cursor-pointer whitespace-nowrap ${
                          affordable
                            ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white btn-3d'
                            : 'bg-[#FFD166] text-[#090612]'
                        }`}
                      >
                        {affordable ? t.sendGiftSendPack : t.recharge}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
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
                  {translateCategory(cat, t)}
                </button>
              ))}
            </div>

            {visibleGifts.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                {t.sendGiftEmptyCat}
              </div>
            ) : (
              <div className="grid grid-cols-2 min-[380px]:grid-cols-3 gap-2 sm:gap-2.5">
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
                          {genderTargetForPackages === 'female'
                            ? t.sendGiftGenderMatchF
                            : t.sendGiftGenderMatchM}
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
                        {translateCategory(gift.category, t)}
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
          </>
        )}
      </div>
    </SheetOverlay>
  );
};

export const GiftCelebrationOverlay: React.FC<{
  celebration: GiftCelebrationEvent | null;
  onDismiss: () => void;
}> = ({ celebration, onDismiss }) => {
  const { preferences, pendingGiftQueueCount, sendGift } = useTikNp();
  const { t } = useTikNpI18n();

  if (!celebration || typeof document === 'undefined') return null;
  const fallbackSplit = computeGiftCoinSplit(celebration.totalCoins);
  const senderDebited = celebration.totalCoins ?? fallbackSplit.senderDebitCoins;
  const receiverCredited = celebration.receiverCreditedCoins ?? fallbackSplit.receiverCreditCoins;
  const hasPkSurge = (celebration.pkMultiplierApplied ?? 1) > 1;
  const comboCount = celebration.comboCount ?? 1;
  const matchedCatalogGift =
    !celebration.isPreview && !celebration.isPackage && celebration.giftId
      ? GIFT_CATALOG.find((g) => g.id === celebration.giftId)
      : undefined;
  const canSendCombo =
    Boolean(matchedCatalogGift) &&
    preferences.coinBalance >= (matchedCatalogGift?.coinCost ?? Infinity);

  const badgeText = celebration.isPreview
    ? t.giftPreviewBadge
    : celebration.isPackage
      ? t.giftBadgePackage
      : celebration.isPremium
        ? t.giftBadgeLive
        : t.giftBadgeShort;

  return createPortal(
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/25 p-3 sm:p-6 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs sm:max-w-md lg:max-w-lg max-h-[94dvh] overflow-y-auto no-scrollbar p-2 sm:p-4 text-center text-white gift-pop-3d space-y-2.5 bg-transparent"
      >
        <div className="relative z-10 flex items-center justify-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/55 border border-[#FFD166]/55 text-[#FFD166] text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap">
            <Sparkles size={11} />
            {badgeText}
          </span>
          {celebration.festiveEventName && (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/65 border text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap"
              style={{
                borderColor: `${celebration.festiveAccentHex ?? '#FFD166'}88`,
                color: celebration.festiveAccentHex ?? '#FFD166',
              }}
            >
              🪔 {celebration.festiveEventName}
              {celebration.festiveHashtag ? ` · ${celebration.festiveHashtag}` : ''}
            </span>
          )}
          {comboCount >= 2 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F23868]/90 border border-[#FFD166] text-white text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap shadow-[0_0_16px_rgba(242,56,104,0.65)]">
              🔥{' '}
              {formatT(comboCount >= 4 ? t.giftComboSuper : t.giftComboBadge, {
                count: comboCount,
              })}
            </span>
          )}
          {hasPkSurge && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/55 border border-[#25F4EE]/55 text-[#25F4EE] text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap">
              {formatT(t.giftPkSurge, { mult: celebration.pkMultiplierApplied ?? 1 })}
            </span>
          )}
          {pendingGiftQueueCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/55 border border-white/30 text-white text-[10px] font-extrabold font-mono-num whitespace-nowrap">
              {formatT(t.giftQueuedCount, { count: pendingGiftQueueCount })}
            </span>
          )}
        </div>

        {/* Transparent Bespoke Three.js 3D Gift Choreography Stage (One gift animation design at once) */}
        <GiftAnimationStage celebration={celebration} />

        <div className="relative z-10 space-y-1 px-2">
          <div className="font-display font-extrabold text-sm sm:text-base drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            {celebration.isPreview
              ? `${celebration.giftEmoji} ${celebration.giftName}`
              : formatT(t.giftSentLine, {
                  sender: celebration.senderUsername,
                  gift: `${celebration.giftName}${
                    celebration.quantity > 1 ? ` ×${celebration.quantity}` : ''
                  }`,
                })}
          </div>
          {!celebration.isPreview && (
            <div className="text-xs font-semibold text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              {formatT(t.giftToRecipient, { recipient: celebration.recipientName })}
            </div>
          )}
        </div>

        {/* Double-entry Coin Settlement Banner or Preview Note */}
        <div className="relative z-10 inline-flex flex-col items-center rounded-2xl bg-black/60 border border-white/15 px-3.5 sm:px-4 py-2 space-y-0.5">
          {celebration.isPreview ? (
            <div className="text-xs font-semibold text-[#25F4EE]">{t.giftPreviewNote}</div>
          ) : (
            <>
              <div className="flex items-center justify-center gap-2 font-mono-num font-extrabold text-xs">
                <span className="text-[#FF7AA2]">-{senderDebited.toLocaleString()}</span>
                <Coin3DBadge size={18} spin />
                <span className="text-white/60">→</span>
                <span className="text-[#22C55E]">+{receiverCredited.toLocaleString()}</span>
              </div>
              <div className="text-[10px] text-white/75">{t.giftSettlementNote}</div>
            </>
          )}
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {matchedCatalogGift && canSendCombo && (
            <button
              type="button"
              onClick={() => {
                sendGift({
                  gift: matchedCatalogGift,
                  recipientName: celebration.recipientName,
                  recipientUsername: celebration.recipientUsername ?? celebration.recipientName,
                  quantity: 1,
                });
              }}
              className="flex-1 min-h-[44px] py-2.5 px-4 rounded-full bg-black/70 border border-[#FFD166]/70 text-[#FFD166] font-display font-extrabold text-xs hover:bg-black/85 shadow-[0_6px_22px_rgba(0,0,0,0.55)] cursor-pointer whitespace-nowrap"
            >
              🔥 {formatT(t.giftComboAgain, { cost: matchedCatalogGift.coinCost.toLocaleString() })}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="flex-1 min-h-[44px] py-2.5 px-4 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-bold text-xs shadow-[0_6px_22px_rgba(0,0,0,0.55)] btn-3d cursor-pointer whitespace-nowrap"
          >
            {t.giftAwesome}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const CreateMenuBottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ open, onClose, onNavigate }) => {
  const { t } = useTikNpI18n();
  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title={t.createMenuTitle}
      subtitle={t.createMenuSubtitle}
    >
      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 scene-3d">
        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigate({ name: 'Create', initialMode: 'short' });
          }}
          className="flex items-center gap-3.5 p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--accent)] text-left card-3d cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F23868] to-[#FF7B54] text-white flex items-center justify-center shrink-0 tilt-badge-3d">
            <Video size={22} />
          </div>
          <div>
            <div className="font-display font-bold text-sm text-[var(--text-primary)]">
              {t.createShortTitle}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t.createShortDesc}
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
              {t.createLiveTitle}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t.createLiveDesc}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigate({ name: 'Create', initialMode: 'duet' });
          }}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[#B388FF] text-left card-3d cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#B388FF]/20 text-[#B388FF] flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div>
            <div className="font-display font-bold text-xs text-[var(--text-primary)]">
              {t.duetModeLabel}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              {t.duetLayoutSplitH} · {t.duetLayoutPip}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigate({ name: 'Create', initialMode: 'carousel' });
          }}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[#FFD166] text-left card-3d cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FFD166]/20 text-[#FFD166] flex items-center justify-center shrink-0">
            <Clapperboard size={18} />
          </div>
          <div>
            <div className="font-display font-bold text-xs text-[var(--text-primary)]">
              {t.carouselModeLabel}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Multi-photo slideshow + music
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onNavigate({ name: 'AiStudio', initialTab: 'auto-edit' });
          }}
          className="sm:col-span-2 flex items-center gap-3.5 p-4 rounded-2xl border border-[#25F4EE]/35 bg-gradient-to-r from-[#25F4EE]/10 via-[var(--bg-primary)] to-[#9B5DE5]/15 hover:border-[#25F4EE] text-left card-3d cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#25F4EE] to-[#9B5DE5] text-[#090612] flex items-center justify-center shrink-0 tilt-badge-3d">
            <Sparkles size={22} />
          </div>
          <div>
            <div className="font-display font-bold text-sm text-[var(--text-primary)]">
              {t.aiStudioTitle}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t.aiStudioMenuDesc}
            </div>
          </div>
        </button>
      </div>
    </SheetOverlay>
  );
};

export const MoreMenuBottomSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ open, onClose, onNavigate }) => {
  const { preferences, unreadNotificationsCount } = useTikNp();
  const { t } = useTikNpI18n();

  const shortcuts: { label: string; route: AppRoute; icon: React.ReactNode; badge?: string }[] = [
    { label: t.discover, route: { name: 'Discover' }, icon: <Compass size={18} /> },
    { label: t.quickLiveRooms, route: { name: 'LiveDiscovery' }, icon: <Radio size={18} className="text-[#F23868]" /> },
    { label: t.aiStudioNavLabel, route: { name: 'AiStudio' }, icon: <Sparkles size={18} className="text-[#25F4EE]" /> },
    { label: t.quickNotifications, route: { name: 'Notifications' }, icon: <Bell size={18} />, badge: unreadNotificationsCount > 0 ? String(unreadNotificationsCount) : undefined },
    { label: t.quickCoinWallet, route: { name: 'Wallet' }, icon: <Wallet size={18} className="text-[#FFD166]" /> },
    { label: t.quickGiftCatalog, route: { name: 'GiftCatalog' }, icon: <Gift size={18} className="text-[#9B5DE5]" /> },
    { label: t.quickCreatorStudio, route: { name: 'Studio' }, icon: <Clapperboard size={18} className="text-[#25F4EE]" /> },
    { label: t.quickEarnings, route: { name: 'Earnings' }, icon: <TrendingUp size={18} className="text-[#22C55E]" /> },
    { label: t.marketplaceTitle, route: { name: 'CreatorMarketplace' }, icon: <Award size={18} className="text-[#FF8FAB]" /> },
    { label: t.wellbeingTitle, route: { name: 'DigitalWellbeing' }, icon: <ShieldCheck size={18} className="text-[#22C55E]" /> },
    { label: t.creatorCareTitle, route: { name: 'CreatorSafety' }, icon: <Flag size={18} className="text-[#F59E0B]" /> },
    { label: t.settings, route: { name: 'Settings' }, icon: <Settings size={18} /> },
    { label: t.backend, route: { name: 'BackendCenter' }, icon: <Activity size={18} /> },
  ];

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title={t.quickMenuTitle}
      subtitle={`@${preferences.myUsername} • ${preferences.isGuest ? t.guestPreview : t.signedIn}`}
    >
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FFD166]/15 border border-[#FFD166]/35 text-xs font-bold text-[#FFD166]">
            <Coins size={14} />
            <span className="font-mono-num">
              {preferences.hideBalance ? '••••••' : `${preferences.coinBalance.toLocaleString()} ${t.coins}`}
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
            {t.themeAppearance}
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
              <span className="text-xs font-medium text-[var(--text-primary)] truncate w-full text-center">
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
  const { t } = useTikNpI18n();
  const supporters = getSupporters(sessionId);

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title={t.supportersTitle}
      subtitle={t.supportersSubtitle}
    >
      <div className="p-5 space-y-3">
        {supporters.length === 0 ? (
          <div className="text-center py-8 text-sm text-[var(--text-secondary)]">
            {t.supportersEmpty}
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
                  {s.coinsContributed.toLocaleString()} {t.coins}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </SheetOverlay>
  );
};

export const ReportBottomSheet: React.FC<{
  open: boolean;
  targetLabel: string;
  onClose: () => void;
}> = ({ open, targetLabel, onClose }) => {
  const { reportContent } = useTikNp();
  const { t } = useTikNpI18n();
  const reasons = [
    t.reportReason1,
    t.reportReason2,
    t.reportReason3,
    t.reportReason4,
    t.reportReason5,
  ];
  const [selected, setSelected] = useState(0);

  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title={t.reportTitle}
      subtitle={formatT(t.reportTarget, { label: targetLabel })}
    >
      <div className="p-5 space-y-4">
        <div className="space-y-2">
          {reasons.map((reason, idx) => (
            <button
              key={reason}
              type="button"
              onClick={() => setSelected(idx)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left text-sm cursor-pointer ${
                selected === idx
                  ? 'border-[#EF4444] bg-[#EF4444]/10 text-[var(--text-primary)] font-semibold'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
              }`}
            >
              <span>{reason}</span>
              <Flag size={14} className={selected === idx ? 'text-[#EF4444]' : 'opacity-40'} />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            reportContent(targetLabel, reasons[selected] ?? reasons[0]);
            onClose();
          }}
          className="w-full py-3 rounded-full bg-[#EF4444] text-white text-sm font-bold hover:opacity-90 cursor-pointer"
        >
          {t.reportSubmit}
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
  const { state, toggleFollow, openOrCreateConversation } = useTikNp();
  const { t } = useTikNpI18n();
  const [tab, setTab] = useState<'followers' | 'following'>(initialTab);

  const list = useMemo(() => {
    if (tab === 'following') return state.creators.filter((c) => c.isFollowing && !c.isBlocked);
    return state.creators.filter((c) => !c.isBlocked);
  }, [state.creators, tab]);

  return (
    <SheetOverlay open={open} onClose={onClose} title={t.connectionsTitle}>
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          {(
            [
              { id: 'following', label: t.following },
              { id: 'followers', label: t.followers },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                tab === item.id
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {list.length === 0 ? (
            <div className="text-center py-8 text-sm text-[var(--text-secondary)]">
              {t.connectionsEmpty}
            </div>
          ) : (
            list.map((c) => (
              <CreatorCard
                key={c.id}
                creator={c}
                variant="compact"
                onOpenProfile={() => {
                  onClose();
                  onOpenCreator(c);
                }}
                onToggleFollow={toggleFollow}
                onMessage={() => {
                  onClose();
                  const conv = openOrCreateConversation(c);
                  window.dispatchEvent(
                    new CustomEvent('tiknp:navigate', {
                      detail: { name: 'ChatThread', conversationId: conv.id },
                    })
                  );
                }}
              />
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
}> = ({ open, onClose }) => {
  const { t } = useTikNpI18n();
  return (
    <SheetOverlay
      open={open}
      onClose={onClose}
      title={t.helpTitle}
      subtitle={t.helpSubtitle}
    >
      <div className="p-5 space-y-4 text-sm text-[var(--text-secondary)]">
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          <ShieldCheck size={20} className="text-[#22C55E] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[var(--text-primary)]">{t.helpCard1Title}</div>
            <p className="text-xs mt-1">{t.helpCard1Desc}</p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          <Award size={20} className="text-[#FFD166] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[var(--text-primary)]">{t.helpCard2Title}</div>
            <p className="text-xs mt-1">{t.helpCard2Desc}</p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          <Users size={20} className="text-[#25F4EE] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[var(--text-primary)]">{t.helpCard3Title}</div>
            <p className="text-xs mt-1">{t.helpCard3Desc}</p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
          <UserPlus size={20} className="text-[var(--accent)] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[var(--text-primary)]">{t.helpCard4Title}</div>
            <p className="text-xs mt-1">{t.helpCard4Desc}</p>
          </div>
        </div>
      </div>
    </SheetOverlay>
  );
};
