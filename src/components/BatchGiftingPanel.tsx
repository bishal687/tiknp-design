import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Layers,
  Pause,
  Play,
  Plus,
  Repeat,
  Send,
  Users,
  X,
} from 'lucide-react';
import { GIFT_CATALOG } from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { AutonomousGiftRecurrence, GiftItem } from '../types/tiknp';
import { giftScheduler, useDailyGiftQuota } from '../services/giftScheduler';
import { toIsoDateKey } from '../services/autonomousGiftEngine';
import { formatT, useTikNpI18n } from '../i18n/translations';
import { convertAdToBs, toNepaliDigits } from '../utils/nepaliCalendar';
import { CreatorAvatar } from './CommonComponents';

const CADENCE_COLORS: Record<AutonomousGiftRecurrence, string> = {
  weekly: '#25F4EE',
  monthly: '#9B5DE5',
  yearly: '#F23868',
  festival_yearly: '#FFD166',
  once: '#94A3B8',
};

const QUICK_BATCH_GIFT_IDS = [
  'g_chiya',
  'g_momo',
  'g_rose',
  'g_selroti',
  'g_marigold',
  'g_sarangi',
  'g_dhaka',
];

export const BatchGiftingPanel: React.FC<{
  onOpenGiftHistory?: () => void;
}> = ({ onOpenGiftHistory }) => {
  const {
    state,
    preferences,
    scheduleBatchGifts,
    toggleBatchGroupStatus,
    dispatchBatchGroupNow,
  } = useTikNp();
  const { t, isNe } = useTikNpI18n();
  const quota = useDailyGiftQuota(preferences.myUsername);

  const summary = useMemo(
    () => giftScheduler.summarizeBatchGifting(state.autonomousGiftRules),
    [state.autonomousGiftRules]
  );

  const presets = useMemo(() => giftScheduler.getBatchGiftPresets(), []);
  const batchGifts = useMemo(
    () =>
      QUICK_BATCH_GIFT_IDS.map((id) => GIFT_CATALOG.find((g) => g.id === id)).filter(
        (g): g is GiftItem => Boolean(g)
      ),
    []
  );

  const eligibleCreators = useMemo(
    () =>
      state.creators.filter(
        (c) =>
          !c.isBlocked &&
          c.username.toLowerCase() !== preferences.myUsername.toLowerCase()
      ),
    [state.creators, preferences.myUsername]
  );

  const [showBuilder, setShowBuilder] = useState(false);
  const [title, setTitle] = useState('Weekly Morning Chiya Circle');
  const [selectedCreatorIds, setSelectedCreatorIds] = useState<string[]>(() =>
    eligibleCreators
      .filter((c) => c.isFollowing)
      .slice(0, 3)
      .map((c) => c.id)
  );
  const [selectedGiftId, setSelectedGiftId] = useState<string>('g_chiya');
  const [quantity, setQuantity] = useState<number>(3);
  const [recurrence, setRecurrence] = useState<'weekly' | 'monthly' | 'yearly'>('weekly');
  const [startDateIso, setStartDateIso] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 86_400_000);
    return toIsoDateKey(tomorrow);
  });
  const [sendTimeLocal, setSendTimeLocal] = useState<string>('08:00');

  const selectedGift = useMemo(
    () => GIFT_CATALOG.find((g) => g.id === selectedGiftId) ?? GIFT_CATALOG[0],
    [selectedGiftId]
  );

  const estimatedCoinsPerCycle =
    selectedGift.coinCost * Math.max(1, quantity) * selectedCreatorIds.length;
  const estimatedMonthlyCoins = Math.round(
    estimatedCoinsPerCycle *
      (recurrence === 'weekly' ? 4.33 : recurrence === 'monthly' ? 1 : 1 / 12)
  );

  const applyPreset = (presetId: string) => {
    const p = presets.find((item) => item.id === presetId);
    if (!p) return;
    setTitle(isNe ? p.titleNe : p.titleEn);
    setSelectedGiftId(p.giftId);
    setQuantity(p.quantity);
    setRecurrence(p.recurrence);
    setSendTimeLocal(p.defaultTimeLocal);
  };

  const toggleCreator = (id: string) => {
    setSelectedCreatorIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleScheduleBatch = () => {
    const res = scheduleBatchGifts({
      title,
      creatorIds: selectedCreatorIds,
      gift: selectedGift,
      quantity,
      recurrence,
      startDateIso,
      sendTimeLocal,
    });
    if (res.ok) {
      setShowBuilder(false);
    }
  };

  const cadenceLabel = (cadence: AutonomousGiftRecurrence) => {
    switch (cadence) {
      case 'weekly':
        return t.batchCadenceWeekly;
      case 'monthly':
        return t.batchCadenceMonthly;
      case 'yearly':
        return t.batchCadenceYearly;
      case 'festival_yearly':
        return t.batchCadenceFestival;
      default:
        return cadence;
    }
  };

  const totalMonthlyCadence = Math.max(
    1,
    summary.cadenceBreakdown.reduce((sum, item) => sum + item.monthlyEquivalentCoins, 0)
  );

  const formatBsShort = (isoDate: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
    if (!m) return isoDate;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
    const bs = convertAdToBs(d);
    return isNe
      ? `${isoDate} (${toNepaliDigits(bs.day)} ${bs.monthNameNe})`
      : `${isoDate} (${bs.day} ${bs.monthNameEn} BS)`;
  };

  return (
    <section
      aria-label={t.batchSummaryTitle}
      className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#25F4EE]/15 text-[#25F4EE] flex items-center justify-center shrink-0">
            <Layers size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              {t.batchSummaryTitle}
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {t.batchSummarySub}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenGiftHistory && (
            <button
              type="button"
              onClick={onOpenGiftHistory}
              className="px-3 py-1.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#9B5DE5] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {t.walletTabGiftHistory}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#25F4EE] to-[#00C2B8] text-[#090612] text-xs font-extrabold cursor-pointer shadow-sm"
          >
            {showBuilder ? <X size={13} /> : <Plus size={13} />}
            <span>{showBuilder ? t.close : t.batchNewBtn}</span>
          </button>
        </div>
      </div>

      {/* Visual Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#25F4EE]">
            <Repeat size={12} />
            <span>{t.batchActiveSchedulesKpi}</span>
          </div>
          <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
            {summary.totalActiveRules}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">
            {formatT(t.batchGroupsSub, { count: summary.batches.length })}
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[#9B5DE5]">
            <Users size={12} />
            <span>{t.batchCreatorsCoveredKpi}</span>
          </div>
          <div className="font-display font-mono-num text-lg font-extrabold text-[var(--text-primary)]">
            {summary.uniqueCreatorsCovered}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">
            {t.batchCreatorsUnit}
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
          <div className="text-[11px] font-semibold text-[#FFD166]">
            {t.batchWeeklyBurnKpi}
          </div>
          <div className="font-display font-mono-num text-lg font-extrabold text-[#FFD166]">
            {preferences.hideBalance
              ? '••••'
              : `${summary.weeklyCoinCommitment.toLocaleString()} 🪙`}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">
            {t.batchPerWeekSub}
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
          <div className="text-[11px] font-semibold text-[#F23868]">
            {t.batchMonthlyEstimateKpi}
          </div>
          <div className="font-display font-mono-num text-lg font-extrabold text-[#F23868]">
            {preferences.hideBalance
              ? '••••'
              : `${summary.monthlyCoinCommitment.toLocaleString()} 🪙`}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)] font-mono-num">
            {formatT(t.batchQuotaShareSub, {
              pct: Math.min(
                100,
                Math.round(
                  (summary.weeklyCoinCommitment /
                    Math.max(1, quota.dailyLimitCoins * 7)) *
                    100
                )
              ),
            })}
          </div>
        </div>
      </div>

      {/* Visual Cadence Allocation Bar */}
      {summary.cadenceBreakdown.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--text-primary)]">
              {t.batchCadenceMixTitle}
            </span>
            <span className="text-[11px] text-[var(--text-secondary)] font-mono-num">
              {t.batchMonthlyCommitLabel}: {summary.monthlyCoinCommitment.toLocaleString()} 🪙
            </span>
          </div>

          <div className="h-3 rounded-full bg-[var(--bg-secondary)] overflow-hidden flex gap-0.5 p-0.5 border border-[var(--border-color)]/60">
            {summary.cadenceBreakdown.map((c) => {
              const pct = Math.max(
                6,
                Math.round((c.monthlyEquivalentCoins / totalMonthlyCadence) * 100)
              );
              return (
                <div
                  key={c.cadence}
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: CADENCE_COLORS[c.cadence] ?? '#9B5DE5',
                  }}
                  title={`${cadenceLabel(c.cadence)}: ${c.monthlyEquivalentCoins} 🪙/mo`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {summary.cadenceBreakdown.map((c) => {
              const color = CADENCE_COLORS[c.cadence] ?? '#9B5DE5';
              return (
                <div key={c.cadence} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-semibold text-[var(--text-primary)]">
                    {cadenceLabel(c.cadence)}
                  </span>
                  <span className="font-mono-num text-[var(--text-secondary)]">
                    ({c.ruleCount}) · ~{c.monthlyEquivalentCoins.toLocaleString()} 🪙/mo
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Batch Gifting Builder */}
      {showBuilder && (
        <div className="p-4 rounded-2xl bg-[var(--bg-primary)] border border-[#25F4EE]/45 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#25F4EE]">
              {t.batchBuilderTitle}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className="px-2.5 py-1 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-[11px] font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  {isNe ? p.titleNe : p.titleEn}
                </button>
              ))}
            </div>
          </div>

          {/* Batch Title + Cadence + Time */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-1 space-y-1">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {t.batchNameLabel}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {t.batchCadenceLabel}
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                {(['weekly', 'monthly', 'yearly'] as const).map((cad) => (
                  <button
                    key={cad}
                    type="button"
                    onClick={() => setRecurrence(cad)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      recurrence === cad
                        ? 'bg-[#25F4EE] text-[#090612]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {cadenceLabel(cad)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {t.batchStartDateLabel}
                </label>
                <input
                  type="date"
                  value={startDateIso}
                  onChange={(e) => setStartDateIso(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-mono-num text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {t.batchTimeLabel}
                </label>
                <input
                  type="time"
                  value={sendTimeLocal}
                  onChange={(e) => setSendTimeLocal(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-xs font-mono-num text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          {/* Gift & Quantity */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {t.batchGiftPickLabel}
              </label>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[var(--text-secondary)]">{t.batchQtyLabel}:</span>
                {[1, 2, 3, 5].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuantity(q)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono-num font-bold cursor-pointer ${
                      quantity === q
                        ? 'bg-[#FFD166] text-[#090612]'
                        : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
                    }`}
                  >
                    ×{q}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {batchGifts.map((g) => {
                const active = g.id === selectedGiftId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGiftId(g.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-[#F23868] text-white border-transparent'
                        : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{g.emoji}</span>
                    <span>{g.name}</span>
                    <span className="font-mono-num text-[10px] opacity-85">
                      {g.coinCost}🪙
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-Creator Selector */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {formatT(t.batchSelectCreatorsLabel, {
                  count: selectedCreatorIds.length,
                })}
              </label>
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCreatorIds(
                      eligibleCreators.filter((c) => c.isFollowing).map((c) => c.id)
                    )
                  }
                  className="px-2.5 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] font-bold text-[#25F4EE] cursor-pointer"
                >
                  {t.batchQuickFollowingBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCreatorIds(
                      eligibleCreators.filter((c) => c.isLiveNow).map((c) => c.id)
                    )
                  }
                  className="px-2.5 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] font-bold text-[#F23868] cursor-pointer"
                >
                  {t.batchQuickLiveBtn}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {eligibleCreators.map((c) => {
                const checked = selectedCreatorIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCreator(c.id)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#25F4EE]/10 border-[#25F4EE]/60'
                        : 'bg-[var(--bg-secondary)] border-[var(--border-color)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CreatorAvatar
                        displayName={c.displayName}
                        size={30}
                        isLive={c.isLiveNow}
                        genreKey={c.genreKey}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {c.displayName}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">
                          @{c.username}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        checked
                          ? 'bg-[#25F4EE] text-[#090612]'
                          : 'bg-[var(--bg-primary)] border border-[var(--border-color)]'
                      }`}
                    >
                      {checked && <Check size={12} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary & Confirm */}
          <div className="pt-2 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs space-y-0.5">
              <div className="font-bold text-[var(--text-primary)] font-mono-num">
                {formatT(t.batchCycleEstimate, {
                  coins: estimatedCoinsPerCycle.toLocaleString(),
                  creators: selectedCreatorIds.length,
                })}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                ≈ {estimatedMonthlyCoins.toLocaleString()} 🪙 / month
              </div>
            </div>

            <button
              type="button"
              disabled={selectedCreatorIds.length === 0}
              onClick={handleScheduleBatch}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer shadow-md"
            >
              <Calendar size={13} />
              <span>{t.batchConfirmBtn}</span>
            </button>
          </div>
        </div>
      )}

      {/* Scheduled Batches List */}
      <div className="space-y-2.5">
        {summary.batches.map((b) => {
          const allPaused = b.activeCount === 0;
          const color = CADENCE_COLORS[b.recurrence] ?? '#9B5DE5';
          return (
            <div
              key={b.batchId}
              className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                allPaused
                  ? 'bg-[var(--bg-primary)]/50 border-[var(--border-color)] opacity-80'
                  : 'bg-[var(--bg-primary)] border-[var(--border-color)]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-2xl shrink-0 border"
                  style={{
                    backgroundColor: `${color}15`,
                    borderColor: `${color}45`,
                  }}
                >
                  {b.giftEmoji}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-[var(--text-primary)]">
                      {b.title}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                      style={{ backgroundColor: `${color}22`, color }}
                    >
                      {cadenceLabel(b.recurrence)}
                    </span>
                    <span className="text-[11px] font-mono-num font-bold text-[#FFD166]">
                      {b.coinsPerCycle.toLocaleString()} 🪙 / {t.batchCycleWord}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[var(--text-secondary)]">
                    <Users size={11} className="shrink-0" />
                    {b.creatorUsernames.map((uname) => (
                      <span
                        key={uname}
                        className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-primary)]"
                      >
                        @{uname}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <Clock size={11} />
                    <span>
                      {t.batchNextRunLabel}: {formatBsShort(b.nextTriggerDateIso)} ·{' '}
                      {b.sendTimeLocal} NST
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  disabled={allPaused}
                  onClick={() => dispatchBatchGroupNow(b.batchId)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                >
                  <Send size={11} />
                  <span>{t.batchRunNowBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleBatchGroupStatus(b.batchId)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[#FFD166] text-[11px] font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  {allPaused ? <Play size={11} /> : <Pause size={11} />}
                  <span>{allPaused ? t.batchResumeBtn : t.batchPauseBtn}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
