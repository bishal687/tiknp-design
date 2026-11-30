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
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AppRoute, CoinPackage, GiftRarity, PaymentProvider } from '../types/tiknp';
import {
  COIN_PACKAGES,
  getRarityColor,
  GIFT_CATALOG,
} from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { TikNpEmptyState } from '../components/CommonComponents';

export const WalletScreen: React.FC<{
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ onBack, onNavigate }) => {
  const { state, preferences, toggleHideBalance } = useTikNp();
  const [txFilter, setTxFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [expensePeriod, setExpensePeriod] = useState<'daily' | 'monthly'>('daily');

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

    // Split gift spend into Short Feed Small (<= 30 coins), LIVE Premium (>= 50 coins), and Other/Fees
    let shortFeedCoins = 0;
    let shortFeedCount = 0;
    let livePremiumCoins = 0;
    let livePremiumCount = 0;

    for (const gh of sentGifts) {
      const catalogItem = GIFT_CATALOG.find(
        (c) => c.name.toLowerCase() === gh.giftName.toLowerCase()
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
    }

    const otherDebitCoins = Math.max(0, spentCoins - (shortFeedCoins + livePremiumCoins));
    const serviceFeeNpr = Math.round(rechargedNpr * 0.1);

    // 7-day daily spending bars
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

    // Gift package affordability from current balance
    const chiyaCount = Math.floor(preferences.coinBalance / 1);
    const momoCount = Math.floor(preferences.coinBalance / 5);
    const roseCount = Math.floor(preferences.coinBalance / 10);
    const crownCount = Math.floor(preferences.coinBalance / 50);
    const supercarCount = Math.floor(preferences.coinBalance / 500);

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
    state.giftHistory,
    state.walletTransactions,
  ]);

  const totalBreakdownCoins = Math.max(
    1,
    expenseAnalytics.shortFeedCoins +
      expenseAnalytics.livePremiumCoins +
      expenseAnalytics.otherDebitCoins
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
      <div className="relative rounded-3xl overflow-hidden border border-[#F23868]/30 bg-gradient-to-b from-[#1E1338] via-[#140F24] to-[#0E091A] p-6 text-white shadow-2xl space-y-5">
        <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-[#F23868]/20 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center text-center space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FFD166] to-[#FF9F1C] text-[#090612] flex items-center justify-center shadow-[0_0_20px_rgba(255,209,102,0.45)]">
              <Coins size={22} />
            </div>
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
            className="w-full max-w-sm mt-2 py-3 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm shadow-[0_6px_22px_rgba(242,56,104,0.45)] hover:opacity-95 cursor-pointer"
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
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#25F4EE]/50 flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <CreditCard size={18} className="text-[#25F4EE]" />
            <span className="text-xs font-semibold text-white">Transactions</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GiftCatalog' })}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#F23868]/50 flex flex-col items-center gap-1.5 cursor-pointer"
          >
            <Gift size={18} className="text-[#F23868]" />
            <span className="text-xs font-semibold text-white">Gifts</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Earnings' })}
            className="p-3 rounded-2xl bg-[#1F1735]/90 border border-[#2D2248] hover:border-[#22C55E]/50 flex flex-col items-center gap-1.5 cursor-pointer"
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
          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-2.5">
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
                  className="p-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-center hover:border-[var(--accent)] cursor-pointer"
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

          <div className="p-4 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-2.5">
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
                  className="p-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-center hover:border-[#F23868] cursor-pointer"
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
                  className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between gap-3"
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
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#9333EA] p-5 text-white flex items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="font-display text-lg font-extrabold">Get more coins</div>
          <p className="text-xs text-white/85">
            Unlock Nepal Short Feed gifts & LIVE animated celebrations!
          </p>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-3xl shrink-0">
          🪙
        </div>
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
                className={`relative p-4 rounded-2xl border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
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
          className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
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
          className={`p-3.5 rounded-2xl border flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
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
        className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white font-display font-extrabold text-sm shadow-[0_6px_22px_rgba(242,56,104,0.45)] hover:opacity-95 cursor-pointer"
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
            className="w-full max-w-md rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-6 space-y-4 shadow-2xl"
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
  const { state } = useTikNp();
  const [tab, setTab] = useState<'catalog' | 'history'>('catalog');
  const [tierFilter, setTierFilter] = useState<'all' | 'short_feed' | 'live_premium'>('all');
  const [rarityFilter, setRarityFilter] = useState<'All' | GiftRarity>('All');
  const [historyFilter, setHistoryFilter] = useState<'received' | 'sent' | 'all'>('received');

  const filteredGifts = useMemo(() => {
    return GIFT_CATALOG.filter((g) => {
      if (tierFilter !== 'all' && g.tier !== tierFilter) return false;
      if (rarityFilter !== 'All' && g.rarity !== rarityFilter) return false;
      return true;
    });
  }, [tierFilter, rarityFilter]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return state.giftHistory;
    return state.giftHistory.filter((gh) => gh.direction === historyFilter);
  }, [state.giftHistory, historyFilter]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            {tab === 'catalog' ? 'Nepal Gift Packages' : 'Gift History'}
          </h1>
        </div>
        <div className="flex p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
          {(['catalog', 'history'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                tab === t ? 'bg-[var(--accent)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'catalog' ? (
        <>
          {/* Short Feed Small vs LIVE Premium Tier Selector */}
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
            {[
              { id: 'all' as const, label: 'All Packages' },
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

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(['All', ...Object.values(GiftRarity)] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRarityFilter(r)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  rarityFilter === r
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                }`}
              >
                {r}
              </button>
            ))}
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
                        {g.tier === 'short_feed' ? 'Short Feed' : g.rarity}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{g.description}</p>
                    <div className="mt-2 font-mono-num text-xs font-extrabold text-[#FFD166]">
                      🪙 {g.coinCost.toLocaleString()} coins • {g.category}
                      {g.animated ? ' • Animated' : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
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
              {filteredHistory.map((gh) => (
                <div
                  key={gh.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{gh.giftEmoji}</span>
                    <div>
                      <div className="text-sm font-bold text-[var(--text-primary)]">
                        @{gh.peerUsername}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {gh.direction === 'sent' ? `Sent ${gh.giftName}` : `Sent you ${gh.giftName}`} •{' '}
                        {gh.createdAtLabel}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      gh.direction === 'received' ? 'text-[#22C55E]' : 'text-[#F23868]'
                    }`}
                  >
                    {gh.direction === 'received' ? '+' : '-'}
                    {gh.coinCost}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const EarningsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { preferences, showMessage } = useTikNp();
  const threshold = 2000;
  const pct = Math.min(100, Math.round((preferences.creatorEarnedCoins / threshold) * 100));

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

      <div className="p-6 rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-4">
        <div className="flex items-center justify-between">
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
          <TrendingUp size={36} className="text-[#22C55E]" />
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
        className="w-full py-3 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] hover:border-[#F59E0B] flex items-center justify-center gap-2 cursor-pointer"
      >
        <AlertCircle size={15} className="text-[#F59E0B]" /> Request Payout Review
      </button>
    </div>
  );
};
