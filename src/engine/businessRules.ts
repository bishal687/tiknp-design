/**
 * Centralized, pure, deterministic business rules & policy helpers for TikNP.
 * Never invents unapproved fees, taxes, or payout deductions.
 */

import { PK_RULES } from './tiknpAlgorithms';

export const COIN_PURCHASE_PLATFORM_FEE_RATIO = 0.1;
export const MAX_GIFT_COINS = 20_000;
export const BONUS_PROMO_DURATION_DAYS = 60;
export const BONUS_PROMO_DURATION_MS = BONUS_PROMO_DURATION_DAYS * 24 * 60 * 60 * 1000;
export const LIVE_ACCESS_FOLLOWER_THRESHOLD = 1_000; // Eligible at >= 1,000 followers
export const CREATOR_MIN_WITHDRAWAL_COINS = 2_000;

export interface CoinPurchaseBreakdown {
  isValid: boolean;
  error?: string;
  grossAmountNpr: number;
  platformFeeRatio: number;
  platformFeePct: number;
  platformFeeNpr: number;
  remainingCoinValueNpr: number;
  providerFeeNpr: number | null;
  providerFeeNote: string;
  taxNpr: number | null;
  taxNote: string;
  baseCoins: number;
  bonusCoins: number;
  totalCoinsCredited: number;
}

export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Approved Coin Purchase Rule:
 * - Deducts / accounts 10% platform fee on the purchase amount.
 * - Purchased coins are strictly spend-only inside TikNP (cannot be withdrawn by the buyer).
 * - Promotional bonus coins are granted only during the 2-month (60-day) launch promo window
 *   and are non-withdrawable for both sender and receiving creator.
 */
export function computeCoinPurchaseBreakdown(
  grossAmountNpr: number,
  options?: {
    baseCoins?: number;
    bonusCoins?: number;
    providerName?: string;
    providerFeeNpr?: number | null;
    taxNpr?: number | null;
  }
): CoinPurchaseBreakdown {
  const validAmount = Number.isFinite(grossAmountNpr) && grossAmountNpr > 0;
  const baseCoins = Math.max(0, Math.round(options?.baseCoins ?? 0));
  const bonusCoins = Math.max(0, Math.round(options?.bonusCoins ?? 0));

  if (!validAmount) {
    return {
      isValid: false,
      error: 'Purchase amount must be a positive number greater than 0.',
      grossAmountNpr: 0,
      platformFeeRatio: COIN_PURCHASE_PLATFORM_FEE_RATIO,
      platformFeePct: 10,
      platformFeeNpr: 0,
      remainingCoinValueNpr: 0,
      providerFeeNpr: null,
      providerFeeNote: 'Displayed separately at gateway checkout if applicable',
      taxNpr: null,
      taxNote: 'Calculated by gateway / jurisdiction if applicable',
      baseCoins,
      bonusCoins,
      totalCoinsCredited: baseCoins + bonusCoins,
    };
  }

  const normalizedGross = roundCurrency(grossAmountNpr);
  const platformFeeNpr = roundCurrency(normalizedGross * COIN_PURCHASE_PLATFORM_FEE_RATIO);
  const remainingCoinValueNpr = roundCurrency(normalizedGross - platformFeeNpr);

  return {
    isValid: true,
    grossAmountNpr: normalizedGross,
    platformFeeRatio: COIN_PURCHASE_PLATFORM_FEE_RATIO,
    platformFeePct: 10,
    platformFeeNpr,
    remainingCoinValueNpr,
    providerFeeNpr:
      typeof options?.providerFeeNpr === 'number' && Number.isFinite(options.providerFeeNpr)
        ? roundCurrency(Math.max(0, options.providerFeeNpr))
        : null,
    providerFeeNote: options?.providerName
      ? `${options.providerName} gateway fee (if charged by provider) is shown separately`
      : 'Gateway processing fee shown separately at payment confirmation',
    taxNpr:
      typeof options?.taxNpr === 'number' && Number.isFinite(options.taxNpr)
        ? roundCurrency(Math.max(0, options.taxNpr))
        : null,
    taxNote: 'Applicable local taxes handled separately by payment processor',
    baseCoins,
    bonusCoins,
    totalCoinsCredited: baseCoins + bonusCoins,
  };
}

