import { computeGiftCoinSplit } from '../engine/tiknpAlgorithms';
import { GIFT_CATALOG, SEED_CREATORS } from '../data/seedData';
import {
  AutonomousGiftExecutionLog,
  AutonomousGiftGuardrails,
  AutonomousGiftRecurrence,
  AutonomousGiftRule,
  AutonomousGiftTriggerMode,
  GiftItem,
} from '../types/tiknp';
import {
  convertAdToBs,
  getUpcomingNepaliFestivals,
  NEPALI_FESTIVE_EVENTS,
  toNepaliDigits,
} from '../utils/nepaliCalendar';

export const DEFAULT_AUTONOMOUS_GUARDRAILS: AutonomousGiftGuardrails = {
  minReserveCoins: 200,
  maxDailySpendCoins: 1500,
  pauseOnInsufficientCoins: true,
  skipIfBlocked: true,
};

export function toIsoDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateLocal(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return new Date();
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 12, 0, 0, 0);
}

export function getTimeHHmm(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getDaysInGregorianMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function findNextAdDateForBsDay(
  bsMonthIndex: number,
  bsDay: number,
  fromDate: Date = new Date(),
  includeToday = true
): string {
  const start = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate() + (includeToday ? 0 : 1),
    12,
    0,
    0,
    0
  );
  // Scan up to 400 days forward to resolve exact Bikram Sambat match
  for (let i = 0; i <= 400; i += 1) {
    const candidate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12, 0, 0, 0);
    const bs = convertAdToBs(candidate);
    if (bs.monthIndex === bsMonthIndex && bs.day === bsDay) {
      return toIsoDateKey(candidate);
    }
  }
  return toIsoDateKey(start);
}

export function resolveNextTriggerDateIso(
  input: {
    triggerMode: AutonomousGiftTriggerMode;
    recurrence: AutonomousGiftRecurrence;
    targetDateIso: string;
    bsMonthIndex?: number;
    bsDay?: number;
    festivalId?: string;
    lastExecutedDateKey?: string | null;
  },
  referenceDate: Date = new Date()
): string {
  const todayIso = toIsoDateKey(referenceDate);

  if (input.triggerMode === 'bs_festival') {
    const fest = input.festivalId
      ? NEPALI_FESTIVE_EVENTS.find((f) => f.id === input.festivalId)
      : undefined;
    const bsM = input.bsMonthIndex ?? fest?.bsMonthIndex ?? 6;
    const bsD = input.bsDay ?? fest?.bsDay ?? 22;
    const includeToday = input.lastExecutedDateKey !== todayIso;
    return findNextAdDateForBsDay(bsM, bsD, referenceDate, includeToday);
  }

  const anchor = parseIsoDateLocal(input.targetDateIso);
  const anchorDay = anchor.getDate();
  const anchorMonth = anchor.getMonth();

  if (input.recurrence === 'once') {
    return input.targetDateIso;
  }

  if (input.recurrence === 'monthly') {
    const y = referenceDate.getFullYear();
    const m = referenceDate.getMonth();
    const maxThisMonth = getDaysInGregorianMonth(y, m);
    const clampedThisMonth = Math.min(anchorDay, maxThisMonth);
    const thisMonthCandidate = new Date(y, m, clampedThisMonth, 12, 0, 0, 0);
    const thisMonthIso = toIsoDateKey(thisMonthCandidate);

    if (
      thisMonthIso > todayIso ||
      (thisMonthIso === todayIso && input.lastExecutedDateKey !== todayIso)
    ) {
      return thisMonthIso;
    }

    const nextM = (m + 1) % 12;
    const nextY = m === 11 ? y + 1 : y;
    const maxNextMonth = getDaysInGregorianMonth(nextY, nextM);
    return toIsoDateKey(new Date(nextY, nextM, Math.min(anchorDay, maxNextMonth), 12, 0, 0, 0));
  }

  // yearly or festival_yearly fallback
  const y = referenceDate.getFullYear();
  const maxThisYear = getDaysInGregorianMonth(y, anchorMonth);
  const thisYearIso = toIsoDateKey(
    new Date(y, anchorMonth, Math.min(anchorDay, maxThisYear), 12, 0, 0, 0)
  );
  if (
    thisYearIso > todayIso ||
    (thisYearIso === todayIso && input.lastExecutedDateKey !== todayIso)
  ) {
    return thisYearIso;
  }
  const nextY = y + 1;
  const maxNextYear = getDaysInGregorianMonth(nextY, anchorMonth);
  return toIsoDateKey(
    new Date(nextY, anchorMonth, Math.min(anchorDay, maxNextYear), 12, 0, 0, 0)
  );
}

