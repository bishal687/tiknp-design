import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Check,
  Coins,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Info,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  AppRoute,
  CoinPackage,
  CreatorProfile,
  ExpenseGiftPackage,
  Gift3DArchetype,
  GiftCategory,
  GiftItem,
  GiftRarity,
  PaymentProvider,
} from '../types/tiknp';
import {
  COIN_PACKAGES,
  EXPENSE_GIFT_PACKAGES,
  getRarityColor,
  GIFT_CATALOG,
  GIFT_CATEGORIES,
  inferGiftArchetype,
  resolveCreatorGender,
  resolveGiftCategory,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { Coin3DBadge, CreatorAvatar, TikNpEmptyState, VerifiedBadge } from '../components/CommonComponents';
import { TikNpButton, TikNpIconButton, TikNpPageHeader, TikNpTabs } from '../components/DesignSystem';
import { giftAnimationEngine } from '../engine/GiftAnimationEngine';
import { formatT, translateCategory, translateRarity, useTikNpI18n } from '../i18n/translations';
import { formatBikramSambatDate } from '../utils/nepaliCalendar';
import { giftScheduler } from '../services/giftScheduler';
import { DailyGiftQuotaBanner } from '../components/AutonomousGiftHistory';
import { FestivalsCalendar } from '../components/FestivalsCalendar';
import {
  FESTIVE_GIFT_BUNDLES,
  festivalGiftEngine,
} from '../engine/FestivalGiftEngine';
import { festivalRitualEngine } from '../engine/FestivalRitualEngine';
import {
  getBonusPromoWindowStatus,
  MAX_GIFT_COINS,
} from '../engine/businessRules';
import {
  CoinBalanceCard,
  EarningsBreakdown,
  FeeBreakdownCard,
  PaymentConfirmationSheet,
  PolicyDisclosure,
  PurchaseReceiptData,
  PurchaseSummary,
  TransactionStatusCard,
  WithdrawalBreakdown,
} from '../components/BusinessRuleCards';

const CreatorPackagePickerModal: React.FC<{
  open: boolean;
  pkg: ExpenseGiftPackage | null;
  gift: GiftItem | null;
  creators: CreatorProfile[];
  coinBalance: number;
  onClose: () => void;
  onSelectCreator: (creator: CreatorProfile, message?: string) => void;
  onGoRecharge: () => void;
}> = ({
  open,
  pkg,
  gift,
  creators,
  coinBalance,
  onClose,
  onSelectCreator,
  onGoRecharge,
}) => {
  const { t } = useTikNpI18n();
  const [genderTab, setGenderTab] = useState<'all' | 'female' | 'male'>(
    pkg?.targetGender ??
      (gift?.recommendedFor === 'female' ? 'female' : gift?.recommendedFor === 'male' ? 'male' : 'all')
  );
  const [giftMessage, setGiftMessage] = useState<string>('');

  React.useEffect(() => {
    setGiftMessage('');
    if (pkg) setGenderTab(pkg.targetGender);
    else if (gift?.recommendedFor === 'female' || gift?.recommendedFor === 'male') {
      setGenderTab(gift.recommendedFor);
    } else {
      setGenderTab('all');
    }
  }, [pkg, gift, open]);

  if (!open || (!pkg && !gift)) return null;

  const cost = pkg ? pkg.totalCoins : gift!.coinCost;
  const overGiftLimit = cost > MAX_GIFT_COINS;
  const canAfford = coinBalance >= cost;
  const filteredCreators = creators.filter((c) => {
    if (c.isBlocked) return false;
    if (genderTab === 'all') return true;
    return c.gender === genderTab;
  });

  const pickerModalNode = (
    <div
      className="fixed inset-0 z-[var(--z-modal-base)] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl lg-frosted shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-color)]/60">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              {formatT(t.walletSendItemTitle, {
                name: pkg ? pkg.name : `${gift!.emoji} ${gift!.name}`,
              })}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {cost.toLocaleString()} {t.coins} · {t.catalogChooseCreator}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-full lg-floating flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 min-h-0 p-4 space-y-3 overflow-y-auto">
          {/* Personal Gift Message Input */}
          <div className="p-3 rounded-2xl lg-primary space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="picker-gift-message" className="font-bold text-[var(--text-primary)]">
                💌 Personal Gift Message
              </label>
              <span className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                {giftMessage.length}/100
              </span>
            </div>
            <input
              id="picker-gift-message"
              type="text"
              maxLength={100}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder="Write a personal note to include..."
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#25F4EE]"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl lg-primary">
            {[
              { id: 'all' as const, label: t.catalogAllCreators },
              { id: 'female' as const, label: t.catalogFemale },
              { id: 'male' as const, label: t.catalogMale },
            ].map((tabOpt) => (
              <button
                key={tabOpt.id}
                type="button"
                onClick={() => setGenderTab(tabOpt.id)}
                className={`min-h-[36px] py-1.5 rounded-xl text-xs font-bold cursor-pointer truncate px-1 ${
                  genderTab === tabOpt.id
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tabOpt.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredCreators.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={!canAfford || overGiftLimit}
                onClick={() => onSelectCreator(c, giftMessage.trim() || undefined)}
                className="w-full p-3 rounded-2xl lg-primary hover:border-[#F23868] disabled:opacity-50 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CreatorAvatar
                    displayName={c.displayName}
                    size={40}
                    isLive={c.isLiveNow}
                    genreKey={c.genreKey}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {c.displayName}
                      </span>
                      {c.verified && <VerifiedBadge size={13} />}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      @{c.username} ·{' '}
                      {c.gender === 'female'
                        ? t.catalogFemale
                        : c.gender === 'male'
                          ? t.catalogMale
                          : t.sendGiftGenderDuo}{' '}
                      · {c.genreKey}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-extrabold whitespace-nowrap">
                  <Send size={11} /> {t.send} · {cost.toLocaleString()}🪙
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="shrink-0 border-t border-[var(--border-color)]/60 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--text-secondary)]">{t.sendGiftBalance}</div>
            <div className="font-mono-num text-sm font-extrabold text-[#FFD166]">
              🪙 {coinBalance.toLocaleString()} {t.coins}
            </div>
          </div>
          {overGiftLimit ? (
            <span className="text-[11px] font-bold text-[#EF4444]">
              Exceeds {MAX_GIFT_COINS.toLocaleString()} 🪙 limit
            </span>
          ) : !canAfford ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoRecharge();
              }}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFD166] text-[#090612] text-xs font-extrabold shadow-lg cursor-pointer shrink-0"
            >
              {formatT(t.sendGiftNeedCoins, { amount: (cost - coinBalance).toLocaleString() })}
            </button>
          ) : (
            <span className="text-[11px] font-bold text-[#25F4EE] text-right">
              {t.walletTapCreatorSub}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(pickerModalNode, document.body) : pickerModalNode;
};

export const WalletScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { state, preferences, toggleHideBalance, sendGiftPackage } = useTikNp();
  const { t } = useTikNpI18n();
  const [walletTab, setWalletTab] = useState<'overview' | 'gift_history'>('overview');
  const [giftDirFilter, setGiftDirFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [txFilter, setTxFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | 'completed' | 'pending' | 'failed'>('all');
  const [expensePeriod, setExpensePeriod] = useState<'daily' | 'monthly'>('monthly');
  const [packageGenderTab, setPackageGenderTab] = useState<'female' | 'male'>('female');
  const [pickerPkg, setPickerPkg] = useState<ExpenseGiftPackage | null>(null);

  const filteredTx = useMemo(() => {
    return state.walletTransactions.filter((txItem) => {
      if (txFilter !== 'all' && txItem.txType !== txFilter) return false;
      if (txStatusFilter === 'completed') return txItem.status === 'Completed';
      if (txStatusFilter === 'pending') return txItem.status.toLowerCase().includes('pending');
      if (txStatusFilter === 'failed') return txItem.status.toLowerCase().includes('failed');
      return true;
    });
  }, [state.walletTransactions, txFilter, txStatusFilter]);

  const filteredGiftHistory = useMemo(() => {
    if (giftDirFilter === 'all') return state.giftHistory;
    return state.giftHistory.filter((g) => g.direction === giftDirFilter);
  }, [state.giftHistory, giftDirFilter]);

  const giftHistoryTotals = useMemo(() => {
    let sentCoins = 0;
    let sentCount = 0;
    let receivedCoins = 0;
    let receivedCount = 0;
    for (const gh of state.giftHistory) {
      if (gh.direction === 'sent') {
        sentCoins += gh.coinCost;
        sentCount += 1;
      } else {
        receivedCoins += gh.receiverCreditedCoins ?? gh.coinCost;
        receivedCount += 1;
      }
    }
    return { sentCoins, sentCount, receivedCoins, receivedCount };
  }, [state.giftHistory]);

  const allGifts = useMemo(
    () => [...GIFT_CATALOG, ...state.customGifts],
    [state.customGifts]
  );

  const replayGift3D = (giftName: string, giftEmoji: string, coinCost: number) => {
    const cleanName = giftName.replace(/\s*×\d+$/, '').toLowerCase();
    const matched =
      allGifts.find((g) => g.name.toLowerCase() === cleanName) ??
      allGifts.find((g) => g.emoji === giftEmoji);
    const qtyMatch = giftName.match(/×(\d+)$/);
    const quantity = qtyMatch ? Number(qtyMatch[1]) || 1 : 1;

    giftAnimationEngine.enqueue({
      id: Date.now() + Math.floor(Math.random() * 1000),
      giftId: matched?.id,
      giftName: matched?.name ?? giftName.replace(/\s*×\d+$/, ''),
      giftEmoji: matched?.emoji ?? giftEmoji,
      quantity,
      totalCoins: coinCost,
      coinCost: matched?.coinCost ?? coinCost,
      archetype: matched ? (matched.archetype ?? inferGiftArchetype(matched)) : undefined,
      accentHex: matched?.accentHex,
      senderUsername: preferences.myUsername,
      recipientName: preferences.myUsername,
      isPremium: matched ? matched.tier === 'live_premium' : coinCost >= 50,
      rarity: matched?.rarity,
      isPreview: true,
    });
  };

  const previewGifts = useMemo(
    () => [
      ...allGifts.filter((g) => g.tier === 'short_feed').slice(0, 3),
      ...allGifts.filter((g) => g.tier === 'live_premium').slice(0, 3),
    ],
    [allGifts]
  );

  const expenseAnalytics = useMemo(() => {
    const now = Date.now();
    const dayMs = 86_400_000;
    const cutoff = expensePeriod === 'daily' ? now - dayMs : now - 30 * dayMs;

    const debits = state.walletTransactions.filter(
      (txItem) => txItem.txType === 'debit' && txItem.timestamp >= cutoff
    );
    const recharges = state.walletTransactions.filter(
      (txItem) => txItem.txType === 'credit' && txItem.coinDelta > 0 && txItem.timestamp >= cutoff
    );
    const sentGifts = state.giftHistory.filter(
      (g) => g.direction === 'sent' && g.timestamp >= cutoff
    );
    const receivedGifts = state.giftHistory.filter(
      (g) => g.direction === 'received' && g.timestamp >= cutoff
    );

    const spentCoins = debits.reduce((sum, txItem) => sum + Math.abs(txItem.coinDelta), 0);
    const rechargedNpr = recharges.reduce((sum, txItem) => sum + (txItem.amountNpr ?? 0), 0);
    const rechargedCoins = recharges.reduce((sum, txItem) => sum + txItem.coinDelta, 0);
    const receivedCoins = receivedGifts.reduce((sum, g) => sum + g.coinCost, 0);

    let shortFeedCoins = 0;
    let shortFeedCount = 0;
    let livePremiumCoins = 0;
    let livePremiumCount = 0;

    const categoryMap: Record<GiftCategory, { coins: number; count: number }> = {
      Love: { coins: 0, count: 0 },
      'Nepali Snacks': { coins: 0, count: 0 },
      'Floral & Love': { coins: 0, count: 0 },
      'Culture & Music': { coins: 0, count: 0 },
      'Luxury & Rides': { coins: 0, count: 0 },
      'Himalayan VIP': { coins: 0, count: 0 },
    };

    for (const gh of sentGifts) {
      const cleanName = gh.giftName.replace(/\s*×\d+$/, '').toLowerCase();
      const catalogItem = GIFT_CATALOG.find((c) => c.name.toLowerCase() === cleanName);
      const isShortFeed = catalogItem ? catalogItem.tier === 'short_feed' : gh.coinCost <= 30;
      if (isShortFeed) {
        shortFeedCoins += gh.coinCost;
        shortFeedCount += 1;
      } else {
        livePremiumCoins += gh.coinCost;
        livePremiumCount += 1;
      }

      const category = gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost);
      categoryMap[category].coins += gh.coinCost;
      categoryMap[category].count += 1;
    }

    const categoriesSorted = GIFT_CATEGORIES.map((cat) => ({
      category: cat,
      ...categoryMap[cat],
    })).sort((a, b) => b.coins - a.coins);
    const totalCatCoins = Math.max(
      1,
      categoriesSorted.reduce((s, c) => s + c.coins, 0)
    );

    const otherDebitCoins = Math.max(0, spentCoins - (shortFeedCoins + livePremiumCoins));
    const serviceFeeNpr = Math.round(rechargedNpr * 0.1);

    const dayNames = [t.daySun, t.dayMon, t.dayTue, t.dayWed, t.dayThu, t.dayFri, t.daySat];
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const daysAgo = 6 - i;
      const start = now - (daysAgo + 1) * dayMs;
      const end = now - daysAgo * dayMs;
      const daySpend = state.walletTransactions
        .filter((txItem) => txItem.txType === 'debit' && txItem.timestamp >= start && txItem.timestamp < end)
        .reduce((sum, txItem) => sum + Math.abs(txItem.coinDelta), 0);
      const labelDate = new Date(end - 1);
      const label = daysAgo === 0 ? t.walletTodayLabel : dayNames[labelDate.getDay()];
      return { label, coins: daySpend };
    });

    const maxBar = Math.max(100, ...last7Days.map((d) => d.coins));

    return {
      spentCoins,
      spentNprEst: Math.round(spentCoins * 0.9),
      rechargedNpr,
      rechargedCoins,
      receivedCoins,
      shortFeedCoins,
      shortFeedCount,
      livePremiumCoins,
      livePremiumCount,
      otherDebitCoins,
      serviceFeeNpr,
      sentGiftCount: sentGifts.length,
      categoriesSorted,
      totalCatCoins,
      last7Days,
      maxBar,
    };
  }, [expensePeriod, state.giftHistory, state.walletTransactions, t]);

  const totalBreakdownCoins = Math.max(
    1,
    expenseAnalytics.shortFeedCoins +
      expenseAnalytics.livePremiumCoins +
      expenseAnalytics.otherDebitCoins
  );

  const visibleExpensePackages = useMemo(
    () => EXPENSE_GIFT_PACKAGES.filter((p) => p.targetGender === packageGenderTab),
    [packageGenderTab]
  );

  return (
    <div className="tiknp-page-container space-y-6">
      <TikNpPageHeader
        onBack={onBack}
        title={t.walletTitle}
        actions={
          <TikNpButton
            size="sm"
            variant="secondary"
            onClick={toggleHideBalance}
            aria-label={t.walletToggleBalanceAria}
          >
            {preferences.hideBalance ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{preferences.hideBalance ? t.walletShowBalance : t.walletHideShort}</span>
          </TikNpButton>
        }
      />

      <TikNpTabs
        activeId={walletTab}
        onChange={setWalletTab}
        tabs={[
          { id: 'overview', label: t.walletTabOverview, icon: <Wallet size={14} /> },
          {
            id: 'gift_history',
            label: t.walletTabGiftHistory,
            icon: <Gift size={14} />,
            count: state.giftHistory.length,
          },
        ]}
      />

      {walletTab === 'gift_history' ? (
        <section className="space-y-5">
          {/* Header + Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {t.walletGiftHistoryTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{t.walletGiftHistorySub}</p>
            </div>

            <div className="flex gap-1 p-1 rounded-xl lg-frosted">
              {[
                { id: 'all' as const, label: t.all },
                { id: 'sent' as const, label: t.catalogSent },
                { id: 'received' as const, label: t.catalogReceived },
              ].map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  onClick={() => setGiftDirFilter(dir.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    giftDirFilter === dir.id
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>
          </div>

          {/* Flat Summary KPIs */}
          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl lg-crystal space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <ArrowUpRight size={13} className="text-[#F23868]" />
                <span>{t.walletTotalSentLabel}</span>
              </div>
              <div className="font-display font-mono-num text-xl font-extrabold text-[#F23868]">
                {preferences.hideBalance
                  ? '••••'
                  : `${giftHistoryTotals.sentCoins.toLocaleString()} 🪙`}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                {formatT(t.walletGiftsCount, { count: giftHistoryTotals.sentCount })}
              </div>
            </div>

            <div className="p-4 rounded-2xl lg-crystal space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <ArrowDownLeft size={13} className="text-[#22C55E]" />
                <span>{t.walletTotalReceivedLabel}</span>
              </div>
              <div className="font-display font-mono-num text-xl font-extrabold text-[#22C55E]">
                {preferences.hideBalance
                  ? '••••'
                  : `+${giftHistoryTotals.receivedCoins.toLocaleString()} 🪙`}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                {formatT(t.walletGiftsCount, { count: giftHistoryTotals.receivedCount })}
              </div>
            </div>
          </div>

          {filteredGiftHistory.length === 0 ? (
            <TikNpEmptyState
              title={formatT(t.catalogNoHistoryTitle, {
                filter:
                  giftDirFilter === 'received'
                    ? t.catalogReceived
                    : giftDirFilter === 'sent'
                      ? t.catalogSent
                      : t.all,
              })}
              subtitle={t.catalogNoHistorySub}
            />
          ) : (
            <div className="divide-y divide-[var(--border-color)]/60 rounded-2xl lg-primary overflow-hidden">
              {filteredGiftHistory.map((gh) => {
                const isSent = gh.direction === 'sent';
                const cat = gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost);
                const senderHandle = isSent ? preferences.myUsername : gh.peerUsername;
                const receiverHandle = isSent ? gh.peerUsername : preferences.myUsername;
                const formattedDate = new Date(gh.timestamp).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });
                const matchedCreator = state.creators.find(
                  (c) => c.username.toLowerCase() === gh.peerUsername.toLowerCase()
                );

                return (
                  <div
                    key={gh.id}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-2xl shrink-0 mt-0.5">{gh.giftEmoji}</span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {gh.giftName}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              isSent ? 'text-[#F23868]' : 'text-[#22C55E]'
                            }`}
                          >
                            · {isSent ? t.walletDirectionSent : t.walletDirectionReceived}
                          </span>
                          <span className="text-[11px] text-[var(--text-secondary)]">
                            · {translateCategory(cat, t)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap text-xs text-[var(--text-secondary)]">
                          <span>@{senderHandle}</span>
                          <span>→</span>
                          {matchedCreator && isSent ? (
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({ name: 'UserProfile', creatorId: matchedCreator.id })
                              }
                              className="font-semibold text-[#25F4EE] hover:underline cursor-pointer"
                            >
                              @{receiverHandle}
                            </button>
                          ) : (
                            <span className="font-semibold text-[var(--text-primary)]">
                              @{receiverHandle}
                            </span>
                          )}
                          <span>· {formattedDate} ({gh.createdAtLabel})</span>
                        </div>
                        {gh.message && (
                          <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#25F4EE]/12 border border-[#25F4EE]/30 text-[11px] text-[#25F4EE]">
                            <span>💌 "{gh.message}"</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <div
                          className={`font-mono-num text-sm font-extrabold ${
                            isSent ? 'text-[#F23868]' : 'text-[#22C55E]'
                          }`}
                        >
                          {isSent ? '-' : '+'}
                          {gh.coinCost.toLocaleString()} 🪙
                        </div>
                        {gh.receiverCreditedCoins !== undefined && (
                          <div className="text-[10px] font-mono-num text-[var(--text-secondary)]">
                            @{gh.peerUsername} +{gh.receiverCreditedCoins.toLocaleString()}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => replayGift3D(gh.giftName, gh.giftEmoji, gh.coinCost)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full lg-floating hover:border-[#25F4EE] text-xs font-bold text-[#25F4EE] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <Play size={12} />
                        <span>{t.walletPreviewBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Crystal Glass Coin Balance Hero */}
          <CoinBalanceCard
            balance={preferences.coinBalance}
            purchasedCoins={preferences.totalPurchasedCoins}
            purchasedRemainingCoins={
              preferences.purchasedCoinBalance ??
              Math.max(0, preferences.coinBalance - (preferences.bonusCoinBalance ?? 0))
            }
            bonusRemainingCoins={preferences.bonusCoinBalance ?? 0}
            promoDaysRemaining={
              getBonusPromoWindowStatus(
                preferences.bonusPromoStartedAt,
                preferences.bonusPromoExpiresAt
              ).daysRemaining
            }
            spentCoins={preferences.totalSpentCoins}
            earnedCoins={preferences.creatorEarnedCoins}
            withdrawableEarnedCoins={
              preferences.creatorWithdrawableCoins ?? preferences.creatorEarnedCoins
            }
            hideBalance={preferences.hideBalance}
            onRecharge={() => onNavigate({ name: 'CoinRecharge' })}
            onViewEarnings={() => onNavigate({ name: 'Earnings' })}
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                document.getElementById('wallet-ledger')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="min-h-[56px] p-2.5 rounded-2xl lg-floating hover:border-[#25F4EE]/50 flex flex-col items-center justify-center gap-1 cursor-pointer min-w-0"
            >
              <CreditCard size={17} className="text-[#25F4EE] shrink-0" />
              <span className="text-[11px] sm:text-xs font-semibold text-[var(--text-primary)] truncate max-w-full">
                {t.walletLedgerTitle}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'Earnings' })}
              className="min-h-[56px] p-2.5 rounded-2xl lg-floating hover:border-[#22C55E]/50 flex flex-col items-center justify-center gap-1 cursor-pointer min-w-0"
            >
              <TrendingUp size={17} className="text-[#22C55E] shrink-0" />
              <span className="text-[11px] sm:text-xs font-semibold text-[var(--text-primary)] truncate max-w-full">
                {t.quickEarnings}
              </span>
            </button>
          </div>

          <DailyGiftQuotaBanner
            compact
            onOpenNotifications={() => onNavigate({ name: 'Notifications' })}
          />

          {/* Flat Gift Catalog Preview Strip (no nested boxes) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {t.walletGiftCatalogBtn}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'GiftCatalog' })}
                className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
              >
                {t.walletSeeAll} &gt;
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {previewGifts.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onNavigate({ name: 'GiftCatalog' })}
                  className="p-2.5 rounded-2xl lg-crystal hover:border-[var(--accent)] text-center cursor-pointer transition-colors"
                >
                  <div className="text-2xl">{g.emoji}</div>
                  <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate mt-1">
                    {g.name}
                  </div>
                  <div className="font-mono-num text-[11px] font-extrabold text-[#FFD166]">
                    🪙 {g.coinCost}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Streamlined Single-Level Expense Summary */}
          <section className="rounded-2xl lg-primary p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <BarChart3 size={17} className="text-[#F23868] shrink-0" />
                <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                  {t.walletExpenseTitle}
                </h2>
              </div>

              <div className="flex p-1 rounded-xl lg-frosted">
                <button
                  type="button"
                  onClick={() => setExpensePeriod('daily')}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    expensePeriod === 'daily'
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t.walletDaily24h}
                </button>
                <button
                  type="button"
                  onClick={() => setExpensePeriod('monthly')}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    expensePeriod === 'monthly'
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t.walletMonthly30d}
                </button>
              </div>
            </div>

            {/* KPI Strip separated by hairline dividers */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[var(--border-color)]">
              <div className="space-y-0.5">
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {expensePeriod === 'daily' ? t.walletTodayGiftSpend : t.walletMonthlyGiftSpend}
                </div>
                <div className="font-display font-mono-num text-xl font-extrabold text-[#F23868]">
                  {preferences.hideBalance
                    ? '••••'
                    : `${expenseAnalytics.spentCoins.toLocaleString()} ${t.coins}`}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                  ≈ NPR {preferences.hideBalance ? '••••' : expenseAnalytics.spentNprEst.toLocaleString()} ·{' '}
                  {formatT(t.walletGiftsCount, { count: expenseAnalytics.sentGiftCount })}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {expensePeriod === 'daily' ? t.walletTodayRecharged : t.walletMonthlyRecharged}
                </div>
                <div className="font-display font-mono-num text-xl font-extrabold text-[#FFD166]">
                  NPR {preferences.hideBalance ? '••••' : expenseAnalytics.rechargedNpr.toLocaleString()}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                  {formatT(t.walletFeeEst, {
                    coins: expenseAnalytics.rechargedCoins.toLocaleString(),
                    fee: expenseAnalytics.serviceFeeNpr,
                  })}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {expensePeriod === 'daily' ? t.walletTodayGiftsReceived : t.walletMonthlyGiftsReceived}
                </div>
                <div className="font-display font-mono-num text-xl font-extrabold text-[#25F4EE]">
                  +{preferences.hideBalance ? '••••' : expenseAnalytics.receivedCoins.toLocaleString()}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">{t.walletCreatorInflow}</div>
              </div>
            </div>

            {/* Tier Split & 7-Day Trend */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[var(--border-color)]">
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[var(--text-primary)]">{t.walletSpendByTier}</div>
                {[
                  {
                    label: t.walletTierShortLabel,
                    coins: expenseAnalytics.shortFeedCoins,
                    color: '#25F4EE',
                  },
                  {
                    label: t.walletTierLiveLabel,
                    coins: expenseAnalytics.livePremiumCoins,
                    color: '#F23868',
                  },
                  {
                    label: t.walletTierOtherLabel,
                    coins: expenseAnalytics.otherDebitCoins,
                    color: '#FFD166',
                  },
                ].map((row) => {
                  const pct = Math.round((row.coins / totalBreakdownCoins) * 100);
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--text-primary)] truncate">
                          {row.label}
                        </span>
                        <span className="font-mono-num font-bold shrink-0" style={{ color: row.color }}>
                          {row.coins.toLocaleString()} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(row.coins > 0 ? 6 : 0, pct)}%`,
                            backgroundColor: row.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-primary)]">{t.wallet7DayTrend}</span>
                  <span className="text-[10px] font-mono-num text-[var(--text-secondary)]">
                    {t.walletCoinsPerDay}
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-2">
                  {expenseAnalytics.last7Days.map((d) => {
                    const hPct =
                      d.coins === 0
                        ? 8
                        : Math.max(16, Math.round((d.coins / expenseAnalytics.maxBar) * 100));
                    return (
                      <div key={d.label} className="flex flex-col items-center justify-end gap-1 h-full">
                        <span className="font-mono-num text-[9px] text-[var(--text-secondary)]">
                          {d.coins > 0 ? d.coins : ''}
                        </span>
                        <div
                          className={`w-full max-w-[24px] rounded-t-lg transition-all ${
                            d.coins > 0
                              ? 'bg-gradient-to-t from-[#F23868] to-[#9B5DE5]'
                              : 'bg-[var(--bg-primary)]'
                          }`}
                          style={{ height: `${hPct}%` }}
                        />
                        <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                          {d.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Top Gift Categories */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--border-color)]">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                {t.walletCatsGiftedTitle} ({expensePeriod === 'daily' ? '24h' : '30d'})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5">
                {expenseAnalytics.categoriesSorted.slice(0, 4).map((row) => {
                  const pct = Math.round((row.coins / expenseAnalytics.totalCatCoins) * 100);
                  return (
                    <div key={row.category} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--text-primary)] truncate">
                          {translateCategory(row.category, t)}
                        </span>
                        <span className="font-mono-num font-bold text-[#FFD166] shrink-0">
                          {row.coins} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#F23868] to-[#25F4EE]"
                          style={{ width: `${Math.max(row.coins > 0 ? 5 : 0, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Gift Packages (Single-level cards, no outer wrapper box) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {t.walletPackagesTitle}
              </h2>
              <div className="flex p-1 rounded-xl lg-frosted">
                {[
                  { id: 'female' as const, label: t.sendGiftGenderFemale },
                  { id: 'male' as const, label: t.sendGiftGenderMale },
                ].map((genderOpt) => (
                  <button
                    key={genderOpt.id}
                    type="button"
                    onClick={() => setPackageGenderTab(genderOpt.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      packageGenderTab === genderOpt.id
                        ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {genderOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {visibleExpensePackages.map((pkg) => {
                const packItems = pkg.giftIds
                  .map((id) => GIFT_CATALOG.find((g) => g.id === id))
                  .filter((g): g is GiftItem => Boolean(g));
                return (
                  <div
                    key={pkg.id}
                    className="p-4 rounded-2xl lg-crystal flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-extrabold" style={{ color: pkg.accentColor }}>
                          {pkg.expenseBand}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {translateCategory(pkg.dominantCategory, t)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-2xl py-0.5">
                        {packItems.map((it) => (
                          <span key={it.id} title={`${it.name} (${it.coinCost} ${t.coins})`}>
                            {it.emoji}
                          </span>
                        ))}
                      </div>

                      <div>
                        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
                          {pkg.name}
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{pkg.reason}</p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-mono-num text-sm font-extrabold text-[#FFD166]">
                          🪙 {pkg.totalCoins.toLocaleString()}
                        </div>
                        <div className="text-[10px] font-mono-num text-[var(--text-secondary)]">
                          ≈ NPR {pkg.priceNprEst.toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickerPkg(pkg)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer"
                      >
                        <Send size={12} /> {t.sendGiftSendPack}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Creator Coin Accounts Leaderboard (single-level list) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {t.walletCreatorAccountsTitle}
              </h2>
              <span className="font-mono-num text-xs font-bold text-[#22C55E]">
                {Object.keys(state.creatorCoinAccounts).length} {t.walletActiveLedgers}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.values(state.creatorCoinAccounts)
                .sort((a, b) => b.netEarnedCoins - a.netEarnedCoins)
                .slice(0, 6)
                .map((acc) => {
                  const matchedCreator = state.creators.find(
                    (c) => c.username.toLowerCase() === acc.username.toLowerCase()
                  );
                  return (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={() =>
                        matchedCreator && onNavigate({ name: 'UserProfile', creatorId: matchedCreator.id })
                      }
                      className="p-3 rounded-2xl lg-primary hover:border-[#25F4EE]/50 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CreatorAvatar
                          displayName={acc.displayName}
                          size={38}
                          isLive={matchedCreator?.isLiveNow}
                          genreKey={matchedCreator?.genreKey}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {acc.lastGiftEmoji ? `${acc.lastGiftEmoji} ` : ''}@{acc.username}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)] font-mono-num truncate">
                            {acc.giftsReceivedCount} {t.walletGrossLabel} {acc.grossGiftedCoins.toLocaleString()} 🪙
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-xs font-extrabold text-[#22C55E]">
                          +{acc.netEarnedCoins.toLocaleString()} 🪙
                        </div>
                        <div className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                          ≈ NPR {Math.round(acc.netEarnedCoins * 0.9).toLocaleString()}
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </section>

          {/* Transaction Ledger */}
          <section id="wallet-ledger" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {t.walletLedgerTitle}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex gap-1 p-1 rounded-xl lg-frosted">
                  {[
                    { id: 'all' as const, label: t.walletAll },
                    { id: 'credit' as const, label: t.walletCoinsIn },
                    { id: 'debit' as const, label: t.walletCoinsOut },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTxFilter(f.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        txFilter === f.id
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1 p-1 rounded-xl lg-frosted overflow-x-auto no-scrollbar">
                  {[
                    { id: 'all' as const, label: t.walletFilterAll },
                    { id: 'completed' as const, label: t.walletFilterCompleted },
                    { id: 'pending' as const, label: t.walletFilterPending },
                    { id: 'failed' as const, label: t.walletFilterFailed },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setTxStatusFilter(st.id)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        txStatusFilter === st.id
                          ? 'bg-[#25F4EE] text-[#0B0C10]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredTx.length === 0 ? (
              <TikNpEmptyState title={t.walletNoTxTitle} subtitle={t.walletNoTxSub} />
            ) : (
              <div className="space-y-2.5">
                {filteredTx.map((tx) => {
                  const statusLower = tx.status.toLowerCase();
                  const cardStatus: 'Completed' | 'Pending Policy' | 'Pending' | 'Failed' =
                    tx.status === 'Completed'
                      ? 'Completed'
                      : statusLower.includes('fail')
                        ? 'Failed'
                        : statusLower.includes('policy')
                          ? 'Pending Policy'
                          : 'Pending';

                  const feeDetail =
                    typeof tx.platformFeeNpr === 'number'
                      ? `10% Platform Fee: NPR ${tx.platformFeeNpr.toLocaleString()}${
                          typeof tx.netCoinValueNpr === 'number'
                            ? ` · Net Coin Value: NPR ${tx.netCoinValueNpr.toLocaleString()}`
                            : ''
                        }`
                      : null;

                  return (
                    <TransactionStatusCard
                      key={tx.id}
                      title={tx.title}
                      subtitle={`${tx.subtitle} · ${tx.createdAtLabel}`}
                      amountLabel={formatT(t.walletCoinsDelta, {
                        delta: tx.coinDelta > 0 ? `+${tx.coinDelta}` : tx.coinDelta,
                      })}
                      status={cardStatus}
                      feeDetail={feeDetail}
                    />
                  );
                })}
              </div>
            )}
          </section>

          <PolicyDisclosure />
        </>
      )}

      <CreatorPackagePickerModal
        open={Boolean(pickerPkg)}
        pkg={pickerPkg}
        gift={null}
        creators={state.creators}
        coinBalance={preferences.coinBalance}
        onClose={() => setPickerPkg(null)}
        onGoRecharge={() => onNavigate({ name: 'CoinRecharge' })}
        onSelectCreator={(creator, message) => {
          if (!pickerPkg) return;
          const ok = sendGiftPackage({
            pkg: pickerPkg,
            recipientName: creator.displayName,
            recipientUsername: creator.username,
            recipientGender: creator.gender,
            message,
          });
          if (ok) setPickerPkg(null);
        }}
      />
    </div>
  );
};

export const CoinRechargeScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { preferences, isProcessingPayment, purchaseCoins } = useTikNp();
  const { t } = useTikNpI18n();
  const [selectedPkg, setSelectedPkg] = useState<CoinPackage>(COIN_PACKAGES[1]);
  const [provider, setProvider] = useState<PaymentProvider>(PaymentProvider.KHALTI);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<PurchaseReceiptData | null>(null);
  const promoStatus = getBonusPromoWindowStatus(
    preferences.bonusPromoStartedAt,
    preferences.bonusPromoExpiresAt
  );

  const handleCheckout = async () => {
    const ok = await purchaseCoins(selectedPkg, provider);
    if (ok) {
      setConfirmOpen(false);
      setLastReceipt({
        txId: `TX-${Date.now().toString().slice(-6)}`,
        packageName: selectedPkg.name ?? `${selectedPkg.coins.toLocaleString()} Coins`,
        providerName: provider,
        amountNpr: selectedPkg.priceNpr,
        baseCoins: selectedPkg.coins,
        bonusCoins: promoStatus.isActive ? selectedPkg.bonusCoins : 0,
        status: 'Completed',
        timestampLabel: 'Just now',
      });
    }
  };

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader
        onBack={onBack}
        title={t.rechargeTitle}
        subtitle={`${t.walletBalancePrefix} ${preferences.coinBalance.toLocaleString()} ${t.coins}`}
      />

      {lastReceipt && (
        <PurchaseSummary receipt={lastReceipt} onDismiss={() => setLastReceipt(null)} />
      )}

      <div className="relative rounded-3xl overflow-hidden lg-crystal p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              {t.rechargePromoTitle}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-extrabold">
              {promoStatus.isActive ? `${promoStatus.daysRemaining}d left (2-Month Promo)` : 'Promo Ended'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Purchased coins are spend-only (non-withdrawable). Promotional bonus coins remain spend-only for 2 months and cannot be withdrawn by sender or receiving creator.
          </p>
        </div>
        <Coin3DBadge size={46} spin />
      </div>

      <div className="space-y-2.5">
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {t.rechargePackagesLabel}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {COIN_PACKAGES.map((pkg) => {
            const active = selectedPkg.id === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setSelectedPkg(pkg)}
                className={`relative p-3.5 sm:p-4 rounded-2xl lg-crystal text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  active
                    ? '!border-[#FFD166] shadow-[0_0_20px_rgba(255,209,102,0.22)] ring-1 ring-[#FFD166]/45'
                    : 'hover:!border-[#9B5DE5]'
                }`}
              >
                {pkg.badge && (
                  <span
                    className={`absolute -top-2.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider shadow whitespace-nowrap ${
                      pkg.isPopular
                        ? 'bg-gradient-to-r from-[#FF7B54] to-[#F23868] text-white'
                        : 'bg-[#25F4EE] text-[#090612]'
                    }`}
                  >
                    {pkg.badge}
                  </span>
                )}

                <Coins size={18} className="text-[#FFD166] mt-1" />
                <div className="font-display font-mono-num text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                  {pkg.coins.toLocaleString()}
                </div>
                {pkg.name && (
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)] truncate w-full">
                    {pkg.name}
                  </div>
                )}
                {pkg.bonusCoins > 0 && (
                  <span className="font-mono-num text-[10px] font-bold text-[#22C55E]">
                    {formatT(t.walletBonusSuffix, { bonus: pkg.bonusCoins })}
                  </span>
                )}
                <div className="mt-1 font-mono-num font-bold text-xs text-[var(--text-secondary)]">
                  NPR {pkg.priceNpr.toLocaleString()}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setProvider(PaymentProvider.KHALTI)}
          className={`min-h-[52px] p-3.5 rounded-2xl lg-primary flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
            provider === PaymentProvider.KHALTI
              ? '!border-[#6C5CE7] shadow-[0_0_16px_rgba(108,92,231,0.25)]'
              : ''
          }`}
        >
          <CreditCard size={18} className="text-[#6C5CE7]" />
          <span className="font-display font-extrabold text-sm text-[var(--text-primary)]">Khalti</span>
        </button>

        <button
          type="button"
          onClick={() => setProvider(PaymentProvider.ESEWA)}
          className={`min-h-[52px] p-3.5 rounded-2xl lg-primary flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
            provider === PaymentProvider.ESEWA
              ? '!border-[#1ABC9C] shadow-[0_0_16px_rgba(26,188,156,0.25)]'
              : ''
          }`}
        >
          <Wallet size={18} className="text-[#1ABC9C]" />
          <span className="font-display font-extrabold text-sm text-[var(--text-primary)]">eSewa</span>
        </button>
      </div>

      <FeeBreakdownCard
        amountNpr={selectedPkg.priceNpr}
        baseCoins={selectedPkg.coins}
        bonusCoins={selectedPkg.bonusCoins}
        providerName={provider}
      />

      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="w-full min-h-[48px] py-3.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm shadow-[0_6px_22px_rgba(242,56,104,0.45)] hover:opacity-95 cursor-pointer"
      >
        {formatT(t.rechargeContinue, { price: selectedPkg.priceNpr.toLocaleString(), provider })}
      </button>

      <PaymentConfirmationSheet
        open={confirmOpen}
        providerName={provider}
        packageName={selectedPkg.name ?? `${selectedPkg.coins.toLocaleString()} Coins`}
        baseCoins={selectedPkg.coins}
        bonusCoins={selectedPkg.bonusCoins}
        amountNpr={selectedPkg.priceNpr}
        isProcessing={isProcessingPayment}
        onConfirm={handleCheckout}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export const GiftCatalogScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    state,
    preferences,
    sendGift,
    sendGiftPackage,
    addCustomGift,
    removeCustomGift,
    armFestivalAutoGift,
    scheduleFestiveBundleStaggered,
    simulateFestivalDateDispatch,
  } = useTikNp();
  const { t, locale, isNe } = useTikNpI18n();
  const [tab, setTab] = useState<'catalog' | 'festivals' | 'packages' | 'history'>('catalog');
  const [tierFilter, setTierFilter] = useState<'all' | 'short_feed' | 'live_premium'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | GiftCategory>('All');
  const [genderFilter, setGenderFilter] = useState<'all' | 'female' | 'male'>('all');
  const [rarityFilter, setRarityFilter] = useState<'All' | GiftRarity>('All');
  const [festivalSpecialsOnly, setFestivalSpecialsOnly] = useState(false);
  const [selectedBundleId, setSelectedBundleId] = useState<string>(
    FESTIVE_GIFT_BUNDLES[0]?.id ?? 'bundle_dashain_blessings'
  );
  const [bundleCreatorId, setBundleCreatorId] = useState<string>(() => {
    const eligible = state.creators.find((c) => !c.isBlocked && c.isFollowing) ?? state.creators[0];
    return eligible?.id ?? '';
  });
  const [historyFilter, setHistoryFilter] = useState<'received' | 'sent' | 'all'>('received');
  const [previewFestivalId, setPreviewFestivalId] = useState<string | null>(null);
  const [pickerGift, setPickerGift] = useState<GiftItem | null>(null);
  const [pickerPkg, setPickerPkg] = useState<ExpenseGiftPackage | null>(null);
  const [detailGift, setDetailGift] = useState<GiftItem | null>(null);
  const [showCreateGiftModal, setShowCreateGiftModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customEmoji, setCustomEmoji] = useState('🪷');
  const [customCoins, setCustomCoins] = useState(25);
  const [customCategory, setCustomCategory] = useState<GiftCategory>('Culture & Music');
  const [customTier, setCustomTier] = useState<'short_feed' | 'live_premium'>('short_feed');
  const [customArchetype, setCustomArchetype] = useState<Gift3DArchetype>('bloom_lotus');
  const [customAccentHex, setCustomAccentHex] = useState('#25F4EE');

  const seasonalCollection = useMemo(
    () =>
      giftScheduler.getSeasonalCollectionForDate(
        new Date(),
        previewFestivalId ? { festivalIdOverride: previewFestivalId } : undefined
      ),
    [previewFestivalId]
  );

  const festivalSpecialsList = useMemo(
    () => festivalGiftEngine.getFestivalSpecialGifts(new Date()),
    []
  );
  const festivalSpecialGiftIds = useMemo(
    () => new Set(festivalSpecialsList.map((entry) => entry.gift.id)),
    [festivalSpecialsList]
  );

  const eligibleCreators = useMemo(
    () => state.creators.filter((c) => !c.isBlocked),
    [state.creators]
  );
  const selectedBundleCreator = useMemo(
    () => eligibleCreators.find((c) => c.id === bundleCreatorId) ?? eligibleCreators[0],
    [bundleCreatorId, eligibleCreators]
  );
  const selectedBundleSchedule = useMemo(
    () => festivalGiftEngine.computeStaggeredBundleSchedule(selectedBundleId, new Date()),
    [selectedBundleId]
  );

  const isActiveFestivalArmed = useMemo(
    () =>
      state.autonomousGiftRules.some(
        (r) =>
          r.status === 'active' &&
          r.triggerMode === 'bs_festival' &&
          r.festivalId === seasonalCollection.activeFestival.id
      ),
    [state.autonomousGiftRules, seasonalCollection.activeFestival.id]
  );

  const upcomingEventPreviews = useMemo(
    () => giftScheduler.previewUpcomingEventGifts(new Date(), 5),
    []
  );

  const allGifts = useMemo(
    () => [...state.customGifts, ...GIFT_CATALOG],
    [state.customGifts]
  );

  const filteredGifts = useMemo(() => {
    return allGifts.filter((g) => {
      if (festivalSpecialsOnly && !festivalSpecialGiftIds.has(g.id)) return false;
      if (tierFilter !== 'all' && g.tier !== tierFilter) return false;
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      if (genderFilter !== 'all' && g.recommendedFor !== genderFilter && g.recommendedFor !== 'all') {
        return false;
      }
      if (rarityFilter !== 'All' && g.rarity !== rarityFilter) return false;
      return true;
    });
  }, [allGifts, festivalSpecialsOnly, festivalSpecialGiftIds, tierFilter, categoryFilter, genderFilter, rarityFilter]);

  const filteredPackages = useMemo(() => {
    if (genderFilter === 'all') return EXPENSE_GIFT_PACKAGES;
    return EXPENSE_GIFT_PACKAGES.filter((p) => p.targetGender === genderFilter);
  }, [genderFilter]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return state.giftHistory;
    return state.giftHistory.filter((gh) => gh.direction === historyFilter);
  }, [state.giftHistory, historyFilter]);

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader
        onBack={onBack}
        title={
          tab === 'catalog'
            ? t.catalogTitle
            : tab === 'festivals'
              ? t.catalogTabFestivals
              : tab === 'packages'
                ? t.catalogTabPackages
                : t.catalogTabHistory
        }
        subtitle={`${t.walletBalancePrefix} ${preferences.coinBalance.toLocaleString()} ${t.coins}`}
      />

      <TikNpTabs
        activeId={tab}
        onChange={setTab}
        tabs={[
          { id: 'catalog', label: t.catalogTabGifts },
          { id: 'festivals', label: t.catalogTabFestivals },
          { id: 'packages', label: t.catalogTabPackages },
          { id: 'history', label: t.catalogTabHistory },
        ]}
      />

      {tab === 'festivals' ? (
        <FestivalsCalendar
          onScheduleBundle={(bundleId) => {
            setSelectedBundleId(bundleId);
            setTab('packages');
          }}
        />
      ) : tab === 'catalog' ? (
        <>
          <DailyGiftQuotaBanner compact />

          {/* Streamlined Seasonal Highlights */}
          <section aria-label={t.catalogSeasonalTitle} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Sparkles
                    size={15}
                    style={{ color: seasonalCollection.activeSeasonAccentHex }}
                    className="shrink-0"
                  />
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                    {t.catalogFestivalSpecialsTitle}
                  </h2>
                  <span
                    className="text-xs font-bold"
                    style={{ color: seasonalCollection.activeSeasonAccentHex }}
                  >
                    ·{' '}
                    {isNe
                      ? seasonalCollection.activeSeasonNameNe
                      : seasonalCollection.activeSeasonNameEn}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.catalogSeasonalSub} · {formatBikramSambatDate(locale)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => armFestivalAutoGift(seasonalCollection.activeFestival)}
                  className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                    isActiveFestivalArmed
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/45 text-[#4ADE80]'
                      : 'bg-[var(--bg-secondary)] border-[#FFD166]/45 text-[#FFD166]'
                  }`}
                >
                  {isActiveFestivalArmed ? <Check size={11} /> : <Zap size={11} />}
                  <span>
                    {isActiveFestivalArmed
                      ? t.catalogFestivalArmedBtn
                      : t.catalogAutoArmFestivalBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => simulateFestivalDateDispatch(seasonalCollection.activeFestival)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Zap size={11} />
                  <span>{t.catalogTestDateDispatchBtn}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setPreviewFestivalId(null)}
                className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  previewFestivalId === null
                    ? 'bg-[#25F4EE] text-[#090612] border-transparent'
                    : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.catalogSeasonalLiveToday}
              </button>

              {upcomingEventPreviews.map((up) => {
                const active = previewFestivalId === up.event.id;
                const label = isNe
                  ? up.event.nameNe.split(' (')[0]
                  : up.event.nameEn.split(' (')[0];
                return (
                  <button
                    key={up.event.id}
                    type="button"
                    onClick={() => setPreviewFestivalId(up.event.id)}
                    className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white border-transparent'
                        : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{up.primaryGift.emoji}</span>
                    <span>{label}</span>
                    <span className="font-mono-num text-[10px] opacity-80">
                      {up.event.daysUntil === 0 ? t.festiveTodayBadge : `${up.event.daysUntil}d`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {seasonalCollection.gifts.map((entry) => {
                const g = entry.gift;
                const color = getRarityColor(g.rarity);
                return (
                  <div
                    key={g.id}
                    className="p-3.5 rounded-2xl lg-crystal flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-3xl shrink-0">{g.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                            {g.name}
                          </span>
                          {entry.isSignaturePick && (
                            <span className="text-[10px] font-extrabold text-[#FFD166] shrink-0">
                              ★ {t.catalogSeasonalSignatureBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold mt-0.5 truncate" style={{ color }}>
                          {isNe ? entry.matchReasonNe : entry.matchReasonEn}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/60">
                      <span className="font-mono-num text-xs font-extrabold text-[#FFD166]">
                        🪙 {g.coinCost.toLocaleString()}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            festivalGiftEngine.triggerFestivalGiftAnimationAndSound({
                              festival: seasonalCollection.activeFestival,
                              gift: g,
                              senderUsername: preferences.myUsername,
                              recipientName: preferences.myDisplayName,
                              recipientUsername: preferences.myUsername,
                              soundEnabled: preferences.soundEffectsEnabled,
                            });
                          }}
                          className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-full lg-floating !border-[#FFD166]/45 text-[#FFD166] text-[11px] font-bold cursor-pointer"
                          title={entry.festiveAnimationLabel}
                        >
                          <Sparkles size={10} /> {t.catalogSeasonalFestive3dBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickerGift(g)}
                          className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Send size={10} /> {t.send}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tier Selector & Create Custom Gift CTA */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[240px] grid grid-cols-3 gap-1.5 p-1 rounded-2xl lg-frosted">
              {[
                { id: 'all' as const, label: t.sendGiftTabAll },
                { id: 'short_feed' as const, label: t.sendGiftTabShort },
                { id: 'live_premium' as const, label: t.sendGiftTabLive },
              ].map((tierOpt) => (
                <button
                  key={tierOpt.id}
                  type="button"
                  onClick={() => setTierFilter(tierOpt.id)}
                  className={`min-h-[38px] py-1.5 px-1 rounded-xl text-xs font-bold cursor-pointer truncate ${
                    tierFilter === tierOpt.id
                      ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tierOpt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowCreateGiftModal(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-2xl bg-gradient-to-r from-[#25F4EE] to-[#9B5DE5] text-[#090612] text-xs font-extrabold cursor-pointer whitespace-nowrap shadow-[0_6px_18px_rgba(37,244,238,0.28)]"
            >
              <Plus size={14} />
              <span>{t.catalogAddGiftBtn}</span>
            </button>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFestivalSpecialsOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                festivalSpecialsOnly
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FFD166] text-[#090612] border-transparent'
                  : 'bg-[var(--bg-secondary)] border-[#FFD166]/45 text-[#FFD166]'
              }`}
            >
              <Sparkles size={12} />
              <span>{t.catalogFestivalSpecialsFilter}</span>
              <span className="font-mono-num opacity-85">({festivalSpecialGiftIds.size})</span>
            </button>
            {(['All', ...GIFT_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#25F4EE] text-[#090612]'
                    : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                }`}
              >
                {translateCategory(cat, t)}
              </button>
            ))}
          </div>

          {/* Gender + Rarity Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all' as const, label: t.catalogAllCreators },
                { id: 'female' as const, label: t.sendGiftGenderMatchF },
                { id: 'male' as const, label: t.sendGiftGenderMatchM },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenderFilter(g.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    genderFilter === g.id
                      ? 'bg-[#F23868] text-white'
                      : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
              {(['All', ...Object.values(GiftRarity)] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRarityFilter(r)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    rarityFilter === r
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                  }`}
                >
                  {r === 'All' ? t.all : translateRarity(r, t)}
                </button>
              ))}
            </div>
          </div>

          {/* Responsive Gift Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredGifts.map((g) => {
              const color = getRarityColor(g.rarity);
              const availability = giftScheduler.getGiftFestivalAvailability(g);
              const festMatch = availability.matchedFestival;
              const festLabel = festMatch
                ? isNe
                  ? festMatch.nameNe.split(' (')[0]
                  : festMatch.nameEn.split(' (')[0]
                : '';
              const bsDateLabel = festMatch
                ? isNe
                  ? festMatch.bsDateFormattedNe
                  : festMatch.bsDateFormattedEn
                : '';
              const surfaceLabel =
                g.coinCost <= MAX_GIFT_COINS
                  ? `${g.tier === 'short_feed' ? t.giftBadgeShort : t.giftBadgeLive} · ≤ ${MAX_GIFT_COINS.toLocaleString()} 🪙`
                  : `Exceeds ${MAX_GIFT_COINS.toLocaleString()} 🪙 limit`;
              return (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl lg-crystal flex items-start gap-3.5"
                >
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl lg-floating flex items-center justify-center text-2xl sm:text-3xl shrink-0">
                    {g.emoji}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                          {g.name}
                        </span>
                        {g.isCustom && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/35 text-[9px] font-extrabold text-[#25F4EE] shrink-0">
                            {t.catalogCustomGiftBadge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold shrink-0" style={{ color }}>
                        {translateCategory(g.category, t)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{g.description}</p>
                    <div className="text-[10px] font-mono-num font-bold text-[#25F4EE]">
                      {surfaceLabel}
                    </div>
                    {availability.isFestivalTied && festMatch && (
                      <div className="text-[11px] font-mono-num text-[#FFD166] truncate">
                        {availability.isActiveToday
                          ? formatT(t.catalogFestivalActiveToday, { bsDate: bsDateLabel })
                          : formatT(t.catalogFestivalUnlockOn, {
                              festival: festLabel,
                              bsDate: bsDateLabel,
                            })}
                      </div>
                    )}
                    <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-extrabold text-[#FFD166]">
                        🪙 {g.coinCost.toLocaleString()} {t.coins}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {g.isCustom && (
                          <button
                            type="button"
                            onClick={() => removeCustomGift(g.id)}
                            aria-label={`Delete ${g.name}`}
                            className="w-9 h-9 rounded-full lg-floating hover:border-[#EF4444] text-[var(--text-secondary)] hover:text-[#EF4444] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailGift(g)}
                          aria-label={g.name}
                          className="w-9 h-9 rounded-full lg-floating hover:border-[#B388FF] text-[var(--text-secondary)] hover:text-[#B388FF] flex items-center justify-center cursor-pointer"
                        >
                          <Info size={13} />
                        </button>
                        {availability.isFestivalTied && festMatch && (
                          <button
                            type="button"
                            onClick={() =>
                              armFestivalAutoGift(
                                festMatch,
                                undefined,
                                g,
                                availability.recommendedTimeLocal
                              )
                            }
                            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-full lg-floating !border-[#FFD166]/45 text-[#FFD166] text-[11px] font-bold cursor-pointer"
                            title={t.catalogAutoArmFestivalBtn}
                          >
                            {t.catalogAutoArmGiftBtn}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            giftAnimationEngine.enqueue({
                              id: Date.now(),
                              giftId: g.id,
                              category: g.category,
                              rarity: g.rarity,
                              archetype: g.archetype ?? inferGiftArchetype(g),
                              accentHex: g.accentHex,
                              coinCost: g.coinCost,
                              senderUsername: preferences.myUsername,
                              recipientName: preferences.myDisplayName,
                              recipientUsername: preferences.myUsername,
                              giftName: g.name,
                              giftEmoji: g.emoji,
                              quantity: 1,
                              totalCoins: g.coinCost,
                              isPremium: g.tier === 'live_premium',
                              isPreview: true,
                            });
                          }}
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-full lg-floating !border-[#25F4EE]/45 text-[#25F4EE] text-[11px] font-bold cursor-pointer"
                          title={t.preview3d}
                        >
                          <Play size={10} fill="currentColor" /> 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickerGift(g)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Send size={11} /> {t.send}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : tab === 'packages' ? (
        <div className="space-y-5">
          {/* Staggered Festive Gifting Bundles */}
          <section className="rounded-2xl lg-primary p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 text-xs font-bold text-[#FFD166]">
                  <Sparkles size={14} />
                  <span>{t.catalogFestiveBundlesTitle}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{t.catalogFestiveBundlesSub}</p>
              </div>
              {selectedBundleSchedule && (
                <button
                  type="button"
                  onClick={() => {
                    festivalRitualEngine.triggerDeliverySoundscape(
                      selectedBundleSchedule.festival.id,
                      preferences.soundEffectsEnabled
                    );
                    festivalGiftEngine.triggerFestivalGiftAnimationAndSound({
                      festival: selectedBundleSchedule.festival,
                      gift: selectedBundleSchedule.items[0]?.gift,
                      senderUsername: preferences.myUsername,
                      recipientName:
                        selectedBundleCreator?.displayName ?? preferences.myDisplayName,
                      recipientUsername:
                        selectedBundleCreator?.username ?? preferences.myUsername,
                      soundEnabled: preferences.soundEffectsEnabled,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-primary)] border border-[#FFD166]/45 text-xs font-bold text-[#FFD166] cursor-pointer"
                >
                  <Play size={12} fill="currentColor" />
                  <span>{t.catalogPackPreviewSoundBtn}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {FESTIVE_GIFT_BUNDLES.map((b) => {
                const active = b.id === selectedBundleId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBundleId(b.id)}
                    className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-2xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'text-white border-transparent'
                        : 'bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    style={
                      active
                        ? { background: `linear-gradient(135deg, ${b.accentHex}, #9B5DE5)` }
                        : undefined
                    }
                  >
                    <span>{isNe ? b.nameNe : b.nameEn}</span>
                    <span className="font-mono-num text-[11px] opacity-85">{b.steps.length}d</span>
                  </button>
                );
              })}
            </div>

            {selectedBundleSchedule && (
              <div className="space-y-3.5 pt-1">
                <div className="text-xs text-[var(--text-secondary)]">
                  {isNe
                    ? selectedBundleSchedule.bundle.taglineNe
                    : selectedBundleSchedule.bundle.taglineEn}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-color)]">
                  {selectedBundleSchedule.items.map((step) => (
                    <div
                      key={`${selectedBundleSchedule.bundle.id}-${step.stepIndex}`}
                      className="pt-2.5 md:pt-0 md:pl-3 first:pt-0 first:pl-0 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className="font-extrabold truncate"
                          style={{ color: selectedBundleSchedule.bundle.accentHex }}
                        >
                          {isNe ? step.dayLabelNe : step.dayLabelEn}
                        </span>
                        <span className="font-mono-num text-[var(--text-secondary)] shrink-0">
                          {step.sendTimeLocal}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl shrink-0">{step.gift.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {step.gift.name} ×{step.quantity}
                          </div>
                          <div className="text-[10px] font-mono-num text-[var(--text-secondary)] truncate">
                            {isNe ? step.scheduledBsDateNe : step.scheduledBsDateEn}
                          </div>
                        </div>
                        <span className="font-mono-num text-xs font-extrabold text-[#FFD166] shrink-0">
                          {step.coinCost} 🪙
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)]">
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap shrink-0">
                      {t.catalogPackRecipientLabel}:
                    </span>
                    {eligibleCreators.slice(0, 6).map((c) => {
                      const active = selectedBundleCreator?.id === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setBundleCreatorId(c.id)}
                          className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#25F4EE]/15 border-[#25F4EE] text-[var(--text-primary)]'
                              : 'bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <CreatorAvatar displayName={c.displayName} size={18} genreKey={c.genreKey} />
                          <span>@{c.username}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-xs font-mono-num font-bold text-[#FFD166]">
                      {formatT(t.catalogStaggeredDaysLabel, {
                        days: selectedBundleSchedule.items.length,
                        coins: selectedBundleSchedule.totalCoins.toLocaleString(),
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        scheduleFestiveBundleStaggered(
                          selectedBundleSchedule.bundle.id,
                          selectedBundleCreator
                        )
                      }
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer"
                    >
                      <Calendar size={13} />
                      <span>{t.catalogSchedulePackBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: 'all' as const, label: t.all },
              { id: 'female' as const, label: t.sendGiftGenderFemale },
              { id: 'male' as const, label: t.sendGiftGenderMale },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGenderFilter(g.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  genderFilter === g.id
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                    : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredPackages.map((pkg) => {
              const items = pkg.giftIds
                .map((id) => GIFT_CATALOG.find((g) => g.id === id))
                .filter((g): g is GiftItem => Boolean(g));
              return (
                <div
                  key={pkg.id}
                  className="p-4 rounded-2xl lg-crystal space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-extrabold" style={{ color: pkg.accentColor }}>
                      {pkg.badge} · {pkg.expenseBand}
                    </span>
                    <span className="font-semibold text-[#25F4EE]">
                      {translateCategory(pkg.dominantCategory, t)}
                    </span>
                  </div>

                  <div>
                    <div className="font-display text-base font-bold text-[var(--text-primary)]">
                      {pkg.name}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{pkg.reason}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                    {items.map((it) => (
                      <span key={it.id} className="inline-flex items-center gap-1">
                        <span>{it.emoji}</span>
                        <span className="font-semibold text-[var(--text-primary)]">{it.name}</span>
                        <span className="font-mono-num text-[#FFD166]">({it.coinCost})</span>
                      </span>
                    ))}
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono-num text-sm font-extrabold text-[#FFD166]">
                      🪙 {pkg.totalCoins.toLocaleString()} {t.coins}{' '}
                      <span className="text-xs text-[var(--text-secondary)] font-normal">
                        (≈ NPR {pkg.priceNprEst.toLocaleString()})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          giftAnimationEngine.enqueue({
                            id: Date.now(),
                            giftId: pkg.id,
                            category: pkg.dominantCategory,
                            rarity: GiftRarity.EPIC,
                            isPackage: true,
                            packageEmojis: items.map((i) => i.emoji),
                            senderUsername: preferences.myUsername,
                            recipientName: preferences.myDisplayName,
                            recipientUsername: preferences.myUsername,
                            giftName: `${pkg.name} (${items.length})`,
                            giftEmoji: items[0]?.emoji ?? '🎁',
                            quantity: 1,
                            totalCoins: pkg.totalCoins,
                            isPremium: true,
                            isPreview: true,
                          });
                        }}
                        className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-full bg-[var(--bg-primary)] border border-[#25F4EE]/45 text-[#25F4EE] text-xs font-extrabold cursor-pointer"
                      >
                        <Play size={11} fill="currentColor" /> 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickerPkg(pkg)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-xs font-extrabold cursor-pointer"
                      >
                        <Send size={12} /> {t.sendGiftSendPack}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 border-b border-[var(--border-color)] pb-1">
            {([
              { id: 'received' as const, label: t.catalogReceived },
              { id: 'sent' as const, label: t.catalogSent },
              { id: 'all' as const, label: t.all },
            ]).map((dir) => (
              <button
                key={dir.id}
                type="button"
                onClick={() => setHistoryFilter(dir.id)}
                className={`py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  historyFilter === dir.id
                    ? 'border-[#F23868] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)]'
                }`}
              >
                {dir.label}
              </button>
            ))}
          </div>

          {filteredHistory.length === 0 ? (
            <TikNpEmptyState
              title={formatT(t.catalogNoHistoryTitle, {
                filter:
                  historyFilter === 'received'
                    ? t.catalogReceived
                    : historyFilter === 'sent'
                      ? t.catalogSent
                      : t.all,
              })}
              subtitle={t.catalogNoHistorySub}
            />
          ) : (
            <div className="divide-y divide-[var(--border-color)]/60 rounded-2xl lg-primary overflow-hidden">
              {filteredHistory.map((gh) => {
                const isSent = gh.direction === 'sent';
                const cat = gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost);
                const gender =
                  gh.recipientGender ?? resolveCreatorGender(gh.peerUsername, state.creators);
                const senderHandle = isSent ? preferences.myUsername : gh.peerUsername;
                const receiverHandle = isSent ? gh.peerUsername : preferences.myUsername;
                const formattedDate = new Date(gh.timestamp).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });
                const cleanName = gh.giftName.replace(/\s*×\d+$/, '').toLowerCase();
                const matchedGift =
                  GIFT_CATALOG.find((g) => g.name.toLowerCase() === cleanName) ??
                  GIFT_CATALOG.find((g) => g.emoji === gh.giftEmoji);

                return (
                  <div
                    key={gh.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{gh.giftEmoji}</span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {gh.giftName}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              gender === 'female' ? 'text-[#FF7AA2]' : 'text-[#25F4EE]'
                            }`}
                          >
                            ·{' '}
                            {gender === 'female'
                              ? t.catalogFemale
                              : gender === 'male'
                                ? t.catalogMale
                                : t.catalogDuo}
                          </span>
                          <span className="text-[11px] text-[var(--text-secondary)]">
                            · {translateCategory(cat, t)}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          @{senderHandle} → @{receiverHandle} · {formattedDate} ({gh.createdAtLabel})
                        </div>
                        {gh.message && (
                          <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#25F4EE]/12 border border-[#25F4EE]/30 text-[11px] text-[#25F4EE]">
                            <span>💌 "{gh.message}"</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          gh.direction === 'received' ? 'text-[#22C55E]' : 'text-[#F23868]'
                        }`}
                      >
                        {gh.direction === 'received' ? '+' : '-'}
                        {gh.coinCost}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          giftAnimationEngine.enqueue({
                            id: Date.now() + Math.floor(Math.random() * 1000),
                            giftId: matchedGift?.id,
                            giftName: matchedGift?.name ?? gh.giftName.replace(/\s*×\d+$/, ''),
                            giftEmoji: matchedGift?.emoji ?? gh.giftEmoji,
                            quantity: 1,
                            totalCoins: gh.coinCost,
                            senderUsername: preferences.myUsername,
                            recipientName: preferences.myUsername,
                            isPremium: matchedGift
                              ? matchedGift.tier === 'live_premium'
                              : gh.coinCost >= 50,
                            rarity: matchedGift?.rarity,
                            isPreview: true,
                          });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-xs font-bold text-[#25F4EE] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play size={12} />
                        <span>{t.walletPreviewBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <CreatorPackagePickerModal
        open={Boolean(pickerGift || pickerPkg)}
        pkg={pickerPkg}
        gift={pickerGift}
        creators={state.creators}
        coinBalance={preferences.coinBalance}
        onClose={() => {
          setPickerGift(null);
          setPickerPkg(null);
        }}
        onGoRecharge={onBack}
        onSelectCreator={(creator, message) => {
          if (pickerPkg) {
            const ok = sendGiftPackage({
              pkg: pickerPkg,
              recipientName: creator.displayName,
              recipientUsername: creator.username,
              recipientGender: creator.gender,
              message,
            });
            if (ok) setPickerPkg(null);
          } else if (pickerGift) {
            const ok = sendGift({
              gift: pickerGift,
              recipientName: creator.displayName,
              recipientUsername: creator.username,
              recipientGender: creator.gender,
              message,
            });
            if (ok) setPickerGift(null);
          }
        }}
      />

      {detailGift &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const rarityColor = getRarityColor(detailGift.rarity);
            const detailSurfaceRule =
              detailGift.coinCost <= MAX_GIFT_COINS
                ? `${detailGift.tier === 'short_feed' ? t.sendGiftTabShort : t.sendGiftTabLive} · Max ${MAX_GIFT_COINS.toLocaleString()} coins/gift`
                : `Exceeds the ${MAX_GIFT_COINS.toLocaleString()} coin gift limit`;
            return (
              <div
                className="fixed inset-0 z-[var(--z-modal-base)] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
                onClick={() => setDetailGift(null)}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md rounded-3xl lg-frosted p-5 sm:p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 rounded-2xl lg-floating flex items-center justify-center text-3xl shrink-0">
                        {detailGift.emoji}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-extrabold text-[var(--text-primary)] truncate">
                          {detailGift.name}
                        </h3>
                        <div className="flex items-center gap-2 text-xs font-bold mt-0.5">
                          <span style={{ color: rarityColor }}>
                            {translateRarity(detailGift.rarity, t)}
                          </span>
                          <span className="text-[var(--text-secondary)]">·</span>
                          <span className="text-[var(--text-secondary)]">
                            {translateCategory(detailGift.category, t)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <TikNpIconButton
                      size="sm"
                      variant="ghost"
                      onClick={() => setDetailGift(null)}
                      aria-label={t.close}
                    >
                      <X size={15} />
                    </TikNpIconButton>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {detailGift.description}
                  </p>

                  <div className="px-3.5 py-2 rounded-2xl lg-primary text-[11px] font-semibold text-[#25F4EE]">
                    {detailSurfaceRule}
                  </div>

                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl lg-primary text-xs">
                    <span className="text-[var(--text-secondary)]">{t.coins}</span>
                    <span className="font-mono-num font-extrabold text-[#FFD166]">
                      🪙 {detailGift.coinCost.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        giftAnimationEngine.enqueue({
                          id: Date.now(),
                          giftId: detailGift.id,
                          category: detailGift.category,
                          rarity: detailGift.rarity,
                          archetype: detailGift.archetype ?? inferGiftArchetype(detailGift),
                          accentHex: detailGift.accentHex,
                          coinCost: detailGift.coinCost,
                          senderUsername: preferences.myUsername,
                          recipientName: preferences.myDisplayName,
                          recipientUsername: preferences.myUsername,
                          giftName: detailGift.name,
                          giftEmoji: detailGift.emoji,
                          quantity: 1,
                          totalCoins: detailGift.coinCost,
                          isPremium: detailGift.tier === 'live_premium',
                          isPreview: true,
                        });
                      }}
                      className="flex-1 min-h-[44px] py-2.5 rounded-full bg-[var(--bg-primary)] border border-[#25F4EE]/45 text-[#25F4EE] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play size={13} fill="currentColor" /> {t.preview3d}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = detailGift;
                        setDetailGift(null);
                        setPickerGift(target);
                      }}
                      className="flex-1 min-h-[44px] py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send size={13} /> {t.send}
                    </button>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}

      {showCreateGiftModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[var(--z-modal-base)] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setShowCreateGiftModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90dvh] overflow-y-auto no-scrollbar rounded-3xl lg-frosted p-5 sm:p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles size={16} className="text-[#25F4EE] shrink-0" />
                  <h3 className="font-display text-base font-extrabold text-[var(--text-primary)] truncate">
                    {t.catalogAddGiftTitle}
                  </h3>
                </div>
                <TikNpIconButton
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowCreateGiftModal(false)}
                  aria-label={t.close}
                >
                  <X size={15} />
                </TikNpIconButton>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-[72px_1fr] gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      Emoji
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={customEmoji}
                      onChange={(e) => setCustomEmoji(e.target.value || '🎁')}
                      className="w-full min-h-[42px] text-center text-2xl rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      Gift Name
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Himalayan Lotus"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#25F4EE]"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {['🪷', '👑', '💎', '🦋', '🐉', '🔥', '🏔️', '🎶', '🎆'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setCustomEmoji(em)}
                      className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center shrink-0 cursor-pointer border ${
                        customEmoji === em
                          ? 'bg-[#25F4EE]/20 border-[#25F4EE]'
                          : 'bg-[var(--bg-primary)] border-[var(--border-color)]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      Coins (1 – {MAX_GIFT_COINS.toLocaleString()})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={MAX_GIFT_COINS}
                      value={customCoins}
                      onChange={(e) => setCustomCoins(Math.max(1, Math.min(MAX_GIFT_COINS, Number(e.target.value) || 1)))}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] font-mono-num text-sm text-[#FFD166] font-bold focus:outline-none focus:border-[#FFD166]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      Surface Tier
                    </label>
                    <select
                      value={customTier}
                      onChange={(e) => setCustomTier(e.target.value as 'short_feed' | 'live_premium')}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)]"
                    >
                      <option value="short_feed">{t.sendGiftTabShort}</option>
                      <option value="live_premium">{t.sendGiftTabLive}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      Category
                    </label>
                    <select
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value as GiftCategory)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)]"
                    >
                      {GIFT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {translateCategory(c, t)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      3D Archetype
                    </label>
                    <select
                      value={customArchetype}
                      onChange={(e) => setCustomArchetype(e.target.value as Gift3DArchetype)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)]"
                    >
                      <option value="bloom_lotus">Bloom Lotus</option>
                      <option value="crystal_heart">Crystal Heart</option>
                      <option value="royal_crown">Royal Crown</option>
                      <option value="lantern_glow">Lantern Glow</option>
                      <option value="feast_platter">Feast Platter</option>
                      <option value="folk_instrument">Folk Instrument</option>
                      <option value="luxury_ride">Luxury Ride</option>
                      <option value="celestial_orb">Celestial Orb</option>
                      <option value="sacred_emblem">Sacred Emblem</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1.5">
                    3D Stage Accent Glow
                  </label>
                  <div className="flex items-center gap-2">
                    {['#25F4EE', '#F23868', '#FFD166', '#9B5DE5', '#22C55E', '#FF7A00'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setCustomAccentHex(hex)}
                        aria-label={hex}
                        className={`w-7 h-7 rounded-full cursor-pointer border-2 transition-transform ${
                          customAccentHex === hex ? 'border-white scale-110' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const created = addCustomGift({
                      name: customName.trim() || 'Himalayan Lotus',
                      emoji: customEmoji.trim() || '🪷',
                      coinCost: customCoins,
                      category: customCategory,
                      tier: customTier,
                      archetype: customArchetype,
                      accentHex: customAccentHex,
                    });
                    setShowCreateGiftModal(false);
                    setCustomName('');
                    giftAnimationEngine.enqueue({
                      id: Date.now(),
                      giftId: created.id,
                      category: created.category,
                      rarity: created.rarity,
                      archetype: created.archetype,
                      accentHex: created.accentHex,
                      coinCost: created.coinCost,
                      senderUsername: preferences.myUsername,
                      recipientName: preferences.myDisplayName,
                      recipientUsername: preferences.myUsername,
                      giftName: created.name,
                      giftEmoji: created.emoji,
                      quantity: 1,
                      totalCoins: created.coinCost,
                      isPremium: created.tier === 'live_premium',
                      isPreview: true,
                    });
                  }}
                  className="w-full min-h-[44px] py-2.5 rounded-full bg-gradient-to-r from-[#25F4EE] via-[#9B5DE5] to-[#F23868] text-white text-xs font-extrabold cursor-pointer shadow-lg"
                >
                  {t.catalogAddGiftBtn} &amp; {t.preview3d}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export const EarningsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { preferences, showMessage } = useTikNp();
  const { t } = useTikNpI18n();
  const [payoutMethod, setPayoutMethod] = useState<'esewa' | 'khalti' | 'bank'>('esewa');

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader onBack={onBack} title={t.earningsTitle} />

      <EarningsBreakdown
        earnedCoins={preferences.creatorEarnedCoins}
        withdrawableEarnedCoins={preferences.creatorWithdrawableCoins}
        bonusEarnedCoins={preferences.creatorBonusEarnedCoins}
      />

      <WithdrawalBreakdown
        earnedCoins={preferences.creatorEarnedCoins}
        withdrawableEarnedCoins={preferences.creatorWithdrawableCoins}
        bonusEarnedCoins={preferences.creatorBonusEarnedCoins}
        payoutMethod={payoutMethod}
      />

      {/* Payout Method Selector */}
      <div className="p-4 sm:p-5 rounded-3xl lg-primary space-y-3">
        <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
          {t.walletPayoutMethodTitle}
        </h2>
        <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5">
          {[
            { id: 'esewa' as const, label: 'eSewa Wallet', sub: 'Instant NPR' },
            { id: 'khalti' as const, label: 'Khalti Pay', sub: 'Verified ID' },
            { id: 'bank' as const, label: 'Nepal Bank', sub: 'ConnectIPS' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPayoutMethod(opt.id)}
              className={`min-h-[54px] p-3 rounded-2xl lg-floating text-left cursor-pointer transition-colors ${
                payoutMethod === opt.id ? '!border-[#F59E0B] bg-[#F59E0B]/10' : ''
              }`}
            >
              <div className="text-xs font-extrabold text-[var(--text-primary)]">{opt.label}</div>
              <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">{opt.sub}</div>
            </button>
          ))}
        </div>
      </div>

      <PolicyDisclosure />

      <button
        type="button"
        onClick={() => showMessage(t.earningsPayoutToast)}
        className="w-full min-h-[44px] py-3 rounded-full lg-floating text-xs font-bold text-[var(--text-primary)] hover:!border-[#F59E0B] flex items-center justify-center gap-2 cursor-pointer"
      >
        <AlertCircle size={15} className="text-[#F59E0B]" />
        <span>{t.earningsRequestBtn}</span>
      </button>
    </div>
  );
};
