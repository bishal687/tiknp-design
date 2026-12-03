import React, { useEffect, useMemo, useState } from 'react';
import {
  Cake,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Maximize2,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { GIFT_CATALOG } from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { giftAnimationEngine } from '../engine/GiftAnimationEngine';
import { SmartGiftSuggestion } from '../services/giftScheduler';
import { toIsoDateKey } from '../services/autonomousGiftEngine';
import { GiftCelebrationEvent, GiftItem } from '../types/tiknp';
import { convertAdToBs, toNepaliDigits } from '../utils/nepaliCalendar';
import { formatT, useTikNpI18n } from '../i18n/translations';
import { CreatorAvatar, VerifiedBadge } from './CommonComponents';
import { GiftAnimationStage } from './GiftAnimationStage';

interface CountdownPackageTarget {
  id: string;
  source: 'scheduled' | 'suggestion';
  isScheduled: boolean;
  occasionKind: 'birthday' | 'anniversary' | 'festival' | 'recurring';
  titleEn: string;
  titleNe: string;
  recipientDisplayName: string;
  recipientUsername: string;
  recipientVerified: boolean;
  recipientGenreKey?: string;
  recipientLive?: boolean;
  targetDateIso: string;
  sendTimeLocal: string;
  bsLabelEn: string;
  bsLabelNe: string;
  primaryGift: GiftItem;
  companionGifts: GiftItem[];
  quantity: number;
  totalPackageCoins: number;
  minReserveCoins: number;
  suggestionRef?: SmartGiftSuggestion;
}

function parseTargetEpochNst(dateIso: string, timeHHmm: string): number {
  const safeTime = /^\d{2}:\d{2}$/.test(timeHHmm) ? timeHHmm : '09:00';
  const parsed = Date.parse(`${dateIso}T${safeTime}:00+05:45`);
  if (Number.isFinite(parsed)) return parsed;
  const fallback = new Date(`${dateIso}T${safeTime}:00`).getTime();
  return Number.isFinite(fallback) ? fallback : Date.now() + 86_400_000;
}

function formatRemainingParts(diffMs: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isDueNow: boolean;
} {
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isDueNow: true };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, isDueNow: false };
}