export interface AutonomousRuleEvaluation {
  ruleId: string;
  shouldExecute: boolean;
  decision: 'due' | 'not_due' | 'already_executed' | 'skipped_guardrail';
  reason: string;
  dateKey: string;
  idempotencyKey: string;
  grossCoins: number;
  creatorCreditedCoins: number;
  platformFeeCoins: number;
}

export function doesRuleMatchDate(
  rule: AutonomousGiftRule,
  evalDate: Date
): { matches: boolean; dateKey: string } {
  const dateKey = toIsoDateKey(evalDate);

  if (rule.triggerMode === 'bs_festival') {
    const fest = rule.festivalId
      ? NEPALI_FESTIVE_EVENTS.find((f) => f.id === rule.festivalId)
      : undefined;
    const targetBsMonth = rule.bsMonthIndex ?? fest?.bsMonthIndex;
    const targetBsDay = rule.bsDay ?? fest?.bsDay;
    if (targetBsMonth !== undefined && targetBsDay !== undefined) {
      const bs = convertAdToBs(evalDate);
      return {
        matches: bs.monthIndex === targetBsMonth && bs.day === targetBsDay,
        dateKey,
      };
    }
  }

  const anchor = parseIsoDateLocal(rule.targetDateIso);
  if (rule.recurrence === 'once') {
    return { matches: dateKey === rule.targetDateIso, dateKey };
  }

  if (rule.recurrence === 'monthly') {
    const maxDay = getDaysInGregorianMonth(evalDate.getFullYear(), evalDate.getMonth());
    const clampedDay = Math.min(anchor.getDate(), maxDay);
    return { matches: evalDate.getDate() === clampedDay, dateKey };
  }

  // yearly / creator_anniversary / festival_yearly
  const maxDay = getDaysInGregorianMonth(evalDate.getFullYear(), anchor.getMonth());
  const clampedDay = Math.min(anchor.getDate(), maxDay);
  return {
    matches: evalDate.getMonth() === anchor.getMonth() && evalDate.getDate() === clampedDay,
    dateKey,
  };
}