export interface BonusPromoWindowStatus {
  isActive: boolean;
  daysRemaining: number;
  startedAt: number;
  expiresAt: number;
}

export function getBonusPromoWindowStatus(
  startedAt?: number,
  expiresAt?: number,
  now = Date.now()
): BonusPromoWindowStatus {
  const safeStart =
    typeof startedAt === 'number' && Number.isFinite(startedAt) && startedAt > 0
      ? startedAt
      : now;
  const safeExpires =
    typeof expiresAt === 'number' && Number.isFinite(expiresAt) && expiresAt > safeStart
      ? expiresAt
      : safeStart + BONUS_PROMO_DURATION_MS;
  const remainingMs = Math.max(0, safeExpires - now);
  return {
    isActive: remainingMs > 0,
    daysRemaining: Math.ceil(remainingMs / (24 * 60 * 60 * 1000)),
    startedAt: safeStart,
    expiresAt: safeExpires,
  };
}

export interface DualBucketSpendPlan {
  bonusUsed: number;
  purchasedUsed: number;
  creatorWithdrawableCoins: number;
  creatorBonusCoins: number;
  platformFeeCoins: number;
  creatorTotalCredited: number;
}

/**
 * Dual-Bucket Ledger Settlement:
 * - Spends non-withdrawable promo bonusCoins first, then spend-only purchasedCoins.
 * - Creator receives full ranking/PK value, separated into:
 *   * creatorWithdrawableCoins: funded strictly from sender's purchasedCoins
 *   * creatorBonusCoins: funded from sender's bonusCoins (non-withdrawable in-app coin credit)
 */
export function computeDualBucketGiftSpend(
  totalGiftCoins: number,
  availableBonusCoins: number,
  availablePurchasedCoins: number,
  creatorCreditCoinsTotal: number,
  platformFeeCoins: number
): DualBucketSpendPlan {
  const safeCost = Math.max(0, Math.round(totalGiftCoins));
  const safeBonus = Math.max(0, Math.round(availableBonusCoins));
  const safePurchased = Math.max(0, Math.round(availablePurchasedCoins));

  const bonusUsed = Math.min(safeBonus, safeCost);
  const purchasedUsed = Math.min(safePurchased, Math.max(0, safeCost - bonusUsed));

  if (safeCost <= 0 || creatorCreditCoinsTotal <= 0) {
    return {
      bonusUsed,
      purchasedUsed,
      creatorWithdrawableCoins: 0,
      creatorBonusCoins: 0,
      platformFeeCoins,
      creatorTotalCredited: 0,
    };
  }

  const purchasedRatio = purchasedUsed / safeCost;
  const creatorWithdrawableCoins = Math.round(creatorCreditCoinsTotal * purchasedRatio);
  const creatorBonusCoins = Math.max(0, creatorCreditCoinsTotal - creatorWithdrawableCoins);

  return {
    bonusUsed,
    purchasedUsed,
    creatorWithdrawableCoins,
    creatorBonusCoins,
    platformFeeCoins,
    creatorTotalCredited: creatorCreditCoinsTotal,
  };
}

export interface ShortFeedGiftEligibility {
  recipientFollowersCount: number;
  defaultMaxCoins: number;
  extendedUnlocked: boolean;
  maxAllowedCoins: number;
}

export function getShortFeedGiftEligibility(
  recipientFollowersCount: number
): ShortFeedGiftEligibility {
  const safeFollowers =
    Number.isFinite(recipientFollowersCount) && recipientFollowersCount > 0
      ? Math.floor(recipientFollowersCount)
      : 0;
  return {
    recipientFollowersCount: safeFollowers,
    defaultMaxCoins: MAX_GIFT_COINS,
    extendedUnlocked: true,
    maxAllowedCoins: MAX_GIFT_COINS,
  };
}

