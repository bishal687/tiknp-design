import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Coins,
  Flag,
  Heart,
  Lock,
  MessageSquare,
  Minus,
  Play,
  Plus,
  Radio,
  Reply,
  Send,
  ShieldCheck,
  UserPlus,
  Users,
  Video,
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
  GIFT_CATALOG,
  GIFT_CATEGORIES,
  inferGiftArchetype,
  resolveCreatorGender,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { giftAnimationEngine } from '../engine/GiftAnimationEngine';
import { triggerHaptic, triggerNepaliFolkHaptic } from '../services/tiknpEffects';
import { formatT, translateCategory, useTikNpI18n } from '../i18n/translations';
import { GiftAnimationStage } from './GiftAnimationStage';
import {
  Coin3DBadge,
  CreatorAvatar,
  ThemeSelectorRow,
} from './CommonComponents';
import { CreatorCard } from './creator/CreatorCard';
import { GiftEligibilityNotice } from './BusinessRuleCards';
import {
  getLiveAccessEligibility,
  isGiftEligibleForSurface,
  MAX_GIFT_COINS,
} from '../engine/businessRules';

const SheetOverlay: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  zIndexClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, footer, zIndexClass = 'z-[var(--z-modal-base)]', children }) => {
  const { t } = useTikNpI18n();
  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-md p-0 sm:p-4`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg md:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl lg-frosted gift-pop-3d overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-color)]/60 shrink-0">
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
            className="w-8 h-8 rounded-full lg-floating text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 min-h-0">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-[var(--border-color)]/60 lg-frosted px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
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
  const { state, preferences, sendGift, sendGiftPackage, showMessage } = useTikNp();
  const { t } = useTikNpI18n();
  type GiftSheetTab = 'short_feed' | 'live_premium' | 'packages';
  const giftSurface: 'short_feed' | 'live' =
    liveSessionId || defaultTier === 'live_premium' ? 'live' : 'short_feed';
  const surfaceTier: 'short_feed' | 'live_premium' =
    giftSurface === 'live' ? 'live_premium' : 'short_feed';
  const initialTab: GiftSheetTab = surfaceTier;

  const allGifts = useMemo(
    () => [...GIFT_CATALOG, ...state.customGifts],
    [state.customGifts]
  );
  const visiblePackages = useMemo(
    () =>
      EXPENSE_GIFT_PACKAGES.filter((pkg) =>
        giftSurface === 'short_feed'
          ? pkg.expenseBand === 'Daily Micro'
          : pkg.expenseBand !== 'Daily Micro'
      ),
    [giftSurface]
  );

  const [tierTab, setTierTab] = useState<GiftSheetTab>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<'All' | GiftCategory>('All');
  const [selectedGift, setSelectedGift] = useState<GiftItem>(
    () => allGifts.find((g) => g.tier === surfaceTier) ?? allGifts[0]
  );
  const [selectedPackage, setSelectedPackage] = useState<ExpenseGiftPackage>(
    () => visiblePackages[0] ?? EXPENSE_GIFT_PACKAGES[0]
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [giftMessage, setGiftMessage] = useState<string>('');
  const [selectedSide, setSelectedSide] = useState<'host' | 'opponent'>(pkSide ?? 'host');

  const GIFT_MESSAGE_PRESETS = [
    'Keep shining ✨',
    'Love from Nepal 🇳🇵',
    'Amazing talent 🔥',
    'Big cheers 💛',
  ];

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

  const recipientFollowersCount = matchedCreator?.followersCount ?? 0;

  const resolvedGender: CreatorGender = useMemo(() => {
    if (matchedCreator?.gender) return matchedCreator.gender;
    if (recipientGender && selectedSide !== 'opponent') return recipientGender;
    return resolveCreatorGender(targetUsername, state.creators);
  }, [matchedCreator, recipientGender, selectedSide, state.creators, targetUsername]);

  useEffect(() => {
    setTierTab(surfaceTier);
    setCategoryFilter('All');
    const firstMatch =
      allGifts.find(
        (g) => g.tier === surfaceTier && g.coinCost <= MAX_GIFT_COINS
      ) ??
      allGifts.find((g) => g.coinCost <= MAX_GIFT_COINS) ??
      allGifts[0];
    setSelectedGift(firstMatch);
    setSelectedPackage(visiblePackages[0] ?? EXPENSE_GIFT_PACKAGES[0]);
    setQuantity(1);
    setGiftMessage('');
    if (pkSide) setSelectedSide(pkSide);
    else setSelectedSide('host');
  }, [pkSide, open, surfaceTier, allGifts, visiblePackages]);

  const visibleGifts = useMemo(() => {
    return allGifts.filter((g) => {
      if (g.tier !== surfaceTier) return false;
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      return true;
    });
  }, [allGifts, surfaceTier, categoryFilter]);

  const isPackageMode = tierTab === 'packages';
  const maxAllowedQty = useMemo(
    () => Math.min(99, Math.max(1, Math.floor(MAX_GIFT_COINS / Math.max(1, selectedGift.coinCost)))),
    [selectedGift.coinCost]
  );
  const effectiveQty = Math.min(quantity, maxAllowedQty);
  const totalCost = isPackageMode
    ? selectedPackage.totalCoins
    : selectedGift.coinCost * effectiveQty;
  const selectedEligibility = isGiftEligibleForSurface(
    totalCost,
    giftSurface,
    recipientFollowersCount
  );
  const canAffordSelected = preferences.coinBalance >= totalCost;
  const cleanedMessage = giftMessage.trim() || undefined;

  const handleSend = () => {
    if (!selectedEligibility.allowed) {
      showMessage(selectedEligibility.reason ?? `Maximum gift limit is ${MAX_GIFT_COINS.toLocaleString()} coins.`);
      return;
    }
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
        message: cleanedMessage,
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
      quantity: effectiveQty,
      message: cleanedMessage,
    });
    if (ok) onClose();
  };

  const handleSendPackage = (pkg: ExpenseGiftPackage) => {
    if (pkg.totalCoins > MAX_GIFT_COINS) {
      showMessage(`Maximum gift transaction is ${MAX_GIFT_COINS.toLocaleString()} coins.`);
      return;
    }
    triggerNepaliFolkHaptic('gift_package', preferences.hapticsEnabled);
    const ok = sendGiftPackage({
      pkg,
      recipientName: targetName,
      recipientUsername: targetUsername,
      recipientGender: resolvedGender,
      liveSessionId,
      pkSide: hasPkChoice || pkSide ? selectedSide : undefined,
      message: cleanedMessage,
    });
    if (ok) {
      onClose();
    }
  };

  const selectedPkgItems = useMemo(
    () =>
      selectedPackage.giftIds
        .map((id) => allGifts.find((g) => g.id === id))
        .filter((g): g is GiftItem => Boolean(g)),
    [selectedPackage, allGifts]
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
                  {selectedGift.coinCost.toLocaleString()} {t.coins} •{' '}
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
                    archetype: selectedGift.archetype ?? inferGiftArchetype(selectedGift),
                    accentHex: selectedGift.accentHex,
                    coinCost: selectedGift.coinCost,
                    senderUsername: preferences.myUsername,
                    recipientName: targetName,
                    recipientUsername: targetUsername,
                    giftName: selectedGift.name,
                    giftEmoji: selectedGift.emoji,
                    quantity: effectiveQty,
                    totalCoins: totalCost,
                    isPremium: selectedGift.tier === 'live_premium',
                    message: cleanedMessage,
                    isPreview: true,
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--bg-primary)] border border-[#25F4EE]/45 text-[#25F4EE] text-[10px] font-extrabold hover:bg-[#25F4EE]/15 cursor-pointer"
                title={t.preview3d}
              >
                <Play size={10} fill="currentColor" />
                <span>3D</span>
              </button>

              <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label={t.sendGiftDecQtyAria}
                  className="w-7 h-7 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
                >
                  <Minus size={13} />
                </button>
                <span className="font-mono-num text-xs font-extrabold w-6 text-center text-[var(--text-primary)]">
                  {effectiveQty}
                </span>
                <button
                  type="button"
                  disabled={effectiveQty >= maxAllowedQty}
                  onClick={() => setQuantity((q) => Math.min(maxAllowedQty, q + 1))}
                  aria-label={t.sendGiftIncQtyAria}
                  className="w-7 h-7 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-primary)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[1, 5, 10, 25].map((q) => {
                const overLimit = selectedGift.coinCost * q > MAX_GIFT_COINS;
                return (
                  <button
                    key={q}
                    type="button"
                    disabled={overLimit}
                    onClick={() => setQuantity(q)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                      effectiveQty === q
                        ? 'bg-[#F23868] text-white'
                        : 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    ×{q}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-mono-num text-[var(--text-secondary)]">
              Max {MAX_GIFT_COINS.toLocaleString()} 🪙 · ≈ NPR {Math.max(1, Math.round(totalCost * 0.9)).toLocaleString()}
            </span>
          </div>
        </>
      )}

      {cleanedMessage && (
        <div className="text-[11px] text-[#25F4EE] truncate px-1">
          💌 "{cleanedMessage}"
        </div>
      )}

      {canAffordSelected ? (
        <button
          type="button"
          onClick={handleSend}
          disabled={!selectedEligibility.allowed}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm btn-3d cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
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
                  qty: effectiveQty,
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

        <GiftEligibilityNotice
          surface={giftSurface}
          recipientName={targetName}
          recipientFollowersCount={recipientFollowersCount}
        />

        {/* Balance Pill (with Bought vs 2-Month Bonus Breakdown) */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl lg-crystal">
          <div className="flex items-center gap-2.5 min-w-0">
            <Coin3DBadge size={32} spin />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                {t.sendGiftBalance}
              </div>
              <div className="font-mono-num font-extrabold text-sm text-[var(--text-primary)] truncate">
                {preferences.coinBalance.toLocaleString()} {t.coins}
              </div>
              <div className="text-[10px] font-mono-num text-[var(--text-secondary)] truncate">
                Bought: {(preferences.purchasedCoinBalance ?? Math.max(0, preferences.coinBalance - (preferences.bonusCoinBalance ?? 0))).toLocaleString()} · Bonus: {(preferences.bonusCoinBalance ?? 0).toLocaleString()}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateWallet();
            }}
            className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#FFD166] text-[#0A0A0F] text-xs font-extrabold hover:opacity-90 whitespace-nowrap cursor-pointer"
          >
            {t.sendGiftRecharge}
          </button>
        </div>

        {/* Personal Gift Message Composer */}
        <div className="p-3 rounded-2xl lg-primary space-y-2 border border-[var(--border-color)]/70">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <label
              htmlFor="send-gift-message-input"
              className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]"
            >
              <MessageSquare size={12} className="text-[#25F4EE]" />
              <span>Add a Gift Message</span>
            </label>
            <span className="font-mono-num text-[10px] text-[var(--text-secondary)]">
              {giftMessage.length}/100
            </span>
          </div>
          <input
            id="send-gift-message-input"
            type="text"
            maxLength={100}
            value={giftMessage}
            onChange={(e) => setGiftMessage(e.target.value)}
            placeholder={`Write a sweet note for @${targetUsername}...`}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none focus:border-[#25F4EE]"
          />
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {GIFT_MESSAGE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setGiftMessage(preset)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  giftMessage === preset
                    ? 'bg-[#25F4EE]/15 border-[#25F4EE] text-[#25F4EE]'
                    : 'bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Surface-Strict Tier Tabs: Short Feed shows Basic + Packages; LIVE shows LIVE + Packages */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl lg-primary">
          {(
            [
              giftSurface === 'short_feed'
                ? { id: 'short_feed' as const, label: t.sendGiftTabShort }
                : { id: 'live_premium' as const, label: t.sendGiftTabLive },
              { id: 'packages' as const, label: `${t.sendGiftTabPackages} (${visiblePackages.length})` },
            ] as const
          ).map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => {
                setTierTab(tabItem.id);
                if (tabItem.id !== 'packages') {
                  const first = allGifts.find(
                    (g) =>
                      g.tier === surfaceTier &&
                      (categoryFilter === 'All' || g.category === categoryFilter) &&
                      g.coinCost <= MAX_GIFT_COINS
                  );
                  if (first) {
                    setSelectedGift(first);
                    setQuantity(1);
                  }
                }
              }}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-colors cursor-pointer truncate ${
                tierTab === tabItem.id
                  ? 'bg-gradient-to-r from-[#F23868] to-[#B388FF] text-white shadow'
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
              {visiblePackages.map((pkg) => {
                const active = selectedPackage.id === pkg.id;
                const pkgItems = pkg.giftIds
                  .map((id) => allGifts.find((g) => g.id === id))
                  .filter((g): g is GiftItem => Boolean(g));
                const overCap = pkg.totalCoins > MAX_GIFT_COINS;
                const affordable = preferences.coinBalance >= pkg.totalCoins;
                return (
                  <div
                    key={pkg.id}
                    onClick={() => !overCap && setSelectedPackage(pkg)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && !overCap && setSelectedPackage(pkg)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer card-3d ${
                      overCap
                        ? 'opacity-50 lg-primary'
                        : active
                          ? 'border-[#F23868] lg-crystal shadow-[0_0_20px_rgba(242,56,104,0.28)]'
                          : 'lg-primary hover:border-[#B388FF]/60'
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

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/60">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          {t.sendGiftIncludes}
                        </span>
                        {pkgItems.map((it) => (
                          <span
                            key={it.id}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg lg-floating text-xs"
                          >
                            <span>{it.emoji}</span>
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={overCap}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!affordable) {
                            onClose();
                            onNavigateWallet();
                            return;
                          }
                          handleSendPackage(pkg);
                        }}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                          affordable
                            ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white btn-3d'
                            : 'bg-[#FFD166] text-[#090612]'
                        }`}
                      >
                        {overCap
                          ? `Max ${MAX_GIFT_COINS.toLocaleString()}`
                          : affordable
                            ? t.sendGiftSendPack
                            : t.recharge}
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
                    const first = allGifts.find(
                      (g) =>
                        g.tier === surfaceTier &&
                        (cat === 'All' || g.category === cat) &&
                        g.coinCost <= MAX_GIFT_COINS
                    );
                    if (first) {
                      setSelectedGift(first);
                      setQuantity(1);
                    }
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#25F4EE] text-[#090612]'
                      : 'lg-floating text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
              <div className="grid grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-4 gap-2">
                {visibleGifts.map((gift) => {
                  const selected = selectedGift.id === gift.id;
                  const eligibility = isGiftEligibleForSurface(
                    gift.coinCost,
                    giftSurface,
                    recipientFollowersCount
                  );
                  return (
                    <button
                      key={gift.id}
                      type="button"
                      onClick={() => {
                        if (!eligibility.allowed) {
                          showMessage(
                            eligibility.reason ?? `Max ${MAX_GIFT_COINS.toLocaleString()} coins per gift.`
                          );
                          return;
                        }
                        setSelectedGift(gift);
                        setQuantity(1);
                      }}
                      className={`relative p-2.5 rounded-2xl border text-center cursor-pointer flex flex-col items-center transition-all ${
                        !eligibility.allowed
                          ? 'opacity-55 lg-primary border-[var(--border-color)]'
                          : selected
                            ? 'border-[#F23868] lg-crystal shadow-[0_0_18px_rgba(242,56,104,0.3)] scale-[1.02]'
                            : 'lg-primary hover:border-[#F23868]/45'
                      }`}
                    >
                      {!eligibility.allowed && (
                        <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-black/55 text-[8px] font-extrabold text-[#FFD166]">
                          <Lock size={9} /> {eligibility.badgeText}
                        </span>
                      )}
                      <span className="text-3xl drop-shadow">{gift.emoji}</span>
                      <div className="mt-1.5 font-semibold text-[11px] text-[var(--text-primary)] truncate w-full">
                        {gift.name}
                      </div>
                      <div className="mt-0.5 font-mono-num text-[11px] font-extrabold text-[#FFD166] inline-flex items-center gap-0.5">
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
  const { state, preferences, sendGift } = useTikNp();
  const { t } = useTikNpI18n();

  if (!celebration || typeof document === 'undefined') return null;
  const comboCount = celebration.comboCount ?? 1;
  const matchedCatalogGift =
    !celebration.isPreview && !celebration.isPackage && celebration.giftId
      ? [...GIFT_CATALOG, ...state.customGifts].find((g) => g.id === celebration.giftId)
      : undefined;
  const canSendCombo =
    Boolean(matchedCatalogGift) &&
    (matchedCatalogGift?.coinCost ?? Infinity) <= MAX_GIFT_COINS &&
    preferences.coinBalance >= (matchedCatalogGift?.coinCost ?? Infinity);

  return createPortal(
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-[var(--z-modal-top)] flex items-center justify-center bg-black/45 backdrop-blur-[3px] p-3 sm:p-6 cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xs sm:max-w-md lg:max-w-lg max-h-[94dvh] overflow-y-auto no-scrollbar p-2.5 sm:p-4 text-center text-white gift-pop-3d space-y-2.5 rounded-3xl"
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.close}
          className="absolute top-3 right-3 z-[var(--z-stage)] w-9 h-9 rounded-full bg-black/55 border border-white/20 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
        >
          <X size={16} />
        </button>

        {/* Ambient Radial Spotlight Aura behind 3D Gift Choreography Stage */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl opacity-55 bg-gradient-to-tr from-[#F23868]/45 via-[#FFD166]/35 to-[#25F4EE]/45"
        />

        {/* Transparent Bespoke Three.js 3D Gift Choreography Stage */}
        <GiftAnimationStage celebration={celebration} />

        {/* Sleek Liquid-Glass Floating Gift Banner */}
        <div className="relative z-[var(--z-stage)] inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl sm:rounded-full bg-[#10091E]/85 backdrop-blur-xl border border-white/20 px-4 py-2 mx-auto shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
          <span className="text-lg sm:text-xl drop-shadow">{celebration.giftEmoji}</span>
          <span className="font-display font-bold text-xs sm:text-sm text-white">
            {celebration.isPreview
              ? celebration.giftName
              : `${formatT(t.giftSentLine, {
                  sender: celebration.senderUsername,
                  gift: `${celebration.giftName}${
                    celebration.quantity > 1 ? ` ×${celebration.quantity}` : ''
                  }`,
                })} → ${celebration.recipientName}`}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#FFD166]/20 border border-[#FFD166]/40 text-[#FFD166] font-mono-num text-[11px] font-extrabold">
            {celebration.totalCoins.toLocaleString()} 🪙
          </span>
          {comboCount >= 2 && (
            <span className="px-2 py-0.5 rounded-full bg-[#F23868] text-white font-mono-num text-xs font-extrabold shadow">
              ×{comboCount}
            </span>
          )}
        </div>

        {/* Custom Personal Gift Message Card */}
        {celebration.message && (
          <div className="relative z-[var(--z-stage)] mx-auto max-w-sm rounded-2xl bg-gradient-to-r from-[#25F4EE]/15 via-[#9B5DE5]/18 to-[#F23868]/15 border border-[#25F4EE]/35 px-4 py-2 text-xs sm:text-sm text-[#FEF6E4] font-medium shadow-lg">
            <span className="mr-1.5">💌</span>
            <span>"{celebration.message}"</span>
          </div>
        )}

        {matchedCatalogGift && canSendCombo && (
          <div className="relative z-[var(--z-stage)] flex items-center justify-center pt-0.5">
            <button
              type="button"
              onClick={() => {
                sendGift({
                  gift: matchedCatalogGift,
                  recipientName: celebration.recipientName,
                  recipientUsername: celebration.recipientUsername ?? celebration.recipientName,
                  quantity: 1,
                  message: celebration.message,
                });
              }}
              className="min-h-[44px] py-2.5 px-6 rounded-full bg-[#130C22]/85 border border-[#FFD166]/70 text-[#FFD166] font-display font-extrabold text-xs hover:bg-black/90 shadow-[0_6px_22px_rgba(0,0,0,0.55)] cursor-pointer whitespace-nowrap"
            >
              🔥 {formatT(t.giftComboAgain, { cost: matchedCatalogGift.coinCost.toLocaleString() })}
            </button>
          </div>
        )}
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
  const { preferences, showMessage } = useTikNp();
  const { t } = useTikNpI18n();
  const followers = preferences.myFollowersCount ?? 4200;
  const liveEligibility = getLiveAccessEligibility(followers, preferences.accountStatus);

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
          className="flex items-center gap-3.5 p-4 rounded-2xl lg-primary hover:border-[var(--accent)] text-left card-3d cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F23868] to-[#FF7B54] text-white flex items-center justify-center shrink-0 tilt-badge-3d">
            <Video size={22} />
          </div>
          <div className="min-w-0">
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
          disabled={!liveEligibility.eligible}
          onClick={() => {
            if (!liveEligibility.eligible) {
              showMessage(liveEligibility.reason ?? 'Requires 1,000+ followers to Go LIVE.');
              return;
            }
            onClose();
            onNavigate({ name: 'GoLivePreview' });
          }}
          title={!liveEligibility.eligible ? liveEligibility.reason : undefined}
          className={`flex items-center gap-3.5 p-4 rounded-2xl lg-primary text-left card-3d transition-all ${
            liveEligibility.eligible
              ? 'hover:border-[#25F4EE] cursor-pointer'
              : 'opacity-55 cursor-not-allowed'
          }`}
        >
          <div
            className={`w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0 tilt-badge-3d ${
              liveEligibility.eligible
                ? 'bg-gradient-to-br from-[#9B5DE5] to-[#25F4EE]'
                : 'bg-white/10 text-white/70'
            }`}
          >
            {liveEligibility.eligible ? <Radio size={22} /> : <Lock size={20} />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-display font-bold text-sm text-[var(--text-primary)]">
                {t.createLiveTitle}
              </span>
              {liveEligibility.eligible ? (
                <span className="px-2 py-0.5 rounded-full bg-[#25F4EE]/15 text-[#25F4EE] text-[9px] font-extrabold uppercase">
                  1,000+ Unlocked
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[9px] font-extrabold">
                  Locked · {followers.toLocaleString()} / 1,000
                </span>
              )}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {liveEligibility.eligible
                ? t.createLiveDesc
                : liveEligibility.reason ?? 'Requires at least 1,000 followers to Go LIVE.'}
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
}> = ({ open, onClose }) => {
  const { preferences } = useTikNp();
  const { t } = useTikNpI18n();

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
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.themeAppearance}
          </div>
          <ThemeSelectorRow />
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
      zIndexClass="z-[var(--z-modal-elevated)]"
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