export function evaluateAutonomousRuleForDate(
  rule: AutonomousGiftRule,
  params: {
    now: Date;
    coinBalance: number;
    todayAutoSpentCoins: number;
    myUsername: string;
    blockedCreatorUsernames: Set<string>;
    executedIdempotencyKeys: Set<string>;
    ignoreTimeWindow?: boolean;
  }
): AutonomousRuleEvaluation {
  const {
    now,
    coinBalance,
    todayAutoSpentCoins,
    myUsername,
    blockedCreatorUsernames,
    executedIdempotencyKeys,
    ignoreTimeWindow = false,
  } = params;

  const dateKey = toIsoDateKey(now);
  const idempotencyKey = `${rule.id}:${dateKey}`;
  const giftFromCatalog: GiftItem | undefined = GIFT_CATALOG.find((g) => g.id === rule.giftId);
  const unitCost = giftFromCatalog?.coinCost ?? rule.unitCoinCost;
  const qty = Math.max(1, Math.min(99, Math.round(rule.quantity)));
  const grossCoins = unitCost * qty;
  const split = computeGiftCoinSplit(grossCoins);

  if (rule.status !== 'active') {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'not_due',
      reason: `Rule is ${rule.status}.`,
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  const { matches } = doesRuleMatchDate(rule, now);
  if (!matches) {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'not_due',
      reason: `Next scheduled trigger is ${rule.nextTriggerDateIso}.`,
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  if (!ignoreTimeWindow && getTimeHHmm(now) < rule.sendTimeLocal) {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'not_due',
      reason: `Scheduled for ${rule.sendTimeLocal} NST today.`,
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  if (
    rule.lastExecutedDateKey === dateKey ||
    executedIdempotencyKeys.has(idempotencyKey)
  ) {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'already_executed',
      reason: `Already dispatched for ${dateKey} (idempotent lock).`,
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  const cleanRecipient = rule.recipientUsername.trim().toLowerCase().replace(/^@/, '');
  if (cleanRecipient === myUsername.trim().toLowerCase()) {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'skipped_guardrail',
      reason: 'Self-gifting blocked by autonomous safety policy.',
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  if (rule.guardrails.skipIfBlocked && blockedCreatorUsernames.has(cleanRecipient)) {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'skipped_guardrail',
      reason: `Recipient @${cleanRecipient} is blocked.`,
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  if (coinBalance - grossCoins < rule.guardrails.minReserveCoins) {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'skipped_guardrail',
      reason: `Protected reserve floor (${rule.guardrails.minReserveCoins} coins) would be breached.`,
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  if (todayAutoSpentCoins + grossCoins > rule.guardrails.maxDailySpendCoins) {
    return {
      ruleId: rule.id,
      shouldExecute: false,
      decision: 'skipped_guardrail',
      reason: `Daily autonomous spend cap (${rule.guardrails.maxDailySpendCoins} coins) exceeded.`,
      dateKey,
      idempotencyKey,
      grossCoins,
      creatorCreditedCoins: split.receiverCreditCoins,
      platformFeeCoins: split.platformFeeCoins,
    };
  }

  return {
    ruleId: rule.id,
    shouldExecute: true,
    decision: 'due',
    reason: 'Date, time, and wallet guardrails satisfied.',
    dateKey,
    idempotencyKey,
    grossCoins,
    creatorCreditedCoins: split.receiverCreditCoins,
    platformFeeCoins: split.platformFeeCoins,
  };
}

export function computeDailyAutoSpentCoins(
  logs: AutonomousGiftExecutionLog[],
  dateKey: string
): number {
  return logs
    .filter((l) => l.status === 'executed' && l.scheduledDateKey === dateKey)
    .reduce((sum, l) => sum + l.coinsDebited, 0);
}

export function formatRuleDateMeta(
  rule: AutonomousGiftRule,
  isNe: boolean
): string {
  const triggerDate = parseIsoDateLocal(rule.nextTriggerDateIso);
  const bs = convertAdToBs(triggerDate);
  if (isNe) {
    return `${toNepaliDigits(bs.day)} ${bs.monthNameNe} ${toNepaliDigits(bs.year)} वि.सं. · ${rule.nextTriggerDateIso} · ${rule.sendTimeLocal} NST`;
  }
  return `${rule.nextTriggerDateIso} (${bs.day} ${bs.monthNameEn} ${bs.year} BS) · ${rule.sendTimeLocal} NST`;
}

export function createDefaultSeedAutoGiftRules(
  referenceDate: Date = new Date()
): AutonomousGiftRule[] {
  const now = referenceDate.getTime();
  const upcomingFestivals = getUpcomingNepaliFestivals(referenceDate);
  const nextFest = upcomingFestivals[0] ?? NEPALI_FESTIVE_EVENTS[0];
  const dashainFest =
    upcomingFestivals.find((f) => f.id === 'dashain') ?? upcomingFestivals[0];

  const sita = SEED_CREATORS[0];
  const sarangi = SEED_CREATORS[2] ?? SEED_CREATORS[0];
  const momo = SEED_CREATORS[1] ?? SEED_CREATORS[0];

  const selRoti = GIFT_CATALOG.find((g) => g.id === 'g_selroti') ?? GIFT_CATALOG[0];
  const sarangiGift = GIFT_CATALOG.find((g) => g.id === 'g_sarangi') ?? GIFT_CATALOG[0];
  const chiyaGift = GIFT_CATALOG.find((g) => g.id === 'g_chiya') ?? GIFT_CATALOG[0];

  const nextFestIso = findNextAdDateForBsDay(
    nextFest.bsMonthIndex,
    nextFest.bsDay,
    referenceDate,
    true
  );
  const dashainIso = findNextAdDateForBsDay(
    dashainFest.bsMonthIndex,
    dashainFest.bsDay,
    referenceDate,
    true
  );

  const tomorrowDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 1,
    12,
    0,
    0,
    0
  );
  const tomorrowIso = toIsoDateKey(tomorrowDate);

  return [
    {
      id: 'auto_rule_fest_1',
      title: `${nextFest.nameEn.split(' (')[0]} Auto-Blessing`,
      recipientCreatorId: sita.id,
      recipientName: sita.displayName,
      recipientUsername: sita.username,
      recipientGender: sita.gender,
      giftId: selRoti.id,
      giftName: selRoti.name,
      giftEmoji: selRoti.emoji,
      giftCategory: selRoti.category,
      unitCoinCost: selRoti.coinCost,
      quantity: 2,
      triggerMode: 'bs_festival',
      recurrence: 'festival_yearly',
      targetDateIso: nextFestIso,
      bsMonthIndex: nextFest.bsMonthIndex,
      bsDay: nextFest.bsDay,
      festivalId: nextFest.id,
      sendTimeLocal: '08:30',
      timezone: 'Asia/Kathmandu',
      note: nextFest.greetingEn,
      guardrails: { ...DEFAULT_AUTONOMOUS_GUARDRAILS, minReserveCoins: 200 },
      status: 'active',
      nextTriggerDateIso: nextFestIso,
      lastExecutedDateKey: null,
      lastExecutedAt: null,
      executionCount: 0,
      totalCoinsSpent: 0,
      createdAt: now - 86_400_000 * 3,
      updatedAt: now - 86_400_000 * 3,
    },
    {
      id: 'auto_rule_monthly_2',
      title: 'Monthly Sarangi Studio Patron',
      recipientCreatorId: sarangi.id,
      recipientName: sarangi.displayName,
      recipientUsername: sarangi.username,
      recipientGender: sarangi.gender,
      giftId: sarangiGift.id,
      giftName: sarangiGift.name,
      giftEmoji: sarangiGift.emoji,
      giftCategory: sarangiGift.category,
      unitCoinCost: sarangiGift.coinCost,
      quantity: 1,
      triggerMode: 'recurring_day',
      recurrence: 'monthly',
      targetDateIso: tomorrowIso,
      sendTimeLocal: '19:00',
      timezone: 'Asia/Kathmandu',
      note: 'Keep the Himalayan Sarangi sessions alive!',
      guardrails: { ...DEFAULT_AUTONOMOUS_GUARDRAILS, minReserveCoins: 300 },
      status: 'active',
      nextTriggerDateIso: tomorrowIso,
      lastExecutedDateKey: null,
      lastExecutedAt: null,
      executionCount: 1,
      totalCoinsSpent: sarangiGift.coinCost,
      createdAt: now - 86_400_000 * 14,
      updatedAt: now - 86_400_000 * 2,
    },
    {
      id: 'auto_rule_dashain_3',
      title: 'Dashain Tika Celebration Gift',
      recipientCreatorId: momo.id,
      recipientName: momo.displayName,
      recipientUsername: momo.username,
      recipientGender: momo.gender,
      giftId: chiyaGift.id,
      giftName: chiyaGift.name,
      giftEmoji: chiyaGift.emoji,
      giftCategory: chiyaGift.category,
      unitCoinCost: chiyaGift.coinCost,
      quantity: 5,
      triggerMode: 'bs_festival',
      recurrence: 'festival_yearly',
      targetDateIso: dashainIso,
      bsMonthIndex: dashainFest.bsMonthIndex,
      bsDay: dashainFest.bsDay,
      festivalId: dashainFest.id,
      sendTimeLocal: '09:00',
      timezone: 'Asia/Kathmandu',
      note: 'Shubha Bijaya Dashami! Warm chiya cheers.',
      guardrails: { ...DEFAULT_AUTONOMOUS_GUARDRAILS },
      status: 'paused',
      nextTriggerDateIso: dashainIso,
      lastExecutedDateKey: null,
      lastExecutedAt: null,
      executionCount: 0,
      totalCoinsSpent: 0,
      createdAt: now - 86_400_000 * 7,
      updatedAt: now - 86_400_000 * 7,
    },
  ];
}

// ============================================================================
// Server API Integration Helpers (/api/autonomous-gifts/*)
// ============================================================================

export async function syncAutonomousRulesToServer(
  rules: AutonomousGiftRule[]
): Promise<boolean> {
  try {
    const res = await fetch('/api/autonomous-gifts/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rules }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function evaluateAutonomousGiftsOnServer(payload: {
  rules: AutonomousGiftRule[];
  evaluationDateIso: string;
  evaluationTimeHHmm: string;
  coinBalance: number;
  todayAutoSpentCoins: number;
  myUsername: string;
  blockedUsernames: string[];
  executedIdempotencyKeys: string[];
  ignoreTimeWindow?: boolean;
}): Promise<{
  ok: boolean;
  evaluations?: AutonomousRuleEvaluation[];
}> {
  try {
    const res = await fetch('/api/autonomous-gifts/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { evaluations?: AutonomousRuleEvaluation[] };
    return { ok: true, evaluations: data.evaluations };
  } catch {
    return { ok: false };
  }
}