export interface GiftSurfaceCheckResult {
  allowed: boolean;
  reason?: string;
  badgeText?: string;
}

/**
 * Evaluates whether a gift coin value is valid (1 to MAX_GIFT_COINS = 20,000 coins per transaction).
 */
export function isGiftEligibleForSurface(
  giftCoinCost: number,
  _surface: 'short_feed' | 'live',
  _recipientFollowersCount: number
): GiftSurfaceCheckResult {
  if (!Number.isFinite(giftCoinCost) || giftCoinCost < 1) {
    return { allowed: false, reason: 'Invalid gift cost.' };
  }

  if (giftCoinCost > MAX_GIFT_COINS) {
    return {
      allowed: false,
      badgeText: `Max ${MAX_GIFT_COINS.toLocaleString()}`,
      reason: `Single gifts are capped at ${MAX_GIFT_COINS.toLocaleString()} coins per transaction.`,
    };
  }

  return { allowed: true };
}

export interface LiveAccessEligibility {
  eligible: boolean;
  followersCount: number;
  requiredFollowers: number;
  followersNeeded: number;
  accountInGoodStanding: boolean;
  reason: string;
}

/**
 * Approved LIVE Access Rule:
 * - Enabled when user reaches at least 1,000 followers (>= 1,000) + good account standing.
 */
export function getLiveAccessEligibility(
  followersCount: number,
  accountStatus: 'active' | 'deactivated_temp' = 'active'
): LiveAccessEligibility {
  const safeFollowers =
    Number.isFinite(followersCount) && followersCount > 0 ? Math.floor(followersCount) : 0;
  const requiredFollowers = LIVE_ACCESS_FOLLOWER_THRESHOLD;
  const meetsFollowerGate = safeFollowers >= requiredFollowers;
  const accountInGoodStanding = accountStatus === 'active';
  const eligible = meetsFollowerGate && accountInGoodStanding;
  const followersNeeded = meetsFollowerGate ? 0 : requiredFollowers - safeFollowers;

  let reason = 'Your account meets the 1,000+ followers threshold and is eligible to go LIVE.';
  if (!accountInGoodStanding) {
    reason = 'Account is currently paused or restricted. Reactivate your account before going LIVE.';
  } else if (!meetsFollowerGate) {
    reason = `LIVE streaming unlocks at ${requiredFollowers.toLocaleString()} followers. You need ${followersNeeded.toLocaleString()} more follower${followersNeeded === 1 ? '' : 's'}.`;
  }

  return {
    eligible,
    followersCount: safeFollowers,
    requiredFollowers,
    followersNeeded,
    accountInGoodStanding,
    reason,
  };
}

export type CreatorMilestoneId =
  | 'new_creator'
  | 'rising_creator'
  | 'rising_star'
  | 'elite_creator'
  | 'icon_creator';

export interface CreatorMilestoneTier {
  id: CreatorMilestoneId;
  name: string;
  rangeLabel: string;
  minFollowers: number;
  maxFollowers: number | null;
  nextTierName: string | null;
  nextTierThreshold: number | null;
  followersToNext: number;
  progressPct: number;
  accentHex: string;
  perksSummary: string;
}

const MILESTONE_BANDS: Array<{
  id: CreatorMilestoneId;
  name: string;
  rangeLabel: string;
  min: number;
  max: number | null;
  accentHex: string;
  perksSummary: string;
}> = [
  {
    id: 'new_creator',
    name: 'New Creator',
    rangeLabel: '0 – 999',
    min: 0,
    max: 999,
    accentHex: '#94A3B8',
    perksSummary: 'Short Feed publishing & gifts up to 20,000 coins',
  },
  {
    id: 'rising_creator',
    name: 'Rising Creator',
    rangeLabel: '1,000 – 9,999',
    min: 1_000,
    max: 9_999,
    accentHex: '#25F4EE',
    perksSummary: 'Go LIVE access unlocked at 1,000+ followers',
  },
  {
    id: 'rising_star',
    name: 'Rising Star',
    rangeLabel: '10,000 – 49,999',
    min: 10_000,
    max: 49_999,
    accentHex: '#B388FF',
    perksSummary: 'Creator Studio analytics, Memberships & PK Battle hosting',
  },
  {
    id: 'elite_creator',
    name: 'Elite Creator',
    rangeLabel: '50,000 – 99,999',
    min: 50_000,
    max: 99_999,
    accentHex: '#FFD166',
    perksSummary: 'Brand Marketplace access & festival spotlight boosts',
  },
  {
    id: 'icon_creator',
    name: 'Icon Creator',
    rangeLabel: '100,000+',
    min: 100_000,
    max: null,
    accentHex: '#F23868',
    perksSummary: 'Headline festival showcase & flagship VIP LIVE spotlight',
  },
];

