import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Coins,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Info,
  ShieldAlert,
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

export const WalletScreen: React.FC<{ onNavigate: (route: AppRoute) => void }> = ({
  onNavigate,
}) => {
  const { state, preferences, toggleHideBalance } = useTikNp();
  const [txFilter, setTxFilter] = useState<'all' | 'credit' | 'debit'>('all');

  const filteredTx = useMemo(() => {
    if (txFilter === 'all') return state.walletTransactions;
    return state.walletTransactions.filter((t) => t.txType === txFilter);
  }, [state.walletTransactions, txFilter]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-24 md:pb-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Coin Wallet
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            NPR coin recharges via Khalti & eSewa • Gift ledger
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'GiftCatalog' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <Gift size={14} className="text-[#9B5DE5]" /> Gifts
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'Earnings' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] cursor-pointer"
          >
            <TrendingUp size={14} className="text-[#22C55E]" /> Earnings
          </button>
        </div>
      </div>

      {/* Hero Everest Coin Card */}
      <div className="relative rounded-3xl overflow-hidden border border-[#FFD166]/35 bg-black p-6 text-white shadow-2xl">
        <img
          src="/assets/images/img_wallet_orb.jpg"
          alt="Wallet Orb"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A0A0F]/90 via-[#14141C]/80 to-[#6C5CE7]/40" />

        <div className="relative z-10 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#FFD166]">
                Available TikNP Coins
              </div>
              <div className="mt-1 flex items-center gap-3">
                <span className="font-display font-mono-num text-4xl font-extrabold">
                  {preferences.hideBalance
                    ? '••••••'
                    : preferences.coinBalance.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={toggleHideBalance}
                  aria-label="Toggle balance visibility"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  {preferences.hideBalance ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ name: 'CoinRecharge' })}
              className="px-5 py-2.5 rounded-full bg-[#FFD166] text-[#0A0A0F] font-display font-bold text-xs shadow-lg hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              + Recharge Coins
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/15">
            <div>
              <div className="text-[11px] text-white/70">Purchased</div>
              <div className="font-mono-num font-bold text-sm mt-0.5">
                {preferences.hideBalance ? '••••' : preferences.totalPurchasedCoins.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/70">Gifts Sent</div>
              <div className="font-mono-num font-bold text-sm mt-0.5">
                {preferences.hideBalance ? '••••' : preferences.totalSpentCoins.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/70">Creator Earned</div>
              <div className="font-mono-num font-bold text-sm text-[#25F4EE] mt-0.5">
                {preferences.hideBalance ? '••••' : preferences.creatorEarnedCoins.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Policy Notice */}
      <div className="p-4 rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/35 flex items-start gap-3 text-xs text-[var(--text-primary)]">
        <Info size={18} className="text-[#F59E0B] shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Nepal Payment & Creator Policy:</span> Khalti & eSewa coin packages include a 10% platform service fee notice. Creator payout cash-outs remain paused pending compliance verification.
        </div>
      </div>

      {/* Transaction Ledger */}
      <section className="space-y-3">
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
    <div className="max-w-3xl mx-auto px-4 py-5 pb-24 space-y-6">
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
              Recharge Coins (NPR)
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Balance: <span className="font-mono-num font-bold text-[#FFD166]">{preferences.coinBalance.toLocaleString()} coins</span>
            </p>
          </div>
        </div>
      </div>

      {/* Payment Gateway Selection */}
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Nepal Payment Method
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setProvider(PaymentProvider.KHALTI)}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              provider === PaymentProvider.KHALTI
                ? 'border-[#6C5CE7] bg-[#6C5CE7]/15 shadow-lg'
                : 'border-[var(--border-color)] bg-[var(--bg-secondary)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-extrabold text-base text-[#6C5CE7]">Khalti</span>
              <CreditCard size={18} className="text-[#6C5CE7]" />
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              Instant NPR wallet & mobile banking
            </div>
          </button>

          <button
            type="button"
            onClick={() => setProvider(PaymentProvider.ESEWA)}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              provider === PaymentProvider.ESEWA
                ? 'border-[#1ABC9C] bg-[#1ABC9C]/15 shadow-lg'
                : 'border-[var(--border-color)] bg-[var(--bg-secondary)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-extrabold text-base text-[#1ABC9C]">eSewa</span>
              <Wallet size={18} className="text-[#1ABC9C]" />
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-1">
              Nepal&apos;s #1 digital wallet checkout
            </div>
          </button>
        </div>
      </div>

      {/* Packages */}
      <div className="space-y-2.5">
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Choose Coin Package
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {COIN_PACKAGES.map((pkg) => {
            const active = selectedPkg.id === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setSelectedPkg(pkg)}
                className={`p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  active
                    ? 'border-[#FFD166] bg-[#FFD166]/12 shadow-lg'
                    : 'border-[var(--border-color)] bg-[var(--bg-secondary)]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Coins size={18} className="text-[#FFD166]" />
                    <span className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
                      {pkg.coins.toLocaleString()}
                    </span>
                    {pkg.bonusCoins > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E] font-mono-num text-[11px] font-bold">
                        +{pkg.bonusCoins}
                      </span>
                    )}
                  </div>
                  {pkg.badge && (
                    <div className="mt-1 inline-block text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
                      {pkg.badge}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-mono-num font-extrabold text-sm text-[var(--text-primary)]">
                    NPR {pkg.priceNpr.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">incl. 10% fee</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF7B54] text-[#0A0A0F] font-display font-extrabold text-sm shadow-lg hover:opacity-95 cursor-pointer"
      >
        Pay NPR {selectedPkg.priceNpr.toLocaleString()} with {provider}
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
  const [rarityFilter, setRarityFilter] = useState<'All' | GiftRarity>('All');

  const filteredGifts = useMemo(() => {
    if (rarityFilter === 'All') return GIFT_CATALOG;
    return GIFT_CATALOG.filter((g) => g.rarity === rarityFilter);
  }, [rarityFilter]);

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
            Gift Catalog & History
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
                        {g.rarity}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{g.description}</p>
                    <div className="mt-2 font-mono-num text-xs font-extrabold text-[#FFD166]">
                      {g.coinCost.toLocaleString()} coins • {g.category}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-2.5">
          {state.giftHistory.map((gh) => (
            <div
              key={gh.id}
              className="p-3.5 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{gh.giftEmoji}</span>
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {gh.giftName}{' '}
                    <span className="text-xs font-normal text-[var(--text-secondary)]">
                      ({gh.direction === 'sent' ? `to @${gh.peerUsername}` : `from @${gh.peerUsername}`})
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">{gh.createdAtLabel}</div>
                </div>
              </div>
              <span
                className={`font-mono-num text-xs font-bold ${
                  gh.direction === 'received' ? 'text-[#22C55E]' : 'text-[#F23868]'
                }`}
              >
                {gh.direction === 'received' ? '+' : '-'}
                {gh.coinCost} coins
              </span>
            </div>
          ))}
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