export const EventCountdownPreview: React.FC<{
  suggestions: SmartGiftSuggestion[];
  onScheduleSuggestion: (item: SmartGiftSuggestion) => void;
}> = ({ suggestions, onScheduleSuggestion }) => {
  const { state, preferences } = useTikNp();
  const { t, isNe } = useTikNpI18n();

  const targets = useMemo<CountdownPackageTarget[]>(() => {
    const catalogMap = new Map(GIFT_CATALOG.map((g) => [g.id, g]));
    const todayIso = toIsoDateKey(new Date());
    const out: CountdownPackageTarget[] = [];
    const seenCreatorDate = new Set<string>();

    const pickCompanions = (primaryId: string): GiftItem[] => {
      const candidateIds = ['g_marigold', 'g_chiya', 'g_selroti', 'g_rose', 'g_sarangi'];
      return candidateIds
        .filter((id) => id !== primaryId)
        .map((id) => catalogMap.get(id))
        .filter((g): g is GiftItem => Boolean(g))
        .slice(0, 2);
    };

    // 1. Scheduled active autonomous rules (future or today)
    const upcomingRules = [...state.autonomousGiftRules]
      .filter((r) => r.status === 'active' && r.nextTriggerDateIso >= todayIso)
      .sort((a, b) => a.nextTriggerDateIso.localeCompare(b.nextTriggerDateIso));

    for (const rule of upcomingRules) {
      const key = `${rule.recipientUsername.toLowerCase()}_${rule.nextTriggerDateIso}`;
      if (seenCreatorDate.has(key)) continue;
      seenCreatorDate.add(key);

      const primary = catalogMap.get(rule.giftId) ?? GIFT_CATALOG[0];
      const companions = pickCompanions(primary.id);
      const creator = state.creators.find(
        (c) => c.username.toLowerCase() === rule.recipientUsername.toLowerCase()
      );
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rule.nextTriggerDateIso);
      const dObj = m
        ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0)
        : new Date();
      const bs = convertAdToBs(dObj);

      const occasionKind: CountdownPackageTarget['occasionKind'] =
        rule.triggerMode === 'bs_festival'
          ? 'festival'
          : rule.triggerMode === 'creator_anniversary'
            ? 'anniversary'
            : rule.triggerMode === 'gregorian_date'
              ? 'birthday'
              : 'recurring';

      out.push({
        id: `rule_${rule.id}`,
        source: 'scheduled',
        isScheduled: true,
        occasionKind,
        titleEn: rule.title,
        titleNe: rule.title,
        recipientDisplayName: creator?.displayName ?? rule.recipientName,
        recipientUsername: rule.recipientUsername,
        recipientVerified: Boolean(creator?.verified),
        recipientGenreKey: creator?.genreKey,
        recipientLive: Boolean(creator?.isLiveNow),
        targetDateIso: rule.nextTriggerDateIso,
        sendTimeLocal: rule.sendTimeLocal,
        bsLabelEn: `${bs.day} ${bs.monthNameEn} ${bs.year} BS`,
        bsLabelNe: `${toNepaliDigits(bs.day)} ${bs.monthNameNe} ${toNepaliDigits(bs.year)} वि.सं.`,
        primaryGift: primary,
        companionGifts: companions,
        quantity: rule.quantity,
        totalPackageCoins: primary.coinCost * Math.max(1, rule.quantity),
        minReserveCoins: rule.guardrails.minReserveCoins,
      });
    }

    // 2. Top upcoming Smart Scheduling Birthdays & Anniversaries
    for (const s of suggestions.slice(0, 5)) {
      const key = `${s.creator.username.toLowerCase()}_${s.suggestedDateIso}`;
      if (seenCreatorDate.has(key)) continue;
      seenCreatorDate.add(key);

      const companions = pickCompanions(s.recommendedGift.id);
      out.push({
        id: `smart_${s.id}`,
        source: 'suggestion',
        isScheduled: s.alreadyScheduled,
        occasionKind:
          s.occasionType === 'creator_birthday' ? 'birthday' : 'anniversary',
        titleEn: s.occasionLabelEn,
        titleNe: s.occasionLabelNe,
        recipientDisplayName: s.creator.displayName,
        recipientUsername: s.creator.username,
        recipientVerified: s.creator.verified,
        recipientGenreKey: s.creator.genreKey,
        recipientLive: s.creator.isLiveNow,
        targetDateIso: s.suggestedDateIso,
        sendTimeLocal: s.recommendedTimeLocal,
        bsLabelEn: s.bsDateLabelEn,
        bsLabelNe: s.bsDateLabelNe,
        primaryGift: s.recommendedGift,
        companionGifts: companions,
        quantity: s.recommendedQuantity,
        totalPackageCoins: s.recommendedGift.coinCost * s.recommendedQuantity,
        minReserveCoins: 200,
        suggestionRef: s,
      });
    }

    return out.slice(0, 6);
  }, [state.autonomousGiftRules, state.creators, suggestions]);

  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [comboBurst, setComboBurst] = useState<number>(2);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeTarget = useMemo(
    () => targets.find((item) => item.id === selectedTargetId) ?? targets[0] ?? null,
    [targets, selectedTargetId]
  );

  const countdown = useMemo(() => {
    if (!activeTarget) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, isDueNow: false };
    }
    const targetEpoch = parseTargetEpochNst(
      activeTarget.targetDateIso,
      activeTarget.sendTimeLocal
    );
    return formatRemainingParts(targetEpoch - nowMs);
  }, [activeTarget, nowMs]);

  const liveCelebration = useMemo<GiftCelebrationEvent | null>(() => {
    if (!activeTarget) return null;
    const accent =
      activeTarget.occasionKind === 'birthday'
        ? '#F23868'
        : activeTarget.occasionKind === 'festival'
          ? '#FFD166'
          : '#25F4EE';

    return {
      id: 9000 + targets.findIndex((x) => x.id === activeTarget.id),
      giftId: activeTarget.primaryGift.id,
      category: activeTarget.primaryGift.category,
      rarity: activeTarget.primaryGift.rarity,
      isPackage: true,
      packageEmojis: [
        activeTarget.primaryGift.emoji,
        ...activeTarget.companionGifts.map((g) => g.emoji),
      ],
      senderUsername: preferences.myUsername,
      recipientName: activeTarget.recipientDisplayName,
      recipientUsername: activeTarget.recipientUsername,
      giftName: `${activeTarget.primaryGift.name} Milestone Bundle`,
      giftEmoji: activeTarget.primaryGift.emoji,
      quantity: activeTarget.quantity,
      totalCoins: activeTarget.totalPackageCoins,
      isPremium: activeTarget.primaryGift.tier === 'live_premium',
      isPreview: true,
      comboCount: comboBurst,
      comboIntensity: comboBurst,
      festiveEventName: isNe ? activeTarget.titleNe : activeTarget.titleEn,
      festiveAccentHex: accent,
    };
  }, [activeTarget, comboBurst, isNe, preferences.myUsername, targets]);

  if (!activeTarget || !liveCelebration) {
    return null;
  }

  const reserveHealthy =
    preferences.coinBalance - activeTarget.totalPackageCoins >=
    activeTarget.minReserveCoins;

  const pad2 = (n: number) => {
    const s = String(Math.max(0, n)).padStart(2, '0');
    return isNe ? toNepaliDigits(s) : s;
  };

  return (
    <section
      aria-label={t.eventCountdownTitle}
      className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-4 sm:p-5 space-y-4"
    >
      {/* Header + Upcoming Event Selector */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#25F4EE]">
            <Clock size={14} />
            <span>{t.eventCountdownEyebrow}</span>
          </div>
          <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
            {t.eventCountdownTitle}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {t.eventCountdownSub}
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1">
          {targets.map((item) => {
            const active = item.id === activeTarget.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedTargetId(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white border-transparent'
                    : 'bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{item.primaryGift.emoji}</span>
                <span className="truncate max-w-[110px]">
                  @{item.recipientUsername}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Balanced 2-Column Split: Live 3D WebGL Package Stage + Countdown & Bundle Manifest */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Live 3D Rendering Viewport */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-[#090612] border border-[var(--border-color)] overflow-hidden p-3 space-y-2.5">
          <GiftAnimationStage celebration={liveCelebration} />

          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#A89EC4] mr-1">
                {t.eventCountdownIntensityLabel}:
              </span>
              {[1, 2, 4].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setComboBurst(level)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono-num font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    comboBurst === level
                      ? 'bg-[#FFD166] text-[#090612]'
                      : 'bg-[#1F1735] text-[#A89EC4] hover:text-white'
                  }`}
                >
                  <Zap size={10} />
                  <span>{level}×</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                giftAnimationEngine.enqueue({
                  ...liveCelebration,
                  id: Date.now() + Math.floor(Math.random() * 1000),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F1735] border border-[#25F4EE]/45 text-[#25F4EE] hover:bg-[#25F4EE]/15 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 size={11} />
              <span>{t.eventCountdownFullscreenBtn}</span>
            </button>
          </div>
        </div>

        {/* Right: Real-Time Digital Countdown & Scheduled Gift Package Details */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] p-4 space-y-4">
          <div className="space-y-3.5">
            {/* Recipient & Occasion Header (clean unboxed metadata) */}
            <div className="flex items-center gap-3">
              <CreatorAvatar
                displayName={activeTarget.recipientDisplayName}
                size={44}
                isLive={activeTarget.recipientLive}
                genreKey={activeTarget.recipientGenreKey}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-sm font-extrabold text-[var(--text-primary)] truncate">
                    {activeTarget.recipientDisplayName}
                  </span>
                  {activeTarget.recipientVerified && <VerifiedBadge size={13} />}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">
                  @{activeTarget.recipientUsername} ·{' '}
                  {isNe ? activeTarget.titleNe : activeTarget.titleEn}
                </div>
              </div>
            </div>

            {/* Live-Ticking Countdown Digits */}
            <div className="pt-2 border-t border-[var(--border-color)] space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                  {activeTarget.occasionKind === 'birthday' ? (
                    <Cake size={12} className="text-[#F23868]" />
                  ) : (
                    <Sparkles size={12} className="text-[#FFD166]" />
                  )}
                  <span>{t.eventCountdownTimeLeftLabel}</span>
                </span>
                <span className="font-mono-num">
                  {activeTarget.targetDateIso} · {activeTarget.sendTimeLocal} NST
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[
                  { value: pad2(countdown.days), label: t.eventCountdownDays },
                  { value: pad2(countdown.hours), label: t.eventCountdownHours },
                  { value: pad2(countdown.minutes), label: t.eventCountdownMins },
                  { value: pad2(countdown.seconds), label: t.eventCountdownSecs },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="py-2.5 px-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] text-center"
                  >
                    <div className="font-mono-num tabular-nums text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-none">
                      {unit.value}
                    </div>
                    <div className="text-[10px] font-semibold text-[var(--text-secondary)] mt-1">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-[var(--text-secondary)] flex items-center justify-between gap-2">
                <span>
                  {isNe ? activeTarget.bsLabelNe : activeTarget.bsLabelEn}
                </span>
                <span
                  className={
                    activeTarget.isScheduled
                      ? 'font-semibold text-[#22C55E]'
                      : 'font-semibold text-[#FFD166]'
                  }
                >
                  {activeTarget.isScheduled
                    ? t.eventCountdownArmedStatus
                    : t.eventCountdownDraftStatus}
                </span>
              </div>
            </div>

            {/* Automated Package Manifest (Hairline List) */}
            <div className="pt-2 border-t border-[var(--border-color)] space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                  <Layers size={12} className="text-[#9B5DE5]" />
                  <span>{t.eventCountdownBundleLabel}</span>
                </span>
                <span className="font-mono-num tabular-nums font-bold text-[#FFD166]">
                  {activeTarget.totalPackageCoins.toLocaleString()} {t.coins}
                </span>
              </div>

              <div className="divide-y divide-[var(--border-color)]/60 text-xs">
                <div className="py-1.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-[var(--text-primary)] truncate">
                    <span>{activeTarget.primaryGift.emoji}</span>
                    <span className="truncate">
                      {activeTarget.primaryGift.name}
                      {activeTarget.quantity > 1 ? ` ×${activeTarget.quantity}` : ''}
                    </span>
                  </span>
                  <span className="font-mono-num tabular-nums text-[11px] text-[var(--text-secondary)] shrink-0">
                    {t.eventCountdownPrimaryTag}
                  </span>
                </div>
                {activeTarget.companionGifts.map((cg) => (
                  <div
                    key={cg.id}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 text-[var(--text-secondary)] truncate">
                      <span>{cg.emoji}</span>
                      <span className="truncate">{cg.name}</span>
                    </span>
                    <span className="font-mono-num tabular-nums text-[11px] text-[var(--text-secondary)] shrink-0">
                      {cg.coinCost} 🪙
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Action & Guardrail Verification */}
          <div className="pt-2 border-t border-[var(--border-color)] space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                <ShieldCheck
                  size={13}
                  className={reserveHealthy ? 'text-[#22C55E]' : 'text-[#F59E0B]'}
                />
                <span>{t.eventCountdownGuardrailLabel}</span>
              </span>
              <span
                className={`font-semibold ${
                  reserveHealthy ? 'text-[#22C55E]' : 'text-[#F59E0B]'
                }`}
              >
                {reserveHealthy
                  ? t.eventCountdownReserveOk
                  : t.eventCountdownReserveLow}
              </span>
            </div>

            {activeTarget.isScheduled ? (
              <div className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/35 text-[#22C55E] text-xs font-bold flex items-center justify-center gap-1.5">
                <CheckCircle2 size={14} />
                <span>{t.eventCountdownScheduledConfirm}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (activeTarget.suggestionRef) {
                    onScheduleSuggestion(activeTarget.suggestionRef);
                  }
                }}
                className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#F23868] to-[#FF3B7F] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Calendar size={14} />
                <span>
                  {formatT(t.eventCountdownArmBtn, {
                    coins: activeTarget.totalPackageCoins.toLocaleString(),
                  })}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
