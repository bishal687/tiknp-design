import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Coins,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Info,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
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
import { computeGiftCoinSplit } from '../engine/tiknpAlgorithms';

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-color)]">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              {pkg ? `Send ${pkg.name}` : `Send ${gift!.emoji} ${gift!.name}`}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {cost.toLocaleString()} coins • Choose a creator to gift
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close creator picker"
            className="w-8 h-8 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            {[
              { id: 'all' as const, label: 'All Creators' },
              { id: 'female' as const, label: '♀ Female' },
              { id: 'male' as const, label: '♂ Male' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGenderTab(t.id)}
                className={`py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  genderTab === t.id
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {!canAfford && (
            <div className="p-3 rounded-2xl bg-[#FFD166]/15 border border-[#FFD166]/40 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#FFD166] font-bold">
                Need {(cost - coinBalance).toLocaleString()} more coins
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoRecharge();
                }}
                className="px-3 py-1 rounded-full bg-[#FFD166] text-[#090612] font-extrabold cursor-pointer"
              >
                Recharge
              </button>
            </div>
          )}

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
                      @{c.username} • {c.gender === 'female' ? '♀ Female' : c.gender === 'male' ? '♂ Male' : '👥 Duo'} • {c.genreKey}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-extrabold">
                  <Send size={11} /> {cost}🪙
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const WalletScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { state, preferences, toggleHideBalance, sendGiftPackage } = useTikNp();
  const [txFilter, setTxFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [expensePeriod, setExpensePeriod] = useState<'daily' | 'monthly'>('monthly');
  const [packageGenderTab, setPackageGenderTab] = useState<'female' | 'male'>('female');
  const [pickerPkg, setPickerPkg] = useState<ExpenseGiftPackage | null>(null);

  const filteredTx = useMemo(() => {
    if (txFilter === 'all') return state.walletTransactions;
    return state.walletTransactions.filter((t) => t.txType === txFilter);
  }, [state.walletTransactions, txFilter]);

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
      (t) => t.txType === 'debit' && t.timestamp >= cutoff
    );
    const recharges = state.walletTransactions.filter(
      (t) => t.txType === 'credit' && t.coinDelta > 0 && t.timestamp >= cutoff
    );
    const sentGifts = state.giftHistory.filter(
      (g) => g.direction === 'sent' && g.timestamp >= cutoff
    );
    const receivedGifts = state.giftHistory.filter(
      (g) => g.direction === 'received' && g.timestamp >= cutoff
    );

    const spentCoins = debits.reduce((sum, t) => sum + Math.abs(t.coinDelta), 0);
    const rechargedNpr = recharges.reduce((sum, t) => sum + (t.amountNpr ?? 0), 0);
    const rechargedCoins = recharges.reduce((sum, t) => sum + t.coinDelta, 0);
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

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const daysAgo = 6 - i;
      const start = now - (daysAgo + 1) * dayMs;
      const end = now - daysAgo * dayMs;
      const daySpend = state.walletTransactions
        .filter((t) => t.txType === 'debit' && t.timestamp >= start && t.timestamp < end)
        .reduce((sum, t) => sum + Math.abs(t.coinDelta), 0);
      const labelDate = new Date(end - 1);
      const label =
        daysAgo === 0
          ? 'Today'
          : labelDate.toLocaleDateString('en-US', { weekday: 'short' });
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
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 md:pb-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
              Wallet
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              NPR coin recharges via Khalti & eSewa • Nepal Gift Packages
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleHideBalance}
          aria-label="Toggle balance visibility"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
        >
          {preferences.hideBalance ? <Eye size={14} /> : <EyeOff size={14} />}
          <span>{preferences.hideBalance ? 'Show Balance' : 'Hide'}</span>
        </button>
      </div>

      {/* Centered Balance Hero matching Reference Wallet */}
      <div className="relative rounded-3xl overflow-hidden border border-[#F23868]/30 bg-gradient-to-b from-[#1E1338] via-[#140F24] to-[#0E091A] p-6 text-white shadow-2xl space-y-5 card-3d scene-3d">
        <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-[#F23868]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center text-center space-y-2">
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
            Recharge
          </button>
        </div>

        {/* 3 Quick Action Cards */}
        <div className="relative z-10 grid grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              document.getElementById('wallet-ledger')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#25F4EE]/50 flex flex-col items-center gap-1.5 cursor-pointer card-3d"
          >
            <CreditCard size={18} className="text-[#25F4EE]" />
            <span className="text-xs font-semibold text-white">Transactions</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GiftCatalog' })}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#F23868]/50 flex flex-col items-center gap-1.5 cursor-pointer card-3d"
          >
            <Gift size={18} className="text-[#F23868]" />
            <span className="text-xs font-semibold text-white">Gifts</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Earnings' })}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#22C55E]/50 flex flex-col items-center gap-1.5 cursor-pointer card-3d"
          >
            <TrendingUp size={18} className="text-[#22C55E]" />
            <span className="text-xs font-semibold text-white">Earnings</span>
          </button>
        </div>
      </div>

      {/* Gift Catalog Tiered Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Gift Catalog • Nepal Packages
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GiftCatalog' })}
            className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
          >
            See all &gt;
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-2.5 card-3d">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#25F4EE] uppercase tracking-wider">
                Short Feed (Small)
              </span>
              <span className="text-[11px] font-mono-num text-[var(--text-secondary)]">
                1 – 30 coins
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
                LIVE Premium (Animated)
              </span>
              <span className="text-[11px] font-mono-num text-[var(--text-secondary)]">
                50 – 5,000 coins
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
                Daily & Monthly Expense Analysis
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Gift spending, NPR recharges & package breakdown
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
              <Calendar size={12} /> Daily (24h)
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
              Monthly (30d)
            </button>
          </div>
        </div>

        {/* 3 Period Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {expensePeriod === 'daily' ? 'Today Gift Spend' : 'Monthly Gift Spend'}
            </div>
            <div className="font-display font-mono-num text-xl font-extrabold text-[#F23868]">
              {preferences.hideBalance
                ? '••••'
                : `${expenseAnalytics.spentCoins.toLocaleString()} coins`}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
              ≈ NPR {preferences.hideBalance ? '••••' : expenseAnalytics.spentNprEst.toLocaleString()} •{' '}
              {expenseAnalytics.sentGiftCount} gift{expenseAnalytics.sentGiftCount === 1 ? '' : 's'}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {expensePeriod === 'daily' ? 'Today Recharged' : 'Monthly Recharged'}
            </div>
            <div className="font-display font-mono-num text-xl font-extrabold text-[#FFD166]">
              NPR {preferences.hideBalance ? '••••' : expenseAnalytics.rechargedNpr.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
              +{expenseAnalytics.rechargedCoins.toLocaleString()} coins • Fee ~NPR{' '}
              {expenseAnalytics.serviceFeeNpr}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {expensePeriod === 'daily' ? 'Today Gifts Received' : 'Monthly Gifts Received'}
            </div>
            <div className="font-display font-mono-num text-xl font-extrabold text-[#25F4EE]">
              +{preferences.hideBalance ? '••••' : expenseAnalytics.receivedCoins.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Creator gift inflow in period
            </div>
          </div>
        </div>

        {/* Package Tier Expense Split + 7-Day Trend */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-3">
            <div className="text-xs font-bold text-[var(--text-primary)]">
              Spending by Gift Package Tier
            </div>

            {[
              {
                label: 'Short Feed Small (1–30 coins)',
                coins: expenseAnalytics.shortFeedCoins,
                sub: `${expenseAnalytics.shortFeedCount} micro gifts (Chiya, Momo, Rose)`,
                color: '#25F4EE',
              },
              {
                label: 'LIVE Premium Animated (50–5,000)',
                coins: expenseAnalytics.livePremiumCoins,
                sub: `${expenseAnalytics.livePremiumCount} stage gifts (Crown, Supercar, Palace)`,
                color: '#F23868',
              },
              {
                label: 'Other / PK Boosts & Fees',
                coins: expenseAnalytics.otherDebitCoins,
                sub: 'Room boosts & service notice allocations',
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
                7-Day Daily Expense Trend
              </span>
              <span className="text-[10px] font-mono-num text-[var(--text-secondary)]">
                Coins / day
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
                <Sparkles size={12} /> Current Balance Gift Power
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  ☕ {expenseAnalytics.chiyaCount.toLocaleString()}× Chiya
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  🥟 {expenseAnalytics.momoCount.toLocaleString()}× Momo
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  🌹 {expenseAnalytics.roseCount.toLocaleString()}× Rose
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  👑 {expenseAnalytics.crownCount.toLocaleString()}× Crown
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]">
                  🏎️ {expenseAnalytics.supercarCount.toLocaleString()}× Supercar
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
                Male vs. Female Expense Analysis (By Creator Detail)
              </span>
            </div>
            <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
              ♀ {expenseAnalytics.femaleCreatorCount} Female • ♂ {expenseAnalytics.maleCreatorCount} Male Creators
            </span>
          </div>

          {/* Visual Male vs Female Share Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-[#FF7AA2]">
                ♀ Female Creators ({expenseAnalytics.femalePct}%)
              </span>
              <span className="text-[#25F4EE]">
                ♂ Male Creators ({expenseAnalytics.malePct}%)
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
                <span className="text-[#FF7AA2]">♀ Female Creator Spend</span>
                <span className="font-mono-num text-white">
                  {expenseAnalytics.femaleCoins.toLocaleString()} coins
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {expenseAnalytics.femaleCount} gift{expenseAnalytics.femaleCount === 1 ? '' : 's'} • Avg{' '}
                {expenseAnalytics.femaleAvg} coins • ≈ NPR{' '}
                {Math.round(expenseAnalytics.femaleCoins * 0.9).toLocaleString()}
              </div>
              <div className="text-[11px] text-[#FFD166] font-semibold">
                Top Category: {expenseAnalytics.femaleTopCat}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[#25F4EE]/30 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#25F4EE]">♂ Male Creator Spend</span>
                <span className="font-mono-num text-white">
                  {expenseAnalytics.maleCoins.toLocaleString()} coins
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {expenseAnalytics.maleCount} gift{expenseAnalytics.maleCount === 1 ? '' : 's'} • Avg{' '}
                {expenseAnalytics.maleAvg} coins • ≈ NPR{' '}
                {Math.round(expenseAnalytics.maleCoins * 0.9).toLocaleString()}
              </div>
              <div className="text-[11px] text-[#FFD166] font-semibold">
                Top Category: {expenseAnalytics.maleTopCat}
              </div>
            </div>
          </div>
        </div>

        {/* Categories Gifted Analysis */}
        <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Categories Gifted Analysis ({expensePeriod === 'daily' ? '24h' : '30d'})
            </span>
            <span className="text-[10px] text-[var(--text-secondary)]">
              Coins • Female vs Male split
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
                        {row.category}
                      </span>
                      <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                        ({row.count} gift{row.count === 1 ? '' : 's'})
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
              Expense Packages • Male & Female Creators
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Tailored bundles from creator details & your daily/monthly gifting expenses
            </p>
          </div>
          <div className="flex p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
            {[
              { id: 'female' as const, label: '♀ Female Creators' },
              { id: 'male' as const, label: '♂ Male Creators' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPackageGenderTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  packageGenderTab === t.id
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t.label}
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
                      {pkg.dominantCategory}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 py-1">
                    {packItems.map((it) => (
                      <span
                        key={it.id}
                        title={`${it.name} (${it.coinCost} coins)`}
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
                    <Send size={12} /> Gift Now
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
              Creator Coin Accounts (Double-Entry Balances)
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Live receiver balances credited automatically on every gift (70% Creator / 30% Platform Pool; 1🪙 tips 100%)
            </p>
          </div>
          <span className="font-mono-num text-xs font-bold text-[#22C55E]">
            {Object.keys(state.creatorCoinAccounts).length} active ledgers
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
                        {acc.giftsReceivedCount} gifts • Gross {acc.grossGiftedCoins.toLocaleString()} 🪙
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
          <span className="font-bold">Nepal Payment & Creator Policy:</span> Khalti & eSewa coin packages include a 10% platform service fee notice. Creator payout cash-outs remain paused pending compliance verification.
        </div>
      </div>

      {/* Transaction Ledger */}
      <section id="wallet-ledger" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Transaction Ledger
          </h2>
          <div className="flex gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            {[
              { id: 'all' as const, label: 'All' },
              { id: 'credit' as const, label: 'Coins in' },
              { id: 'debit' as const, label: 'Coins out' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTxFilter(f.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  txFilter === f.id
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <TikNpEmptyState
            title="No Transactions Found"
            subtitle="Recharge coins or send gifts to creators to see entries here."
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
                          Sender -{Math.abs(tx.coinDelta).toLocaleString()} 🪙 → @{tx.receiverUsername} +{tx.receiverCreditedCoins.toLocaleString()} 🪙 · Pool {(tx.platformFeeCoins ?? 0).toLocaleString()}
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
                    {tx.coinDelta > 0 ? `+${tx.coinDelta}` : tx.coinDelta} coins
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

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
    <div className="max-w-3xl mx-auto px-4 py-5 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Recharge Coins
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Balance:{' '}
              <span className="font-mono-num font-bold text-[#FFD166]">
                {preferences.coinBalance.toLocaleString()} coins
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Top Gradient Promo Banner matching Reference Recharge Coins */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#9333EA] p-5 text-white flex items-center justify-between gap-4 shadow-xl card-3d scene-3d">
        <div className="space-y-1">
          <div className="font-display text-lg font-extrabold">Get more coins</div>
          <p className="text-xs text-white/85">
            Unlock Nepal Short Feed gifts & LIVE animated celebrations!
          </p>
        </div>
        <Coin3DBadge size={50} spin />
      </div>

      {/* 6-Card Package Grid matching Reference */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Nepal NPR Coin Packages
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
                    +{pkg.bonusCoins} bonus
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
        className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm shadow-[0_6px_22px_rgba(242,56,104,0.45)] hover:opacity-95 cursor-pointer btn-3d"
      >
        Continue • NPR {selectedPkg.priceNpr.toLocaleString()} via {provider}
      </button>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => !isProcessingPayment && setConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl glass-3d gift-pop-3d p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Confirm {provider} Checkout
            </h3>
            <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Package</span>
                <span className="font-bold font-mono-num">
                  {selectedPkg.coins.toLocaleString()} + {selectedPkg.bonusCoins} bonus coins
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Gateway</span>
                <span className="font-bold">{provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Platform Fee Notice</span>
                <span>10% included</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--border-color)] text-sm font-bold">
                <span>Total Payable</span>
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
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessingPayment}
                onClick={handleCheckout}
                className="flex-1 py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold cursor-pointer"
              >
                {isProcessingPayment ? 'Processing...' : 'Complete Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const GiftCatalogScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { state, preferences, sendGift, sendGiftPackage } = useTikNp();
  const [tab, setTab] = useState<'catalog' | 'packages' | 'history'>('catalog');
  const [tierFilter, setTierFilter] = useState<'all' | 'short_feed' | 'live_premium'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | GiftCategory>('All');
  const [genderFilter, setGenderFilter] = useState<'all' | 'female' | 'male'>('all');
  const [rarityFilter, setRarityFilter] = useState<'All' | GiftRarity>('All');
  const [historyFilter, setHistoryFilter] = useState<'received' | 'sent' | 'all'>('received');
  const [pickerGift, setPickerGift] = useState<GiftItem | null>(null);
  const [pickerPkg, setPickerPkg] = useState<ExpenseGiftPackage | null>(null);

  const filteredGifts = useMemo(() => {
    return GIFT_CATALOG.filter((g) => {
      if (tierFilter !== 'all' && g.tier !== tierFilter) return false;
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      if (genderFilter !== 'all' && g.recommendedFor !== genderFilter && g.recommendedFor !== 'all') {
        return false;
      }
      if (rarityFilter !== 'All' && g.rarity !== rarityFilter) return false;
      return true;
    });
  }, [tierFilter, categoryFilter, genderFilter, rarityFilter]);

  const filteredPackages = useMemo(() => {
    if (genderFilter === 'all') return EXPENSE_GIFT_PACKAGES;
    return EXPENSE_GIFT_PACKAGES.filter((p) => p.targetGender === genderFilter);
  }, [genderFilter]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return state.giftHistory;
    return state.giftHistory.filter((gh) => gh.direction === historyFilter);
  }, [state.giftHistory, historyFilter]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {tab === 'catalog'
                ? 'Nepal Gift Catalog'
                : tab === 'packages'
                  ? 'Male & Female Packages'
                  : 'Gift History'}
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Balance:{' '}
              <span className="font-mono-num font-bold text-[#FFD166]">
                {preferences.coinBalance.toLocaleString()} coins
              </span>
            </p>
          </div>
        </div>
        <div className="flex p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
          {[
            { id: 'catalog' as const, label: 'Gifts' },
            { id: 'packages' as const, label: 'Packages' },
            { id: 'history' as const, label: 'History' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tab === t.id ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'catalog' ? (
        <>
          {/* Short Feed Small vs LIVE Premium Tier Selector */}
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            {[
              { id: 'all' as const, label: 'All Tiers' },
              { id: 'short_feed' as const, label: 'Short Feed (Small)' },
              { id: 'live_premium' as const, label: 'LIVE Premium' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTierFilter(t.id)}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  tierFilter === t.id
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Gifted Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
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
                {cat}
              </button>
            ))}
          </div>

          {/* Gender Recommendation + Rarity Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'all' as const, label: 'All Creators' },
                { id: 'female' as const, label: '♀ Female Match' },
                { id: 'male' as const, label: '♂ Male Match' },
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
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredGifts.map((g) => {
              const color = getRarityColor(g.rarity);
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
                        {g.category}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{g.description}</p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-extrabold text-[#FFD166]">
                        🪙 {g.coinCost.toLocaleString()} coins
                        {g.recommendedFor && g.recommendedFor !== 'all'
                          ? ` • ${g.recommendedFor === 'female' ? '♀ Female' : '♂ Male'}`
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPickerGift(g)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Send size={11} /> Send
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : tab === 'packages' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {[
              { id: 'all' as const, label: 'All Expense Packs' },
              { id: 'female' as const, label: '♀ Female Creator Packs' },
              { id: 'male' as const, label: '♂ Male Creator Packs' },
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
                      {pkg.dominantCategory}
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
                      🪙 {pkg.totalCoins.toLocaleString()} coins{' '}
                      <span className="text-xs text-[var(--text-secondary)] font-normal">
                        (≈ NPR {pkg.priceNprEst.toLocaleString()})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPickerPkg(pkg)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Send size={12} /> Send Pack
                    </button>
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
            {(['received', 'sent', 'all'] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setHistoryFilter(dir)}
                className={`py-2 text-xs font-bold capitalize border-b-2 transition-colors cursor-pointer ${
                  historyFilter === dir
                    ? 'border-[#F23868] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)]'
                }`}
              >
                {dir}
              </button>
            ))}
          </div>

          {filteredHistory.length === 0 ? (
            <TikNpEmptyState
              title={`No ${historyFilter} gifts yet`}
              subtitle="Send Nepal Short Feed or LIVE Premium gifts to see entries here."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredHistory.map((gh) => {
                const cat = gh.giftCategory ?? resolveGiftCategory(gh.giftName, gh.coinCost);
                const gender =
                  gh.recipientGender ?? resolveCreatorGender(gh.peerUsername, state.creators);
                return (
                  <div
                    key={gh.id}
                    className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{gh.giftEmoji}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            @{gh.peerUsername}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              gender === 'female'
                                ? 'bg-[#F23868]/15 text-[#FF7AA2]'
                                : 'bg-[#25F4EE]/15 text-[#25F4EE]'
                            }`}
                          >
                            {gender === 'female' ? '♀ Female' : gender === 'male' ? '♂ Male' : '👥 Duo'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[9px] font-semibold text-[var(--text-secondary)]">
                            {cat}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {gh.direction === 'sent'
                            ? `Sent ${gh.giftName}`
                            : `Sent you ${gh.giftName}`}{' '}
                          • {gh.createdAtLabel}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-mono-num text-xs font-bold shrink-0 ${
                        gh.direction === 'received' ? 'text-[#22C55E]' : 'text-[#F23868]'
                      }`}
                    >
                      {gh.direction === 'received' ? '+' : '-'}
                      {gh.coinCost}
                    </span>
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
    </div>
  );
};

export const EarningsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { preferences, showMessage } = useTikNp();
  const threshold = 2000;
  const pct = Math.min(100, Math.round((preferences.creatorEarnedCoins / threshold) * 100));
  const sampleSplit100 = computeGiftCoinSplit(100);
  const sampleMicro1 = computeGiftCoinSplit(1);

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 pb-24 space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Creator Earnings
        </h1>
      </div>

      <div className="p-6 rounded-3xl glass-3d card-3d space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Lifetime Gift Earnings
            </div>
            <div className="font-display font-mono-num text-3xl font-extrabold text-[#25F4EE] mt-1">
              {preferences.creatorEarnedCoins.toLocaleString()} coins
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              Est. NPR {(preferences.creatorEarnedCoins * 0.9).toLocaleString()} after creator split
            </div>
          </div>
          <Coin3DBadge size={46} spin />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Payout Eligibility Threshold</span>
            <span className="font-mono-num font-bold text-[#22C55E]">
              {preferences.creatorEarnedCoins.toLocaleString()} / {threshold.toLocaleString()} coins ({pct}%)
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
            Double-Entry Creator Share Rule
          </div>
          <span className="font-mono-num text-[11px] font-bold text-[#22C55E]">
            {sampleSplit100.creatorSharePct}% Creator · {100 - sampleSplit100.creatorSharePct}% Platform Pool
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="font-bold text-[var(--text-primary)]">Standard Gifts (5 – 5,000 🪙)</div>
            <div className="font-mono-num text-[11px] text-[#25F4EE]">
              Sender -{sampleSplit100.senderDebitCoins} 🪙 → Creator +{sampleSplit100.receiverCreditCoins} 🪙 · Pool {sampleSplit100.platformFeeCoins}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="font-bold text-[var(--text-primary)]">1🪙 Micro-Tip Boost</div>
            <div className="font-mono-num text-[11px] text-[#FFD166]">
              Sender -{sampleMicro1.senderDebitCoins} 🪙 → Creator +{sampleMicro1.receiverCreditCoins} 🪙 ({sampleMicro1.creatorSharePct}% tip)
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/40 flex items-start gap-3 text-xs text-[var(--text-primary)]">
        <ShieldAlert size={20} className="text-[#F59E0B] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-sm">Creator Cash-Out Temporarily Paused</div>
          <p className="text-[var(--text-secondary)]">
            TikNP Nepal creator bank/wallet withdrawals are currently paused under compliance & policy review. Earned coins remain safely credited to your ledger.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          showMessage('Payout request queued — withdrawals remain paused under policy review')
        }
        className="w-full py-3 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#F59E0B] flex items-center justify-center gap-2 cursor-pointer btn-3d"
      >
        <AlertCircle size={15} className="text-[#F59E0B]" /> Request Payout Review
      </button>
    </div>
  );
};
