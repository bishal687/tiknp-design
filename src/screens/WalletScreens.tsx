import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Check,
  Clock,
  Coins,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Info,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  AppRoute,
  CoinPackage,
  CreatorProfile,
  ExpenseGiftPackage,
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
  resolveCreatorGender,
  resolveGiftCategory,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { Coin3DBadge, CreatorAvatar, TikNpEmptyState, VerifiedBadge } from '../components/CommonComponents';
import { TikNpButton, TikNpIconButton, TikNpPageHeader, TikNpStatusBanner, TikNpTabs } from '../components/DesignSystem';
import { computeGiftCoinSplit } from '../engine/tiknpAlgorithms';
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

const CreatorPackagePickerModal: React.FC<{
  open: boolean;
  pkg: ExpenseGiftPackage | null;
  gift: GiftItem | null;
  creators: CreatorProfile[];
  coinBalance: number;
  onClose: () => void;
  onSelectCreator: (creator: CreatorProfile) => void;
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
    pkg?.targetGender ?? (gift?.recommendedFor === 'female' ? 'female' : gift?.recommendedFor === 'male' ? 'male' : 'all')
  );

  React.useEffect(() => {
    if (pkg) setGenderTab(pkg.targetGender);
    else if (gift?.recommendedFor === 'female' || gift?.recommendedFor === 'male') {
      setGenderTab(gift.recommendedFor);
    } else {
      setGenderTab('all');
    }
  }, [pkg, gift, open]);

  if (!open || (!pkg && !gift)) return null;

  const cost = pkg ? pkg.totalCoins : gift!.coinCost;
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
        className="w-full sm:max-w-md max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-[var(--border-color)]">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              {formatT(t.walletSendItemTitle, {
                name: pkg ? pkg.name : `${gift!.emoji} ${gift!.name}`,
              })}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {cost.toLocaleString()} {t.coins} • {t.catalogChooseCreator}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 min-h-0 p-4 space-y-3 overflow-y-auto">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            {[
              { id: 'all' as const, label: t.catalogAllCreators },
              { id: 'female' as const, label: t.catalogFemale },
              { id: 'male' as const, label: t.catalogMale },
            ].map((tabOpt) => (
              <button
                key={tabOpt.id}
                type="button"
                onClick={() => setGenderTab(tabOpt.id)}
                className={`py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  genderTab === tabOpt.id
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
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
                disabled={!canAfford}
                onClick={() => onSelectCreator(c)}
                className="w-full p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#F23868] disabled:opacity-50 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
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
                      @{c.username} •{' '}
                      {c.gender === 'female'
                        ? t.catalogFemale
                        : c.gender === 'male'
                          ? t.catalogMale
                          : t.sendGiftGenderDuo}{' '}
                      • {c.genreKey}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-extrabold">
                  <Send size={11} /> {t.send} • {cost}🪙
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Sticky Footer so Balance & Recharge CTA are never hidden on scroll */}
        <div className="shrink-0 border-t border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--text-secondary)]">{t.sendGiftBalance}</div>
            <div className="font-mono-num text-sm font-extrabold text-[#FFD166]">
              🪙 {coinBalance.toLocaleString()} {t.coins}
            </div>
          </div>
          {!canAfford ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoRecharge();
              }}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFD166] text-[#090612] text-xs font-extrabold shadow-lg cursor-pointer shrink-0 btn-3d"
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

  const replayGift3D = (giftName: string, giftEmoji: string, coinCost: number) => {
    const cleanName = giftName.replace(/\s*×\d+$/, '').toLowerCase();
    const matched =
      GIFT_CATALOG.find((g) => g.name.toLowerCase() === cleanName) ??
      GIFT_CATALOG.find((g) => g.emoji === giftEmoji);
    const qtyMatch = giftName.match(/×(\d+)$/);
    const quantity = qtyMatch ? Number(qtyMatch[1]) || 1 : 1;

    giftAnimationEngine.enqueue({
      id: Date.now() + Math.floor(Math.random() * 1000),
      giftId: matched?.id,
      giftName: matched?.name ?? giftName.replace(/\s*×\d+$/, ''),
      giftEmoji: matched?.emoji ?? giftEmoji,
      quantity,
      totalCoins: coinCost,
      senderUsername: preferences.myUsername,
      recipientName: preferences.myUsername,
      isPremium: matched ? matched.tier === 'live_premium' : coinCost >= 50,
      rarity: matched?.rarity,
      isPreview: true,
    });
  };

  const shortFeedGifts = useMemo(
    () => GIFT_CATALOG.filter((g) => g.tier === 'short_feed'),
    []
  );
  const livePremiumGifts = useMemo(
    () => GIFT_CATALOG.filter((g) => g.tier === 'live_premium'),
    []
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

    let femaleCoins = 0;
    let femaleCount = 0;
    let maleCoins = 0;
    let maleCount = 0;
    let duoCoins = 0;

    const categoryMap: Record<
      GiftCategory,
      { coins: number; count: number; femaleCoins: number; maleCoins: number }
    > = {
      'Nepali Snacks': { coins: 0, count: 0, femaleCoins: 0, maleCoins: 0 },
      'Floral & Love': { coins: 0, count: 0, femaleCoins: 0, maleCoins: 0 },
      'Culture & Music': { coins: 0, count: 0, femaleCoins: 0, maleCoins: 0 },
      'Luxury & Rides': { coins: 0, count: 0, femaleCoins: 0, maleCoins: 0 },
      'Himalayan VIP': { coins: 0, count: 0, femaleCoins: 0, maleCoins: 0 },
    };

    const femaleCatCoins: Record<string, number> = {};
    const maleCatCoins: Record<string, number> = {};

    for (const gh of sentGifts) {
      const cleanName = gh.giftName.replace(/\s*×\d+$/, '').toLowerCase();
      const catalogItem = GIFT_CATALOG.find(
        (c) => c.name.toLowerCase() === cleanName
      );
      const isShortFeed = catalogItem
        ? catalogItem.tier === 'short_feed'
        : gh.coinCost <= 30;
      if (isShortFeed) {
        shortFeedCoins += gh.coinCost;
        shortFeedCount += 1;
      } else {
        livePremiumCoins += gh.coinCost;
        livePremiumCount += 1;
      }

      const category =
        gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost);
      const gender =
        gh.recipientGender ?? resolveCreatorGender(gh.peerUsername, state.creators);

      categoryMap[category].coins += gh.coinCost;
      categoryMap[category].count += 1;

      if (gender === 'female') {
        femaleCoins += gh.coinCost;
        femaleCount += 1;
        categoryMap[category].femaleCoins += gh.coinCost;
        femaleCatCoins[category] = (femaleCatCoins[category] ?? 0) + gh.coinCost;
      } else if (gender === 'male') {
        maleCoins += gh.coinCost;
        maleCount += 1;
        categoryMap[category].maleCoins += gh.coinCost;
        maleCatCoins[category] = (maleCatCoins[category] ?? 0) + gh.coinCost;
      } else {
        duoCoins += gh.coinCost;
      }
    }

    const totalGenderCoins = Math.max(1, femaleCoins + maleCoins);
    const femalePct = Math.round((femaleCoins / totalGenderCoins) * 100);
    const malePct = femaleCoins + maleCoins === 0 ? 0 : 100 - femalePct;
    const femaleTopCat =
      Object.entries(femaleCatCoins).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Floral & Love';
    const maleTopCat =
      Object.entries(maleCatCoins).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Nepali Snacks';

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

    const chiyaCount = Math.floor(preferences.coinBalance / 1);
    const momoCount = Math.floor(preferences.coinBalance / 5);
    const roseCount = Math.floor(preferences.coinBalance / 10);
    const crownCount = Math.floor(preferences.coinBalance / 50);
    const supercarCount = Math.floor(preferences.coinBalance / 500);

    const femaleCreatorCount = state.creators.filter((c) => c.gender === 'female').length;
    const maleCreatorCount = state.creators.filter((c) => c.gender === 'male').length;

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
      femaleCoins,
      femaleCount,
      femalePct,
      femaleAvg: femaleCount > 0 ? Math.round(femaleCoins / femaleCount) : 0,
      femaleTopCat,
      femaleCreatorCount,
      maleCoins,
      maleCount,
      malePct,
      maleAvg: maleCount > 0 ? Math.round(maleCoins / maleCount) : 0,
      maleTopCat,
      maleCreatorCount,
      duoCoins,
      categoriesSorted,
      totalCatCoins,
      last7Days,
      maxBar,
      chiyaCount,
      momoCount,
      roseCount,
      crownCount,
      supercarCount,
    };
  }, [
    expensePeriod,
    preferences.coinBalance,
    state.creators,
    state.giftHistory,
    state.walletTransactions,
    t,
  ]);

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
        subtitle={t.walletSubtitle}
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

      {/* Wallet Section Tabs: Overview | Gift History */}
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

          {/* Gift History Header & Summary Cards */}
          <div className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F23868]/15 text-[#F23868] flex items-center justify-center">
                  <Gift size={18} />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {t.walletGiftHistoryTitle}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {t.walletGiftHistorySub}
                  </p>
                </div>
              </div>

              <div className="flex gap-1 p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
                {[
                  { id: 'all' as const, label: t.all },
                  { id: 'sent' as const, label: t.catalogSent },
                  { id: 'received' as const, label: t.catalogReceived },
                ].map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => setGiftDirFilter(dir.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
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

            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                  <ArrowUpRight size={13} className="text-[#F23868]" />
                  <span>{t.walletTotalSentLabel}</span>
                </div>
                <div className="font-display font-mono-num text-lg font-extrabold text-[#F23868]">
                  {preferences.hideBalance
                    ? '••••'
                    : `${giftHistoryTotals.sentCoins.toLocaleString()} 🪙`}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                  {formatT(t.walletGiftsCount, { count: giftHistoryTotals.sentCount })}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                  <ArrowDownLeft size={13} className="text-[#22C55E]" />
                  <span>{t.walletTotalReceivedLabel}</span>
                </div>
                <div className="font-display font-mono-num text-lg font-extrabold text-[#22C55E]">
                  {preferences.hideBalance
                    ? '••••'
                    : `+${giftHistoryTotals.receivedCoins.toLocaleString()} 🪙`}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                  {formatT(t.walletGiftsCount, { count: giftHistoryTotals.receivedCount })}
                </div>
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
            <div className="space-y-2.5">
              {filteredGiftHistory.map((gh) => {
                const isSent = gh.direction === 'sent';
                const cat = gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost);
                const senderHandle = isSent ? preferences.myUsername : gh.peerUsername;
                const receiverHandle = isSent ? gh.peerUsername : preferences.myUsername;
                const formattedDate = new Date(gh.timestamp).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });
                const matchedCreator = state.creators.find(
                  (c) => c.username.toLowerCase() === gh.peerUsername.toLowerCase()
                );

                return (
                  <div
                    key={gh.id}
                    className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 card-3d"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${
                          isSent
                            ? 'bg-[#F23868]/10 border-[#F23868]/30'
                            : 'bg-[#22C55E]/10 border-[#22C55E]/30'
                        }`}
                      >
                        {gh.giftEmoji}
                      </div>

                      <div className="min-w-0 space-y-1">
                        {/* Gift Item Name & Unboxed Direction / Category Metadata */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-extrabold text-[var(--text-primary)]">
                            {gh.giftName}
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${
                              isSent ? 'text-[#F23868]' : 'text-[#22C55E]'
                            }`}
                          >
                            {isSent ? <ArrowUpRight size={11} /> : <ArrowDownLeft size={11} />}
                            {isSent ? t.walletDirectionSent : t.walletDirectionReceived}
                          </span>
                          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                            · {translateCategory(cat, t)}
                          </span>
                        </div>

                        {/* Sender -> Receiver */}
                        <div className="flex items-center gap-1.5 flex-wrap text-xs text-[var(--text-primary)]">
                          <span className="text-[var(--text-secondary)]">{t.walletFromToLabel}:</span>
                          <span className="font-semibold">
                            @{senderHandle}
                            {isSent ? ` (${t.walletYouTag})` : ''}
                          </span>
                          <span className="text-[var(--text-secondary)]">→</span>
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
                            <span className="font-semibold">
                              @{receiverHandle}
                              {!isSent ? ` (${t.walletYouTag})` : ''}
                            </span>
                          )}
                        </div>

                        {/* Date */}
                        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                          <Calendar size={11} />
                          <span>
                            {t.walletDateLabel}: {formattedDate} • {gh.createdAtLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-0">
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
                            {isSent
                              ? `@${gh.peerUsername} +${gh.receiverCreditedCoins.toLocaleString()} 🪙`
                              : `${t.earningsCreatorLabel} +${gh.receiverCreditedCoins.toLocaleString()} 🪙`}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => replayGift3D(gh.giftName, gh.giftEmoji, gh.coinCost)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-xs font-bold text-[#25F4EE] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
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

      {/* Centered Balance Hero matching Reference Wallet */}
      <div className="relative rounded-3xl overflow-hidden border border-[#F23868]/30 bg-gradient-to-b from-[#1E1338] via-[#140F24] to-[#0E091A] p-6 text-white shadow-2xl space-y-5 card-3d scene-3d">
        <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-[#F23868]/20 blur-3xl" />

        <div className="relative z-[var(--z-stage)] flex flex-col items-center text-center space-y-2">
          <div className="flex items-center gap-3">
            <Coin3DBadge size={44} spin />
            <div className="text-left">
              <div className="font-display font-mono-num text-4xl font-extrabold tracking-tight">
                {preferences.hideBalance ? '••••••' : preferences.coinBalance.toLocaleString()}
              </div>
              <div className="text-xs text-[#A89EC4] font-mono-num">
                ≈ NPR{' '}
                {preferences.hideBalance
                  ? '••••'
                  : (preferences.coinBalance * 0.9).toLocaleString()}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'CoinRecharge' })}
            className="w-full max-w-sm mt-2 py-3 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm shadow-[0_6px_22px_rgba(242,56,104,0.45)] hover:opacity-95 cursor-pointer btn-3d"
          >
            {t.walletRechargeBtn}
          </button>
        </div>

        {/* 3 Quick Action Cards */}
        <div className="relative z-[var(--z-stage)] grid grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              document.getElementById('wallet-ledger')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#25F4EE]/50 flex flex-col items-center gap-1.5 cursor-pointer card-3d"
          >
            <CreditCard size={18} className="text-[#25F4EE]" />
            <span className="text-xs font-semibold text-white">{t.walletLedgerTitle}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GiftCatalog' })}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#F23868]/50 flex flex-col items-center gap-1.5 cursor-pointer card-3d"
          >
            <Gift size={18} className="text-[#F23868]" />
            <span className="text-xs font-semibold text-white">{t.gifts}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Earnings' })}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#22C55E]/50 flex flex-col items-center gap-1.5 cursor-pointer card-3d"
          >
            <TrendingUp size={18} className="text-[#22C55E]" />
            <span className="text-xs font-semibold text-white">{t.quickEarnings}</span>
          </button>
        </div>
      </div>

      {/* Daily Responsible Gifting Quota Card */}
      <DailyGiftQuotaBanner
        onOpenNotifications={() => onNavigate({ name: 'Notifications' })}
      />

      {/* Gift Catalog Tiered Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            {t.walletGiftCatalogBtn} • {t.walletPackagesTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GiftCatalog' })}
            className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
          >
            {t.walletSeeAll} &gt;
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-2.5 card-3d">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#25F4EE] uppercase tracking-wider">
                {t.sendGiftTabShort}
              </span>
              <span className="text-[11px] font-mono-num text-[var(--text-secondary)]">
                1 – 30 {t.coins}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {shortFeedGifts.slice(0, 3).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onNavigate({ name: 'GiftCatalog' })}
                  className="p-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-center hover:border-[var(--accent)] cursor-pointer card-3d"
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
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-2.5 card-3d">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#F23868] uppercase tracking-wider">
                {t.sendGiftTabLive}
              </span>
              <span className="text-[11px] font-mono-num text-[var(--text-secondary)]">
                50 – 5,000 {t.coins}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {livePremiumGifts.slice(0, 3).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onNavigate({ name: 'GiftCatalog' })}
                  className="p-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-center hover:border-[#F23868] cursor-pointer card-3d"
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
          </div>
        </div>
      </section>

      {/* Daily & Monthly Expense & Gift Package Analyzer */}
      <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#F23868]/15 text-[#F23868] flex items-center justify-center">
              <BarChart3 size={17} />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {t.walletExpenseTitle}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {t.walletExpenseSub}
              </p>
            </div>
          </div>

          <div className="flex p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setExpensePeriod('daily')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                expensePeriod === 'daily'
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Calendar size={12} /> {t.walletDaily24h}
            </button>
            <button
              type="button"
              onClick={() => setExpensePeriod('monthly')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                expensePeriod === 'monthly'
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {t.walletMonthly30d}
            </button>
          </div>
        </div>

        {/* 3 Period Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {expensePeriod === 'daily' ? t.walletTodayGiftSpend : t.walletMonthlyGiftSpend}
            </div>
            <div className="font-display font-mono-num text-xl font-extrabold text-[#F23868]">
              {preferences.hideBalance
                ? '••••'
                : `${expenseAnalytics.spentCoins.toLocaleString()} ${t.coins}`}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
              ≈ NPR {preferences.hideBalance ? '••••' : expenseAnalytics.spentNprEst.toLocaleString()} •{' '}
              {formatT(t.walletGiftsCount, { count: expenseAnalytics.sentGiftCount })}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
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

          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {expensePeriod === 'daily' ? t.walletTodayGiftsReceived : t.walletMonthlyGiftsReceived}
            </div>
            <div className="font-display font-mono-num text-xl font-extrabold text-[#25F4EE]">
              +{preferences.hideBalance ? '••••' : expenseAnalytics.receivedCoins.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t.walletCreatorInflow}
            </div>
          </div>
        </div>

        {/* Package Tier Expense Split + 7-Day Trend */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-3">
            <div className="text-xs font-bold text-[var(--text-primary)]">
              {t.walletSpendByTier}
            </div>

            {[
              {
                label: t.walletTierShortLabel,
                coins: expenseAnalytics.shortFeedCoins,
                sub: formatT(t.walletShortSub, { count: expenseAnalytics.shortFeedCount }),
                color: '#25F4EE',
              },
              {
                label: t.walletTierLiveLabel,
                coins: expenseAnalytics.livePremiumCoins,
                sub: formatT(t.walletLiveSub, { count: expenseAnalytics.livePremiumCount }),
                color: '#F23868',
              },
              {
                label: t.walletTierOtherLabel,
                coins: expenseAnalytics.otherDebitCoins,
                sub: t.walletOtherSub,
                color: '#FFD166',
              },
            ].map((row) => {
              const pct = Math.round((row.coins / totalBreakdownCoins) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      {row.label}
                    </span>
                    <span className="font-mono-num font-bold shrink-0" style={{ color: row.color }}>
                      {row.coins.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(row.coins > 0 ? 6 : 0, pct)}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">{row.sub}</div>
                </div>
              );
            })}
          </div>

          {/* 7-Day Daily Expense Bars + What You Can Gift */}
          <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {t.wallet7DayTrend}
              </span>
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
                          : 'bg-[var(--bg-secondary)]'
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

            <div className="pt-2 border-t border-[var(--border-color)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#FFD166]">
                <Sparkles size={12} /> {t.walletBalancePower}
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  ☕ {expenseAnalytics.chiyaCount.toLocaleString()}× {t.walletGiftChiya}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  🥟 {expenseAnalytics.momoCount.toLocaleString()}× {t.walletGiftMomo}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  🌹 {expenseAnalytics.roseCount.toLocaleString()}× {t.walletGiftRose}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  👑 {expenseAnalytics.crownCount.toLocaleString()}× {t.walletGiftCrown}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  🏎️ {expenseAnalytics.supercarCount.toLocaleString()}× {t.walletGiftSupercar}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Male vs Female Expense Split (Analyzed from Creator Details) */}
        <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={15} className="text-[#25F4EE]" />
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {t.walletGenderAnalysisTitle}
              </span>
            </div>
            <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
              {formatT(t.walletGenderSplitCount, {
                female: expenseAnalytics.femaleCreatorCount,
                male: expenseAnalytics.maleCreatorCount,
              })}
            </span>
          </div>

          {/* Visual Male vs Female Share Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-[#FF7AA2]">
                ♀ {t.walletFemaleCreators} ({expenseAnalytics.femalePct}%)
              </span>
              <span className="text-[#25F4EE]">
                ♂ {t.walletMaleCreators} ({expenseAnalytics.malePct}%)
              </span>
            </div>
            <div className="h-3 rounded-full bg-[var(--bg-secondary)] overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-r from-[#F23868] to-[#FF7AA2] transition-all"
                style={{ width: `${Math.max(expenseAnalytics.femaleCoins > 0 ? 8 : 0, expenseAnalytics.femalePct)}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-[#38BDF8] to-[#25F4EE] transition-all"
                style={{ width: `${Math.max(expenseAnalytics.maleCoins > 0 ? 8 : 0, expenseAnalytics.malePct)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[#F23868]/30 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#FF7AA2]">♀ {t.walletFemaleSpend}</span>
                <span className="font-mono-num text-white">
                  {expenseAnalytics.femaleCoins.toLocaleString()} {t.coins}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {formatT(t.walletGenderStatLine, {
                  count: expenseAnalytics.femaleCount,
                  avg: expenseAnalytics.femaleAvg,
                  npr: Math.round(expenseAnalytics.femaleCoins * 0.9).toLocaleString(),
                })}
              </div>
              <div className="text-[11px] text-[#FFD166] font-semibold">
                {t.walletTopCategory}: {translateCategory(expenseAnalytics.femaleTopCat, t)}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[#25F4EE]/30 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#25F4EE]">♂ {t.walletMaleSpend}</span>
                <span className="font-mono-num text-white">
                  {expenseAnalytics.maleCoins.toLocaleString()} {t.coins}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {formatT(t.walletGenderStatLine, {
                  count: expenseAnalytics.maleCount,
                  avg: expenseAnalytics.maleAvg,
                  npr: Math.round(expenseAnalytics.maleCoins * 0.9).toLocaleString(),
                })}
              </div>
              <div className="text-[11px] text-[#FFD166] font-semibold">
                {t.walletTopCategory}: {translateCategory(expenseAnalytics.maleTopCat, t)}
              </div>
            </div>
          </div>
        </div>

        {/* Categories Gifted Analysis */}
        <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {t.walletCatsGiftedTitle} ({expensePeriod === 'daily' ? '24h' : '30d'})
            </span>
            <span className="text-[10px] text-[var(--text-secondary)]">
              {t.walletCatsGenderSplitSub}
            </span>
          </div>
          <div className="space-y-2.5">
            {expenseAnalytics.categoriesSorted.map((row) => {
              const pct = Math.round((row.coins / expenseAnalytics.totalCatCoins) * 100);
              return (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {translateCategory(row.category, t)}
                      </span>
                      <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                        ({formatT(t.walletGiftsCount, { count: row.count })})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-num text-[11px]">
                      <span className="text-[#FF7AA2]">♀ {row.femaleCoins}</span>
                      <span className="text-[#25F4EE]">♂ {row.maleCoins}</span>
                      <span className="font-extrabold text-[#FFD166]">
                        {row.coins} ({pct}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F23868] via-[#9B5DE5] to-[#25F4EE]"
                      style={{ width: `${Math.max(row.coins > 0 ? 5 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Expense-Based Packages for Female & Male Creators */}
      <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {t.walletPackagesTitle}
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {t.walletPackagesBundleSub}
            </p>
          </div>
          <div className="flex p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            {[
              { id: 'female' as const, label: t.sendGiftGenderFemale },
              { id: 'male' as const, label: t.sendGiftGenderMale },
            ].map((genderOpt) => (
              <button
                key={genderOpt.id}
                type="button"
                onClick={() => setPackageGenderTab(genderOpt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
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
                className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex flex-col justify-between gap-3 card-3d"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                      style={{
                        backgroundColor: `${pkg.accentColor}22`,
                        color: pkg.accentColor,
                      }}
                    >
                      {pkg.expenseBand}
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                      {translateCategory(pkg.dominantCategory, t)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 py-1">
                    {packItems.map((it) => (
                      <span
                        key={it.id}
                        title={`${it.name} (${it.coinCost} ${t.coins})`}
                        className="w-9 h-9 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-xl"
                      >
                        {it.emoji}
                      </span>
                    ))}
                  </div>

                  <div>
                    <div className="font-display font-bold text-sm text-[var(--text-primary)]">
                      {pkg.name}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      {pkg.reason}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between gap-2">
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
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-xs font-extrabold hover:opacity-95 cursor-pointer btn-3d"
                  >
                    <Send size={12} /> {t.sendGiftSendPack}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Creator Coin Accounts Leaderboard (Double-Entry Receiver Balances) */}
      <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-3 card-3d">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {t.walletCreatorAccountsTitle}
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {t.walletAccountsSub}
            </p>
          </div>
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
                  className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-between gap-3 text-left cursor-pointer card-3d"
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

      {/* Policy Notice */}
      <div className="p-4 rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/35 flex items-start gap-3 text-xs text-[var(--text-primary)]">
        <Info size={18} className="text-[#F59E0B] shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">{t.walletPolicyTitle}</span> {t.walletPolicyBody}
        </div>
      </div>

      {/* Transaction Ledger */}
      <section id="wallet-ledger" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            {t.walletLedgerTitle}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
              {[
                { id: 'all' as const, label: t.walletAll },
                { id: 'credit' as const, label: t.walletCoinsIn },
                { id: 'debit' as const, label: t.walletCoinsOut },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTxFilter(f.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    txFilter === f.id
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] overflow-x-auto no-scrollbar">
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
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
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
          <TikNpEmptyState
            title={t.walletNoTxTitle}
            subtitle={t.walletNoTxSub}
          />
        ) : (
          <div className="space-y-2.5">
            {filteredTx.map((tx) => {
              const isCredit = tx.txType === 'credit';
              return (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between gap-3 card-3d"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-[#22C55E]/15 text-[#22C55E]'
                          : 'bg-[#F23868]/15 text-[#F23868]'
                      }`}
                    >
                      {isCredit ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {tx.title}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {tx.subtitle}
                      </div>
                      {tx.receiverUsername && tx.receiverCreditedCoins !== undefined && (
                        <div className="text-[11px] font-mono-num text-[#25F4EE] mt-0.5 truncate">
                          {formatT(t.walletLedgerRowDetail, {
                            debit: Math.abs(tx.coinDelta).toLocaleString(),
                            receiver: tx.receiverUsername,
                            credit: tx.receiverCreditedCoins.toLocaleString(),
                            fee: (tx.platformFeeCoins ?? 0).toLocaleString(),
                          })}
                        </div>
                      )}
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {tx.createdAtLabel} •{' '}
                        <span
                          className={
                            tx.status === 'Completed' ? 'text-[#22C55E]' : 'text-[#F59E0B]'
                          }
                        >
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    className={`font-mono-num text-sm font-extrabold shrink-0 ${
                      tx.coinDelta > 0
                        ? 'text-[#22C55E]'
                        : tx.coinDelta < 0
                          ? 'text-[#F23868]'
                          : 'text-[#F59E0B]'
                    }`}
                  >
                    {formatT(t.walletCoinsDelta, {
                      delta: tx.coinDelta > 0 ? `+${tx.coinDelta}` : tx.coinDelta,
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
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
        onSelectCreator={(creator) => {
          if (!pickerPkg) return;
          const ok = sendGiftPackage({
            pkg: pickerPkg,
            recipientName: creator.displayName,
            recipientUsername: creator.username,
            recipientGender: creator.gender,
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

  const handleCheckout = async () => {
    const ok = await purchaseCoins(selectedPkg, provider);
    if (ok) {
      setConfirmOpen(false);
    }
  };

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader
        onBack={onBack}
        title={t.rechargeTitle}
        subtitle={`${t.walletBalancePrefix} ${preferences.coinBalance.toLocaleString()} ${t.coins}`}
      />

      {/* Top Gradient Promo Banner matching Reference Recharge Coins */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#9333EA] p-5 text-white flex items-center justify-between gap-4 shadow-xl card-3d scene-3d">
        <div className="space-y-1">
          <div className="font-display text-lg font-extrabold">{t.rechargePromoTitle}</div>
          <p className="text-xs text-white/85">
            {t.rechargePromoSub}
          </p>
        </div>
        <Coin3DBadge size={50} spin />
      </div>

      {/* 6-Card Package Grid matching Reference */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {t.rechargePackagesLabel}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {COIN_PACKAGES.map((pkg) => {
            const active = selectedPkg.id === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setSelectedPkg(pkg)}
                className={`relative p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer card-3d ${
                  active
                    ? 'border-[#FFD166] bg-gradient-to-b from-[#2A1942] to-[#1A102B] shadow-[0_0_24px_rgba(255,209,102,0.22)]'
                    : 'border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[#9B5DE5]'
                }`}
              >
                {pkg.badge && (
                  <span
                    className={`absolute -top-2.5 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider shadow ${
                      pkg.isPopular
                        ? 'bg-gradient-to-r from-[#FF7B54] to-[#F23868] text-white'
                        : 'bg-[#25F4EE]/20 text-[#25F4EE] border border-[#25F4EE]/40'
                    }`}
                  >
                    {pkg.badge}
                  </span>
                )}

                <div className="w-8 h-8 rounded-full bg-[#FFD166]/20 text-[#FFD166] flex items-center justify-center mt-1">
                  <Coins size={17} />
                </div>
                <div className="font-display font-mono-num text-xl font-extrabold text-[var(--text-primary)]">
                  {pkg.coins.toLocaleString()}
                </div>
                {pkg.name && (
                  <div className="text-[11px] font-semibold text-[#A89EC4] truncate w-full">
                    {pkg.name}
                  </div>
                )}
                {pkg.bonusCoins > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E] font-mono-num text-[10px] font-bold">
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

      {/* Khalti & eSewa Payment Gateway Pills matching Reference */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setProvider(PaymentProvider.KHALTI)}
          className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2.5 transition-all cursor-pointer card-3d ${
            provider === PaymentProvider.KHALTI
              ? 'border-[#6C5CE7] bg-[#6C5CE7]/20 shadow-lg'
              : 'border-[var(--border-color)] bg-[var(--bg-secondary)]'
          }`}
        >
          <CreditCard size={18} className="text-[#6C5CE7]" />
          <span className="font-display font-extrabold text-sm text-[var(--text-primary)]">
            Khalti
          </span>
        </button>

        <button
          type="button"
          onClick={() => setProvider(PaymentProvider.ESEWA)}
          className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2.5 transition-all cursor-pointer card-3d ${
            provider === PaymentProvider.ESEWA
              ? 'border-[#1ABC9C] bg-[#1ABC9C]/20 shadow-lg'
              : 'border-[var(--border-color)] bg-[var(--bg-secondary)]'
          }`}
        >
          <Wallet size={18} className="text-[#1ABC9C]" />
          <span className="font-display font-extrabold text-sm text-[var(--text-primary)]">
            eSewa
          </span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="w-full min-h-[44px] py-3.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm shadow-[0_6px_22px_rgba(242,56,104,0.45)] hover:opacity-95 cursor-pointer btn-3d"
      >
        {formatT(t.rechargeContinue, { price: selectedPkg.priceNpr.toLocaleString(), provider })}
      </button>

      {confirmOpen &&
        (() => {
          const checkoutModal = (
            <div
              className="fixed inset-0 z-[var(--z-modal-base)] flex items-center justify-center bg-black/65 p-4"
              onClick={() => !isProcessingPayment && setConfirmOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl glass-3d gift-pop-3d p-6 space-y-4 shadow-2xl"
              >
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {formatT(t.rechargeConfirmTitle, { provider })}
                </h3>
                <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">{t.rechargePackageRow}</span>
                    <span className="font-bold font-mono-num">
                      {selectedPkg.coins.toLocaleString()} + {selectedPkg.bonusCoins} {t.coins}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">{t.rechargeGatewayRow}</span>
                    <span className="font-bold">{provider}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">{t.rechargeFeeRow}</span>
                    <span>{t.rechargeFeeVal}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[var(--border-color)] text-sm font-bold">
                    <span>{t.rechargeTotalRow}</span>
                    <span className="font-mono-num text-[#FFD166]">
                      NPR {selectedPkg.priceNpr.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    disabled={isProcessingPayment}
                    onClick={() => setConfirmOpen(false)}
                    className="flex-1 py-2.5 rounded-full border border-[var(--border-color)] text-xs font-bold cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={isProcessingPayment}
                    onClick={handleCheckout}
                    className="flex-1 py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
                  >
                    {isProcessingPayment ? t.rechargeProcessing : t.rechargeCompleteBtn}
                  </button>
                </div>
              </div>
            </div>
          );
          return typeof document !== 'undefined'
            ? createPortal(checkoutModal, document.body)
            : checkoutModal;
        })()}
    </div>
  );
};

export const GiftCatalogScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    state,
    preferences,
    sendGift,
    sendGiftPackage,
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
    () =>
      eligibleCreators.find((c) => c.id === bundleCreatorId) ?? eligibleCreators[0],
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

  const filteredGifts = useMemo(() => {
    return GIFT_CATALOG.filter((g) => {
      if (festivalSpecialsOnly && !festivalSpecialGiftIds.has(g.id)) return false;
      if (tierFilter !== 'all' && g.tier !== tierFilter) return false;
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      if (genderFilter !== 'all' && g.recommendedFor !== genderFilter && g.recommendedFor !== 'all') {
        return false;
      }
      if (rarityFilter !== 'All' && g.rarity !== rarityFilter) return false;
      return true;
    });
  }, [festivalSpecialsOnly, festivalSpecialGiftIds, tierFilter, categoryFilter, genderFilter, rarityFilter]);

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
        actions={
          <TikNpTabs
            activeId={tab}
            onChange={setTab}
            tabs={[
              { id: 'catalog', label: t.catalogTabGifts },
              { id: 'festivals', label: t.catalogTabFestivals, icon: <Calendar size={13} /> },
              { id: 'packages', label: t.catalogTabPackages },
              { id: 'history', label: t.catalogTabHistory },
            ]}
          />
        }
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

          {/* Seasonal Collection — Dynamically Date-Filtered & Connected to GiftAnimationEngine Festive Triggers */}
          <section
            aria-label={t.catalogSeasonalTitle}
            className="p-4 sm:p-5 rounded-3xl border space-y-3.5 glass-3d card-3d"
            style={{
              borderColor: `${seasonalCollection.activeSeasonAccentHex}44`,
              background: `linear-gradient(135deg, ${seasonalCollection.activeSeasonAccentHex}18 0%, rgba(18, 12, 32, 0.72) 55%, rgba(37, 244, 238, 0.08) 100%)`,
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <Sparkles
                    size={16}
                    style={{ color: seasonalCollection.activeSeasonAccentHex }}
                    className="shrink-0"
                  />
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                    {t.catalogFestivalSpecialsTitle}
                  </h2>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border"
                    style={{
                      backgroundColor: `${seasonalCollection.activeSeasonAccentHex}20`,
                      borderColor: `${seasonalCollection.activeSeasonAccentHex}55`,
                      color: seasonalCollection.activeSeasonAccentHex,
                    }}
                  >
                    {isNe
                      ? seasonalCollection.activeSeasonNameNe
                      : seasonalCollection.activeSeasonNameEn}
                  </span>
                  {seasonalCollection.isFestivalPreviewOverride && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#25F4EE]/15 text-[#25F4EE] border border-[#25F4EE]/35">
                      {t.catalogSeasonalPreviewBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.catalogSeasonalSub} · {formatBikramSambatDate(locale)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-primary)]/85 border border-[var(--border-color)] text-[10px] font-mono-num text-[var(--text-secondary)]">
                  <Clock size={11} className="text-[#25F4EE]" />
                  <span>
                    {t.catalogSeasonalCronLabel}: {seasonalCollection.cronScheduleSummary}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => armFestivalAutoGift(seasonalCollection.activeFestival)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                    isActiveFestivalArmed
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/45 text-[#4ADE80]'
                      : 'bg-[var(--bg-primary)]/85 border-[#FFD166]/45 text-[#FFD166] hover:bg-[#FFD166]/15'
                  }`}
                >
                  {isActiveFestivalArmed ? <Check size={11} /> : <Calendar size={11} />}
                  <span>
                    {isActiveFestivalArmed
                      ? t.catalogFestivalArmedBtn
                      : t.catalogAutoArmFestivalBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => simulateFestivalDateDispatch(seasonalCollection.activeFestival)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-[11px] font-bold cursor-pointer"
                >
                  <Zap size={11} />
                  <span>{t.catalogTestDateDispatchBtn}</span>
                </button>
              </div>
            </div>

            {/* Upcoming Event Preview Selector (Live Today + Upcoming BS Festivals) */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setPreviewFestivalId(null)}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  previewFestivalId === null
                    ? 'bg-[#25F4EE] text-[#090612] border-transparent'
                    : 'bg-[var(--bg-primary)]/85 border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Calendar size={11} />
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white border-transparent'
                        : 'bg-[var(--bg-primary)]/85 border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{up.primaryGift.emoji}</span>
                    <span>{label}</span>
                    <span className="font-mono-num text-[10px] opacity-80">
                      {up.event.daysUntil === 0
                        ? t.festiveTodayBadge
                        : `${up.event.daysUntil}d`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Dynamically Filtered Seasonal Gifts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {seasonalCollection.gifts.map((entry) => {
                const g = entry.gift;
                const color = getRarityColor(g.rarity);
                return (
                  <div
                    key={g.id}
                    className="p-3.5 rounded-2xl bg-[var(--bg-primary)]/90 border border-[var(--border-color)] hover:border-[#FFD166]/65 transition-colors flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border"
                        style={{
                          backgroundColor: `${seasonalCollection.activeSeasonAccentHex}18`,
                          borderColor: `${seasonalCollection.activeSeasonAccentHex}45`,
                        }}
                      >
                        {g.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                            {g.name}
                          </span>
                          {entry.isSignaturePick && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-[#FFD166]/20 text-[#FFD166] shrink-0">
                              {t.catalogSeasonalSignatureBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold mt-0.5 truncate" style={{ color }}>
                          {isNe ? entry.matchReasonNe : entry.matchReasonEn}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate mt-0.5">
                          ✨ {entry.festiveAnimationLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/60">
                      <span className="font-mono-num text-xs font-extrabold text-[#FFD166]">
                        🪙 {g.coinCost.toLocaleString()}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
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
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-secondary)] border border-[#FFD166]/45 text-[#FFD166] text-[11px] font-bold hover:bg-[#FFD166]/15 cursor-pointer"
                          title={entry.festiveAnimationLabel}
                        >
                          <Sparkles size={10} /> {t.catalogSeasonalFestive3dBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const availability = giftScheduler.getGiftFestivalAvailability(g);
                            armFestivalAutoGift(
                              seasonalCollection.activeFestival,
                              undefined,
                              g,
                              availability.recommendedTimeLocal
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-secondary)] border border-[#25F4EE]/45 text-[#25F4EE] text-[11px] font-bold hover:bg-[#25F4EE]/15 cursor-pointer"
                          title={t.catalogAutoArmFestivalBtn}
                        >
                          <Calendar size={10} /> {t.catalogAutoArmGiftBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickerGift(g)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Send size={10} /> {t.send}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[var(--border-color)]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-secondary)]">
                {t.catalogFestivalSpecialsSub}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setTab('festivals')}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-[11px] font-bold text-[#25F4EE] cursor-pointer"
                >
                  <Calendar size={12} />
                  <span>{t.catalogTabFestivals}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('packages')}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-[var(--bg-primary)] border border-[#FFD166]/45 hover:bg-[#FFD166]/10 text-[11px] font-bold text-[#FFD166] cursor-pointer"
                >
                  <Sparkles size={12} />
                  <span>{t.catalogFestiveBundlesTitle}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Short Feed Small vs LIVE Premium Tier Selector */}
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            {[
              { id: 'all' as const, label: t.sendGiftTabAll },
              { id: 'short_feed' as const, label: t.sendGiftTabShort },
              { id: 'live_premium' as const, label: t.sendGiftTabLive },
            ].map((tierOpt) => (
              <button
                key={tierOpt.id}
                type="button"
                onClick={() => setTierFilter(tierOpt.id)}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  tierFilter === tierOpt.id
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tierOpt.label}
              </button>
            ))}
          </div>

          {/* Gifted Category Filter Chips + Festival Specials Filter */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFestivalSpecialsOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                festivalSpecialsOnly
                  ? 'bg-gradient-to-r from-[#F23868] to-[#FFD166] text-[#090612] border-transparent'
                  : 'bg-[var(--bg-secondary)] border-[#FFD166]/45 text-[#FFD166] hover:bg-[#FFD166]/10'
              }`}
            >
              <Sparkles size={12} />
              <span>{t.catalogFestivalSpecialsFilter}</span>
              <span className="font-mono-num tabular-nums opacity-85">
                ({festivalSpecialGiftIds.size})
              </span>
            </button>
            {(['All', ...GIFT_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#25F4EE] text-[#090612]'
                    : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                }`}
              >
                {translateCategory(cat, t)}
              </button>
            ))}
          </div>

          {/* Gender Recommendation + Rarity Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'all' as const, label: t.catalogAllCreators },
                { id: 'female' as const, label: t.sendGiftGenderMatchF },
                { id: 'male' as const, label: t.sendGiftGenderMatchM },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenderFilter(g.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    genderFilter === g.id
                      ? 'bg-[#F23868] text-white'
                      : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['All', ...Object.values(GiftRarity)] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRarityFilter(r)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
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
              return (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-start gap-3.5"
                >
                  <div className="w-14 h-14 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-center text-3xl shrink-0">
                    {g.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                        {g.name}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                        style={{ backgroundColor: `${color}22`, color }}
                      >
                        {translateCategory(g.category, t)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{g.description}</p>
                    {availability.isFestivalTied && festMatch && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-mono-num text-[#25F4EE] truncate">
                        <Calendar size={11} className="shrink-0" />
                        <span className="truncate">
                          {availability.isActiveToday
                            ? formatT(t.catalogFestivalActiveToday, { bsDate: bsDateLabel })
                            : formatT(t.catalogFestivalUnlockOn, {
                                festival: festLabel,
                                bsDate: bsDateLabel,
                              })}
                        </span>
                      </div>
                    )}
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-extrabold text-[#FFD166]">
                        🪙 {g.coinCost.toLocaleString()} {t.coins}
                        {g.recommendedFor && g.recommendedFor !== 'all'
                          ? ` • ${g.recommendedFor === 'female' ? t.catalogFemale : t.catalogMale}`
                          : ''}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setDetailGift(g)}
                          aria-label={g.name}
                          className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#B388FF] text-[var(--text-secondary)] hover:text-[#B388FF] flex items-center justify-center cursor-pointer"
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
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-primary)] border border-[#FFD166]/45 text-[#FFD166] text-[11px] font-bold hover:bg-[#FFD166]/15 cursor-pointer"
                            title={t.catalogAutoArmFestivalBtn}
                          >
                            <Calendar size={10} /> {t.catalogAutoArmGiftBtn}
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
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-primary)] border border-[#25F4EE]/45 text-[#25F4EE] text-[11px] font-bold hover:bg-[#25F4EE]/15 cursor-pointer"
                          title={t.preview3d}
                        >
                          <Play size={10} fill="currentColor" /> 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickerGift(g)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-bold cursor-pointer"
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
          {/* Staggered Festive Gifting Bundles (Festival Packs) */}
          <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#FFD166]">
                  <Sparkles size={14} />
                  <span>{t.catalogFestiveBundlesTitle}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.catalogFestiveBundlesSub}
                </p>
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

            {/* Bundle Selector Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {FESTIVE_GIFT_BUNDLES.map((b) => {
                const active = b.id === selectedBundleId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBundleId(b.id)}
                    className={`inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-2xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'text-white border-transparent'
                        : 'bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    style={
                      active
                        ? {
                            background: `linear-gradient(135deg, ${b.accentHex}, #9B5DE5)`,
                          }
                        : undefined
                    }
                  >
                    <span>{isNe ? b.nameNe : b.nameEn}</span>
                    <span className="font-mono-num tabular-nums text-[11px] opacity-85">
                      {b.steps.length}d
                    </span>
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

                {/* Staggered Multi-Day Timeline Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {selectedBundleSchedule.items.map((step) => (
                    <div
                      key={`${selectedBundleSchedule.bundle.id}-${step.stepIndex}`}
                      className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className="font-extrabold truncate"
                          style={{ color: selectedBundleSchedule.bundle.accentHex }}
                        >
                          {isNe ? step.dayLabelNe : step.dayLabelEn}
                        </span>
                        <span className="font-mono-num tabular-nums text-[var(--text-secondary)] shrink-0">
                          {step.sendTimeLocal}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl shrink-0">{step.gift.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {step.gift.name} ×{step.quantity}
                          </div>
                          <div className="text-[10px] font-mono-num tabular-nums text-[var(--text-secondary)] truncate">
                            {isNe ? step.scheduledBsDateNe : step.scheduledBsDateEn} ·{' '}
                            {step.scheduledAdDateIso}
                          </div>
                        </div>
                        <span className="font-mono-num tabular-nums text-xs font-extrabold text-[#FFD166] shrink-0">
                          {step.coinCost} 🪙
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recipient Selector + Schedule Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[var(--border-color)]">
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
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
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

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-xs font-mono-num tabular-nums font-bold text-[#FFD166]">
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
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer"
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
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
                  className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold"
                      style={{ backgroundColor: `${pkg.accentColor}22`, color: pkg.accentColor }}
                    >
                      {pkg.badge} • {pkg.expenseBand}
                    </span>
                    <span className="text-[11px] font-semibold text-[#25F4EE]">
                      {translateCategory(pkg.dominantCategory, t)}
                    </span>
                  </div>

                  <div>
                    <div className="font-display text-base font-bold text-[var(--text-primary)]">
                      {pkg.name}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{pkg.reason}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {items.map((it) => (
                      <span
                        key={it.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs"
                      >
                        <span>{it.emoji}</span>
                        <span className="font-semibold text-[var(--text-primary)]">{it.name}</span>
                        <span className="font-mono-num text-[#FFD166] font-bold">
                          {it.coinCost}
                        </span>
                      </span>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[var(--border-color)] flex items-center justify-between">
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
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[var(--bg-primary)] border border-[#25F4EE]/45 text-[#25F4EE] text-xs font-extrabold hover:bg-[#25F4EE]/15 cursor-pointer"
                      >
                        <Play size={11} fill="currentColor" /> 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => setPickerPkg(pkg)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-xs font-extrabold cursor-pointer"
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
          {/* Received | Sent Tabs matching Reference Gift History */}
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
            <div className="space-y-2.5">
              {filteredHistory.map((gh) => {
                const isSent = gh.direction === 'sent';
                const cat = gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost);
                const gender =
                  gh.recipientGender ?? resolveCreatorGender(gh.peerUsername, state.creators);
                const senderHandle = isSent ? preferences.myUsername : gh.peerUsername;
                const receiverHandle = isSent ? gh.peerUsername : preferences.myUsername;
                const formattedDate = new Date(gh.timestamp).toLocaleDateString(undefined, {
                  year: 'numeric',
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
                    className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
                            {gender === 'female'
                              ? t.catalogFemale
                              : gender === 'male'
                                ? t.catalogMale
                                : t.catalogDuo}
                          </span>
                          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                            · {translateCategory(cat, t)}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          @{senderHandle} → @{receiverHandle} · {formattedDate} ({gh.createdAtLabel})
                        </div>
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
                            isPremium: matchedGift ? matchedGift.tier === 'live_premium' : gh.coinCost >= 50,
                            rarity: matchedGift?.rarity,
                            isPreview: true,
                          });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-xs font-bold text-[#25F4EE] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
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
        onSelectCreator={(creator) => {
          if (pickerPkg) {
            const ok = sendGiftPackage({
              pkg: pickerPkg,
              recipientName: creator.displayName,
              recipientUsername: creator.username,
              recipientGender: creator.gender,
            });
            if (ok) setPickerPkg(null);
          } else if (pickerGift) {
            const ok = sendGift({
              gift: pickerGift,
              recipientName: creator.displayName,
              recipientUsername: creator.username,
              recipientGender: creator.gender,
            });
            if (ok) setPickerGift(null);
          }
        }}
      />

      {/* Gift Rarity & Coin-Split Detail Modal */}
      {detailGift &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const rarityColor = getRarityColor(detailGift.rarity);
            const split = computeGiftCoinSplit(detailGift.coinCost);
            return (
              <div
                className="fixed inset-0 z-[var(--z-modal-base)] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
                onClick={() => setDetailGift(null)}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md rounded-3xl tiknp-surface-5 p-6 space-y-4 shadow-2xl gift-pop-3d"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-center text-3xl">
                        {detailGift.emoji}
                      </div>
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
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

                  <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-secondary)]">{t.coins}</span>
                      <span className="font-mono-num font-extrabold text-[#FFD166]">
                        🪙 {split.senderDebitCoins.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-secondary)]">{t.earningsCreatorLabel}</span>
                      <span className="font-mono-num font-bold text-[#22C55E]">
                        +{split.receiverCreditCoins.toLocaleString()} ({split.creatorSharePct}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-secondary)]">{t.rechargeFeeRow}</span>
                      <span className="font-mono-num font-bold text-[#25F4EE]">
                        +{split.platformFeeCoins.toLocaleString()} 🪙
                      </span>
                    </div>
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
    </div>
  );
};

export const EarningsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { preferences, showMessage } = useTikNp();
  const { t } = useTikNpI18n();
  const [payoutMethod, setPayoutMethod] = useState<'esewa' | 'khalti' | 'bank'>('esewa');
  const threshold = 2000;
  const pct = Math.min(100, Math.round((preferences.creatorEarnedCoins / threshold) * 100));
  const sampleSplit100 = computeGiftCoinSplit(100);
  const sampleMicro1 = computeGiftCoinSplit(1);

  return (
    <div className="tiknp-page-container space-y-5">
      <TikNpPageHeader
        onBack={onBack}
        title={t.earningsTitle}
      />

      <TikNpStatusBanner tone="warning" message={t.walletWithdrawPreviewNote} />

      <div className="p-6 rounded-3xl glass-3d card-3d space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t.earningsNetCoins}
            </div>
            <div className="font-display font-mono-num text-3xl font-extrabold text-[#25F4EE] mt-1">
              {preferences.creatorEarnedCoins.toLocaleString()} {t.coins}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {t.earningsEstNpr}: NPR {(preferences.creatorEarnedCoins * 0.9).toLocaleString()}
            </div>
          </div>
          <Coin3DBadge size={46} spin />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)]">
              {t.earningsThresholdTitle}
            </span>
            <span className="font-mono-num font-bold text-[#22C55E]">
              {preferences.creatorEarnedCoins.toLocaleString()} / {threshold.toLocaleString()} {t.coins} ({pct}%)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#25F4EE] to-[#22C55E]"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Double-Entry Creator Share Rule Explainer */}
      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="flex items-center justify-between gap-2">
          <div className="font-display text-sm font-bold text-[var(--text-primary)]">
            {t.earningsRuleTitle}
          </div>
          <span className="font-mono-num text-[11px] font-bold text-[#22C55E]">
            {formatT(t.earningsShareRuleRatio, {
              creator: sampleSplit100.creatorSharePct,
              pool: 100 - sampleSplit100.creatorSharePct,
            })}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="font-bold text-[var(--text-primary)]">
              {t.earningsStandardTitle}
            </div>
            <div className="font-mono-num text-[11px] text-[#25F4EE]">
              -{sampleSplit100.senderDebitCoins} 🪙 → +{sampleSplit100.receiverCreditCoins} 🪙 · {formatT(t.sendGiftPoolSplit, { amount: sampleSplit100.platformFeeCoins })}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="font-bold text-[var(--text-primary)]">
              {t.earningsRuleMicro}
            </div>
            <div className="font-mono-num text-[11px] text-[#FFD166]">
              -{sampleMicro1.senderDebitCoins} 🪙 → +{sampleMicro1.receiverCreditCoins} 🪙 ({sampleMicro1.creatorSharePct}%)
            </div>
          </div>
        </div>
      </div>

      {/* Payout Method Selector (Policy Locked Preview) */}
      <div className="p-5 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3 card-3d">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {t.walletPayoutMethodTitle}
          </h2>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: 'esewa' as const, label: 'eSewa Wallet', sub: 'Instant NPR' },
            { id: 'khalti' as const, label: 'Khalti Pay', sub: 'Verified ID' },
            { id: 'bank' as const, label: 'Nepal Bank', sub: 'ConnectIPS' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPayoutMethod(opt.id)}
              className={`p-3 rounded-2xl border text-left cursor-pointer ${
                payoutMethod === opt.id
                  ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)]'
              }`}
            >
              <div className="text-xs font-extrabold text-[var(--text-primary)]">{opt.label}</div>
              <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">{opt.sub}</div>
            </button>
          ))}
        </div>

        <div className="pt-2 border-t border-[var(--border-color)] space-y-2 text-xs">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>Selected Method: <strong className="text-[var(--text-primary)] uppercase">{payoutMethod}</strong></span>
            <span>Policy Locked</span>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 flex items-start gap-3 text-xs text-[var(--text-primary)]">
        <ShieldAlert size={20} className="text-[#F59E0B] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-sm">
            {t.earningsPausedTitle}
          </div>
          <p className="text-[var(--text-secondary)]">
            {t.earningsCashoutNotice}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => showMessage(t.earningsPayoutToast)}
        className="w-full py-3 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#F59E0B] flex items-center justify-center gap-2 cursor-pointer btn-3d"
      >
        <AlertCircle size={15} className="text-[#F59E0B]" />{' '}
        {t.earningsRequestBtn}
      </button>
    </div>
  );
};
