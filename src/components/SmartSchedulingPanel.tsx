import React, { useMemo, useState } from 'react';
import {
  Cake,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useTikNp } from '../context/TikNpContext';
import { giftAnimationEngine } from '../engine/GiftAnimationEngine';
import {
  giftScheduler,
  SmartGiftSuggestion,
  useDailyGiftQuota,
} from '../services/giftScheduler';
import { formatT, translateGenre, useTikNpI18n } from '../i18n/translations';
import { CreatorAvatar, TikNpEmptyState, VerifiedBadge } from './CommonComponents';
import { EventCountdownPreview } from './EventCountdownPreview';

export const SmartSchedulingPanel: React.FC = () => {
  const { state, preferences, scheduleBatchGifts } = useTikNp();
  const { t, isNe } = useTikNpI18n();
  const quota = useDailyGiftQuota(preferences.myUsername);

  const [occasionFilter, setOccasionFilter] = useState<
    'all' | 'creator_birthday' | 'creator_anniversary'
  >('all');
  const [selectedSuggestionIds, setSelectedSuggestionIds] = useState<string[]>([]);

  const report = useMemo(
    () =>
      giftScheduler.analyzeInteractionHistoryForSmartScheduling({
        creators: state.creators,
        giftHistory: state.giftHistory,
        creatorAffinity: state.creatorAffinity,
        genreAffinity: state.genreAffinity,
        conversations: state.conversations,
        existingRules: state.autonomousGiftRules,
        userId: preferences.myUsername,
      }),
    [
      state.creators,
      state.giftHistory,
      state.creatorAffinity,
      state.genreAffinity,
      state.conversations,
      state.autonomousGiftRules,
      preferences.myUsername,
    ]
  );

  const filteredSuggestions = useMemo(() => {
    if (occasionFilter === 'all') return report.suggestions;
    return report.suggestions.filter((s) => s.occasionType === occasionFilter);
  }, [report.suggestions, occasionFilter]);

  const toggleSelect = (id: string) => {
    setSelectedSuggestionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleScheduleSingle = (item: SmartGiftSuggestion) => {
    scheduleBatchGifts({
      title: isNe
        ? `${item.creator.displayName} — ${item.occasionLabelNe}`
        : `${item.creator.displayName} — ${item.occasionLabelEn}`,
      creatorIds: [item.creator.id],
      gift: item.recommendedGift,
      quantity: item.recommendedQuantity,
      recurrence: 'yearly',
      startDateIso: item.suggestedDateIso,
      sendTimeLocal: item.recommendedTimeLocal,
      triggerMode:
        item.occasionType === 'creator_anniversary'
          ? 'creator_anniversary'
          : 'gregorian_date',
      note: isNe ? item.milestoneDetailNe : item.milestoneDetailEn,
    });
  };

  const handleBatchScheduleSelected = () => {
    const picks = filteredSuggestions.filter(
      (s) => selectedSuggestionIds.includes(s.id) && !s.alreadyScheduled
    );
    if (picks.length === 0) return;

    // Schedule each milestone on its exact creator birthday / anniversary date
    for (const pick of picks) {
      handleScheduleSingle(pick);
    }
    setSelectedSuggestionIds([]);
  };

  return (
    <div className="space-y-4">
      {/* Live-Rendering Event Countdown Preview for Future Birthdays & Milestones */}
      <EventCountdownPreview
        suggestions={report.suggestions}
        onScheduleSuggestion={handleScheduleSingle}
      />

      {/* Interaction Analysis Hero */}
      <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[#9B5DE5]/35 p-5 space-y-4 card-3d">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9B5DE5]/25 to-[#F23868]/25 text-[#25F4EE] flex items-center justify-center shrink-0 border border-[#9B5DE5]/40">
              <Sparkles size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                {t.smartSchedTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {t.smartSchedSub}
              </p>
            </div>
          </div>

          {selectedSuggestionIds.length > 0 && (
            <button
              type="button"
              onClick={handleBatchScheduleSelected}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#25F4EE] to-[#00C2B8] text-[#090612] text-xs font-extrabold cursor-pointer shadow-md"
            >
              <Layers size={13} />
              <span>
                {formatT(t.smartSchedBatchBtn, {
                  count: selectedSuggestionIds.length,
                })}
              </span>
            </button>
          )}
        </div>

        {/* Analyzed Interaction Signals Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {t.smartSchedAnalyzedGifts}
            </div>
            <div className="font-display font-mono-num text-lg font-extrabold text-[#FFD166]">
              {report.analyzedGiftsCount}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {t.smartSchedMatchesFound}
            </div>
            <div className="font-display font-mono-num text-lg font-extrabold text-[#25F4EE]">
              {report.suggestions.length}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {t.smartSchedTopAffinity}
            </div>
            <div className="font-display text-sm font-extrabold text-[#F23868] truncate pt-0.5">
              {translateGenre(report.topAffinityGenre, t)}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-0.5">
            <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
              {t.smartSchedQuotaHeadroom}
            </div>
            <div className="font-display font-mono-num text-lg font-extrabold text-[#22C55E]">
              {quota.remainingCoins.toLocaleString()} 🪙
            </div>
          </div>
        </div>

        {/* Occasion Filter Chips */}
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { id: 'all', label: t.smartSchedFilterAll },
              { id: 'creator_birthday', label: t.smartSchedFilterBirthdays },
              { id: 'creator_anniversary', label: t.smartSchedFilterAnniversaries },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setOccasionFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer border ${
                occasionFilter === f.id
                  ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white border-transparent'
                  : 'bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Ranked Optimal Gifting Suggestions */}
      {filteredSuggestions.length === 0 ? (
        <TikNpEmptyState
          title={t.smartSchedEmptyTitle}
          subtitle={t.smartSchedEmptySub}
        />
      ) : (
        <div className="space-y-3">
          {filteredSuggestions.map((item) => {
            const isBirthday = item.occasionType === 'creator_birthday';
            const isSelected = selectedSuggestionIds.includes(item.id);
            const totalCost = item.recommendedGift.coinCost * item.recommendedQuantity;

            return (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border space-y-3 transition-colors card-3d ${
                  item.alreadyScheduled
                    ? 'bg-[#22C55E]/[0.05] border-[#22C55E]/40'
                    : isSelected
                      ? 'bg-[#25F4EE]/[0.06] border-[#25F4EE]/50'
                      : 'bg-[var(--bg-secondary)] border-[var(--border-color)]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {!item.alreadyScheduled && (
                      <button
                        type="button"
                        onClick={() => toggleSelect(item.id)}
                        aria-label={item.creator.displayName}
                        className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-[#25F4EE] border-[#25F4EE] text-[#090612]'
                            : 'bg-[var(--bg-primary)] border-[var(--border-color)]'
                        }`}
                      >
                        {isSelected && <Check size={12} strokeWidth={3} />}
                      </button>
                    )}

                    <CreatorAvatar
                      displayName={item.creator.displayName}
                      size={44}
                      isLive={item.creator.isLiveNow}
                      genreKey={item.creator.genreKey}
                    />

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                          {item.creator.displayName}
                        </span>
                        {item.creator.verified && <VerifiedBadge size={13} />}
                        <span className="text-xs text-[var(--text-secondary)]">
                          @{item.creator.username}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#25F4EE]/15 text-[#25F4EE] text-[10px] font-mono-num font-extrabold">
                          <TrendingUp size={10} />
                          {formatT(t.smartSchedScoreBadge, {
                            score: item.interactionScore,
                          })}
                        </span>
                      </div>

                      {/* Occasion + Optimal Date */}
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isBirthday
                              ? 'bg-[#F23868]/15 text-[#F23868]'
                              : 'bg-[#FFD166]/15 text-[#FFD166]'
                          }`}
                        >
                          {isBirthday ? <Cake size={11} /> : <Sparkles size={11} />}
                          {isNe ? item.occasionLabelNe : item.occasionLabelEn}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                          <Calendar size={11} className="text-[#9B5DE5]" />
                          {item.suggestedDateIso} (
                          {isNe ? item.bsDateLabelNe : item.bsDateLabelEn})
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-[var(--text-secondary)]">
                          <Clock size={11} />
                          {item.daysUntil === 0
                            ? t.festiveTodayBadge
                            : formatT(t.festiveInDays, { days: item.daysUntil })}{' '}
                          · {item.recommendedTimeLocal} NST
                        </span>
                      </div>

                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {isNe ? item.milestoneDetailNe : item.milestoneDetailEn}
                      </p>

                      {/* Interaction History Signals */}
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {(isNe ? item.interactionSignalsNe : item.interactionSignalsEn).map(
                          (sig, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)]"
                            >
                              ✓ {sig}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Recommended Gift + Schedule CTA */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pl-0 sm:pl-2">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
                      <span className="text-xl">{item.recommendedGift.emoji}</span>
                      <div className="text-left">
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          {item.recommendedGift.name}
                          {item.recommendedQuantity > 1
                            ? ` ×${item.recommendedQuantity}`
                            : ''}
                        </div>
                        <div className="text-[10px] font-mono-num font-extrabold text-[#FFD166]">
                          🪙 {totalCost.toLocaleString()} {t.coins}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          giftAnimationEngine.enqueue({
                            id: Date.now() + Math.floor(Math.random() * 1000),
                            giftId: item.recommendedGift.id,
                            category: item.recommendedGift.category,
                            rarity: item.recommendedGift.rarity,
                            senderUsername: preferences.myUsername,
                            recipientName: item.creator.displayName,
                            recipientUsername: item.creator.username,
                            giftName: item.recommendedGift.name,
                            giftEmoji: item.recommendedGift.emoji,
                            quantity: item.recommendedQuantity,
                            totalCoins: totalCost,
                            isPremium: item.recommendedGift.tier === 'live_premium',
                            isPreview: true,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--bg-primary)] border border-[#25F4EE]/45 text-[#25F4EE] text-[11px] font-bold hover:bg-[#25F4EE]/15 cursor-pointer"
                      >
                        <Play size={10} fill="currentColor" /> 3D
                      </button>

                      {item.alreadyScheduled ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] text-[11px] font-extrabold">
                          <CheckCircle2 size={12} />
                          {t.smartSchedScheduledBadge}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleScheduleSingle(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-[11px] font-extrabold cursor-pointer shadow-sm"
                        >
                          <Calendar size={11} />
                          <span>{t.smartSchedActionBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