/**
 * Approved Creator Follower Milestone Tiers (strictly separate from Verified checkmarks).
 */
export function getCreatorMilestoneTier(followersCount: number): CreatorMilestoneTier {
  const safeFollowers =
    Number.isFinite(followersCount) && followersCount > 0 ? Math.floor(followersCount) : 0;

  let bandIdx = MILESTONE_BANDS.findIndex(
    (b) => safeFollowers >= b.min && (b.max === null || safeFollowers <= b.max)
  );
  if (bandIdx === -1) bandIdx = 0;

  const band = MILESTONE_BANDS[bandIdx];
  const nextBand = MILESTONE_BANDS[bandIdx + 1] ?? null;
  const span = nextBand ? Math.max(1, nextBand.min - band.min) : 1;
  const progressPct = nextBand
    ? Math.max(2, Math.min(99, Math.round(((safeFollowers - band.min) / span) * 100)))
    : 100;

  return {
    id: band.id,
    name: band.name,
    rangeLabel: band.rangeLabel,
    minFollowers: band.min,
    maxFollowers: band.max,
    nextTierName: nextBand ? nextBand.name : null,
    nextTierThreshold: nextBand ? nextBand.min : null,
    followersToNext: nextBand ? Math.max(0, nextBand.min - safeFollowers) : 0,
    progressPct,
    accentHex: band.accentHex,
    perksSummary: band.perksSummary,
  };
}

export interface PolicyDisclosureSummary {
  coinPurchaseFeeRule: string;
  giftSplitBackendRule: string;
  purchasedAndBonusCoinRule: string;
  withdrawalThresholdCoins: number;
  twentyPercentRuleStatus: 'UNRESOLVED — PRODUCT DECISION REQUIRED';
  twentyPercentRuleNote: string;
}

export function getCommissionAndWithdrawalPolicyDisclosure(): PolicyDisclosureSummary {
  const creatorPct = Math.round(PK_RULES.CREATOR_SHARE_RATIO * 100);
  const platformPct = 100 - creatorPct;
  return {
    coinPurchaseFeeRule:
      'Coin purchases apply a 10% platform service fee (e.g., NPR 1,000 = NPR 100 fee + NPR 900 coin value). Payment processor fees and taxes are shown separately.',
    giftSplitBackendRule: `Gift settlement credits ${creatorPct}% to creators (${platformPct}% platform split for gifts >1 coin; 1-coin gifts credit 1 coin). Single gifts are capped at ${MAX_GIFT_COINS.toLocaleString()} coins.`,
    purchasedAndBonusCoinRule:
      'Purchased coins must be spent inside TikNP and cannot be withdrawn by the buyer. Two-month (60-day) promotional bonus coins are non-withdrawable for both sender and receiving creator (senders spend bonus coins first; creators receive ranking credit & in-app re-gift credit only).',
    withdrawalThresholdCoins: CREATOR_MIN_WITHDRAWAL_COINS,
    twentyPercentRuleStatus: 'UNRESOLVED — PRODUCT DECISION REQUIRED',
    twentyPercentRuleNote:
      'Only purchased-coin gift earnings count toward the 2,000 coin payout threshold. Purchased balances and 60-day promotional bonus coins are non-withdrawable.',
  };
}
