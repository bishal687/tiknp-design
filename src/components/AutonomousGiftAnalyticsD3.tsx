import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  BarChart3,
  Calendar,
  CheckCircle2,
  Coins,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useTikNp } from '../context/TikNpContext';
import { festivalGiftEngine } from '../engine/FestivalGiftEngine';
import { GIFT_CATALOG } from '../data/seedData';
import {
  AutonomousDeliverySeriesPoint,
  giftScheduler,
} from '../services/giftScheduler';
import { AutonomousGiftLogStatus, AutonomousGiftTriggerMode } from '../types/tiknp';
import { formatT, useTikNpI18n } from '../i18n/translations';
import { CreatorAvatar, TikNpEmptyState } from './CommonComponents';

interface FestivalSenderLeaderboardRow {
  username: string;
  displayName: string;
  genreKey?: string;
  giftsSentCount: number;
  coinsSettled: number;
  topGiftEmoji: string;
  isSelf: boolean;
}

export const AutonomousGiftAnalyticsD3: React.FC<{
  onOpenSmartScheduling?: () => void;
}> = ({ onOpenSmartScheduling }) => {
  const { state, preferences } = useTikNp();
  const { t, isNe } = useTikNpI18n();

  const [timeframeDays, setTimeframeDays] = useState<14 | 30 | 'all'>(14);
  const [directionFilter, setDirectionFilter] = useState<
    'all' | 'dispatched' | 'received'
  >('all');
  const [hoveredDateKey, setHoveredDateKey] = useState<string | null>(null);
  const [festPeriodScope, setFestPeriodScope] = useState<'active' | 'all'>('active');

  const activeFestivalMatch = useMemo(
    () => festivalGiftEngine.detectActiveFestivalForDate(new Date()),
    []
  );
  const calendarFestivals = useMemo(
    () => festivalGiftEngine.getFestivalsWithGiftDefinitions(new Date()),
    []
  );
  const featuredFestivalEntry = useMemo(
    () =>
      activeFestivalMatch
        ? calendarFestivals.find(
            (e) => e.festival.id === activeFestivalMatch.festival.id
          ) ?? calendarFestivals[0]
        : calendarFestivals[0],
    [activeFestivalMatch, calendarFestivals]
  );

  const report = useMemo(
    () =>
      giftScheduler.computeAutonomousGiftAnalytics({
        rules: state.autonomousGiftRules,
        logs: state.autonomousGiftLogs,
        creators: state.creators,
        giftHistory: state.giftHistory,
        conversations: state.conversations,
        timeframeDays,
        directionFilter,
      }),
    [
      state.autonomousGiftRules,
      state.autonomousGiftLogs,
      state.creators,
      state.giftHistory,
      state.conversations,
      timeframeDays,
      directionFilter,
    ]
  );

  const festivalLeaderboard = useMemo<FestivalSenderLeaderboardRow[]>(() => {
    const activeFestId = featuredFestivalEntry?.festival.id ?? 'dashain';
    const festGiftIds = new Set(
      featuredFestivalEntry?.definition.featuredGiftIds ?? []
    );
    const festGiftNames = new Set(
      GIFT_CATALOG.filter((g) => festGiftIds.has(g.id)).map((g) =>
        g.name.toLowerCase()
      )
    );
    const creatorByUsername = new Map(
      state.creators.map((c) => [c.username.trim().toLowerCase(), c])
    );

    const senderMap = new Map<string, FestivalSenderLeaderboardRow>();
    const addContribution = (params: {
      username: string;
      displayName: string;
      quantity: number;
      coins: number;
      emoji: string;
      isSelf: boolean;
    }) => {
      const key = params.username.trim().toLowerCase();
      if (!key) return;
      const existing = senderMap.get(key);
      const matchedCreator = creatorByUsername.get(key);
      if (existing) {
        existing.giftsSentCount += Math.max(1, params.quantity);
        existing.coinsSettled += Math.max(0, params.coins);
        if (!existing.topGiftEmoji && params.emoji) {
          existing.topGiftEmoji = params.emoji;
        }
      } else {
        senderMap.set(key, {
          username: params.username,
          displayName: matchedCreator?.displayName ?? params.displayName,
          genreKey: matchedCreator?.genreKey,
          giftsSentCount: Math.max(1, params.quantity),
          coinsSettled: Math.max(0, params.coins),
          topGiftEmoji: params.emoji || '🎁',
          isSelf: params.isSelf,
        });
      }
    };

    const festLogs = state.autonomousGiftLogs.filter((log) => {
      if (log.status !== 'processed') return false;
      if (festPeriodScope === 'all') {
        return log.triggerMode === 'bs_festival' || Boolean(log.festivalId);
      }
      if (log.festivalId) return log.festivalId === activeFestId;
      return log.triggerMode === 'bs_festival';
    });

    for (const log of festLogs) {
      if (log.direction === 'dispatched') {
        addContribution({
          username: preferences.myUsername,
          displayName: preferences.myDisplayName,
          quantity: log.quantity,
          coins: log.coinCost,
          emoji: log.giftEmoji,
          isSelf: true,
        });
      } else {
        addContribution({
          username: log.peerUsername,
          displayName: log.peerDisplayName,
          quantity: log.quantity,
          coins: log.coinCost,
          emoji: log.giftEmoji,
          isSelf: false,
        });
      }
    }

    // Include festival-associated giftHistory dispatches/receipts so the active window
    // leaderboard compares community festival senders alongside autonomous logs
    for (const gh of state.giftHistory) {
      const cleanName = gh.giftName.replace(/\s*×\d+$/, '').trim().toLowerCase();
      const matchesFest =
        festPeriodScope === 'all'
          ? gh.giftCategory === 'Culture & Music' || festGiftNames.has(cleanName)
          : festGiftNames.has(cleanName);
      if (!matchesFest) continue;

      if (gh.direction === 'sent') {
        addContribution({
          username: preferences.myUsername,
          displayName: preferences.myDisplayName,
          quantity: 1,
          coins: gh.coinCost,
          emoji: gh.giftEmoji,
          isSelf: true,
        });
      } else {
        const matchedCreator = creatorByUsername.get(
          gh.peerUsername.trim().toLowerCase()
        );
        addContribution({
          username: gh.peerUsername,
          displayName: matchedCreator?.displayName ?? gh.peerUsername,
          quantity: 1,
          coins: gh.coinCost,
          emoji: gh.giftEmoji,
          isSelf: false,
        });
      }
    }

    return Array.from(senderMap.values())
      .sort(
        (a, b) =>
          b.giftsSentCount - a.giftsSentCount || b.coinsSettled - a.coinsSettled
      )
      .slice(0, 6);
  }, [
    featuredFestivalEntry,
    festPeriodScope,
    preferences.myDisplayName,
    preferences.myUsername,
    state.autonomousGiftLogs,
    state.creators,
    state.giftHistory,
  ]);

  const lineSvgRef = useRef<SVGSVGElement | null>(null);
  const donutSvgRef = useRef<SVGSVGElement | null>(null);
  const festivalLeaderboardSvgRef = useRef<SVGSVGElement | null>(null);

  const activeHoverPoint = useMemo<AutonomousDeliverySeriesPoint | null>(() => {
    if (report.deliverySeries.length === 0) return null;
    if (hoveredDateKey) {
      const found = report.deliverySeries.find((p) => p.dateKey === hoveredDateKey);
      if (found) return found;
    }
    const lastExecuted = [...report.deliverySeries]
      .reverse()
      .find((p) => p.successRatePct !== null);
    return lastExecuted ?? report.deliverySeries[report.deliverySeries.length - 1];
  }, [hoveredDateKey, report.deliverySeries]);

  const statusLabel = (status: AutonomousGiftLogStatus): string => {
    switch (status) {
      case 'processed':
        return t.autoGiftStatusProcessed;
      case 'pending':
        return t.autoGiftStatusPending;
      case 'skipped_guardrail':
        return t.autoGiftStatusSkipped;
      case 'failed':
        return t.autoGiftStatusFailed;
    }
  };

  const triggerLabel = (mode: AutonomousGiftTriggerMode): string => {
    switch (mode) {
      case 'bs_festival':
        return t.autoAnalyticsTrigFestival;
      case 'recurring_day':
        return t.autoAnalyticsTrigRecurring;
      case 'gregorian_date':
        return t.autoAnalyticsTrigBirthday;
      case 'creator_anniversary':
        return t.autoAnalyticsTrigAnniversary;
    }
  };

  // Primary D3 Visualization: Delivery Success Rate (%) Over Time + Daily Dispatch Volume Bars
  useEffect(() => {
    const svgEl = lineSvgRef.current;
    if (!svgEl) return;

    const series = report.deliverySeries;
    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    if (series.length === 0) return;

    const width = 680;
    const height = 255;
    const margin = { top: 20, right: 42, bottom: 34, left: 46 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const defs = svg.append('defs');
    const areaGrad = defs
      .append('linearGradient')
      .attr('id', 'autoSuccessGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    areaGrad
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#25F4EE')
      .attr('stop-opacity', 0.38);
    areaGrad
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#25F4EE')
      .attr('stop-opacity', 0.02);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xBand = d3
      .scaleBand<string>()
      .domain(series.map((d) => d.dateKey))
      .range([0, innerW])
      .padding(0.32);

    const xCenter = (dateKey: string) =>
      (xBand(dateKey) ?? 0) + xBand.bandwidth() / 2;

    const yRate = d3.scaleLinear().domain([0, 100]).range([innerH, 0]);
    const maxVolume = Math.max(
      2,
      d3.max(series, (d) => d.attemptedCount + d.pendingCount) ?? 2
    );
    const yVol = d3.scaleLinear().domain([0, maxVolume * 2.2]).range([innerH, 0]);

    // Horizontal grid lines (0%, 25%, 50%, 75%, 100%)
    g.append('g')
      .selectAll('line.grid')
      .data([0, 25, 50, 75, 100])
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => yRate(d))
      .attr('y2', (d) => yRate(d))
      .attr('stroke', 'currentColor')
      .attr('stroke-opacity', 0.1)
      .attr('stroke-dasharray', '3,3');

    // 90% Target SLA reference line
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', yRate(90))
      .attr('y2', yRate(90))
      .attr('stroke', '#22C55E')
      .attr('stroke-opacity', 0.55)
      .attr('stroke-width', 1.25)
      .attr('stroke-dasharray', '5,4');

    g.append('text')
      .attr('x', innerW - 4)
      .attr('y', yRate(90) - 5)
      .attr('text-anchor', 'end')
      .attr('fill', '#22C55E')
      .attr('font-size', '9.5px')
      .attr('font-weight', '700')
      .text('90% SLA');

    // Daily Volume Bars (Delivered + Skipped/Failed + Pending)
    const barWidth = Math.min(24, Math.max(8, xBand.bandwidth()));
    series.forEach((d) => {
      const cx = xCenter(d.dateKey);
      const bx = cx - barWidth / 2;

      if (d.processedCount > 0) {
        g.append('rect')
          .attr('x', bx)
          .attr('y', yVol(d.processedCount))
          .attr('width', barWidth)
          .attr('height', Math.max(2, innerH - yVol(d.processedCount)))
          .attr('rx', 3)
          .attr('fill', '#22C55E')
          .attr('fill-opacity', 0.25);
      }
      const issues = d.skippedCount + d.failedCount;
      if (issues > 0) {
        const yTop = yVol(d.processedCount + issues);
        const yBot = yVol(d.processedCount);
        g.append('rect')
          .attr('x', bx)
          .attr('y', yTop)
          .attr('width', barWidth)
          .attr('height', Math.max(2, yBot - yTop))
          .attr('rx', 3)
          .attr('fill', '#F23868')
          .attr('fill-opacity', 0.42);
      }
      if (d.pendingCount > 0 && d.attemptedCount === 0) {
        g.append('rect')
          .attr('x', bx)
          .attr('y', yVol(d.pendingCount))
          .attr('width', barWidth)
          .attr('height', Math.max(2, innerH - yVol(d.pendingCount)))
          .attr('rx', 3)
          .attr('fill', '#9B5DE5')
          .attr('fill-opacity', 0.35);
      }
    });

    // Success Rate Area & Line across dates with executed attempts
    const executedPoints = series.filter((d) => d.successRatePct !== null);
    if (executedPoints.length > 0) {
      const areaGen = d3
        .area<AutonomousDeliverySeriesPoint>()
        .x((d) => xCenter(d.dateKey))
        .y0(innerH)
        .y1((d) => yRate(d.successRatePct ?? 100))
        .curve(d3.curveMonotoneX);

      const lineGen = d3
        .line<AutonomousDeliverySeriesPoint>()
        .x((d) => xCenter(d.dateKey))
        .y((d) => yRate(d.successRatePct ?? 100))
        .curve(d3.curveMonotoneX);

      const cumLineGen = d3
        .line<AutonomousDeliverySeriesPoint>()
        .x((d) => xCenter(d.dateKey))
        .y((d) => yRate(d.cumulativeSuccessRatePct))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(executedPoints)
        .attr('fill', 'url(#autoSuccessGrad)')
        .attr('d', areaGen);

      // Cumulative rolling success rate dashed trendline
      g.append('path')
        .datum(executedPoints)
        .attr('fill', 'none')
        .attr('stroke', '#FFD166')
        .attr('stroke-width', 1.75)
        .attr('stroke-dasharray', '4,3')
        .attr('d', cumLineGen);

      // Daily delivery success rate line
      g.append('path')
        .datum(executedPoints)
        .attr('fill', 'none')
        .attr('stroke', '#25F4EE')
        .attr('stroke-width', 2.6)
        .attr('d', lineGen);

      // Data nodes
      g.selectAll('circle.rate-dot')
        .data(executedPoints)
        .join('circle')
        .attr('class', 'rate-dot')
        .attr('cx', (d) => xCenter(d.dateKey))
        .attr('cy', (d) => yRate(d.successRatePct ?? 100))
        .attr('r', (d) => (d.dateKey === activeHoverPoint?.dateKey ? 6 : 4.2))
        .attr('fill', (d) =>
          (d.successRatePct ?? 100) < 90 ? '#F23868' : '#25F4EE'
        )
        .attr('stroke', '#090612')
        .attr('stroke-width', 1.8);
    }

    // Active hover vertical guide line
    if (activeHoverPoint) {
      const hx = xCenter(activeHoverPoint.dateKey);
      g.append('line')
        .attr('x1', hx)
        .attr('x2', hx)
        .attr('y1', 0)
        .attr('y2', innerH)
        .attr('stroke', '#FFFFFF')
        .attr('stroke-opacity', 0.28)
        .attr('stroke-width', 1);
    }

    // Axes
    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(
        d3
          .axisBottom(xBand)
          .tickSize(0)
          .tickFormat((key) => {
            const match = series.find((s) => s.dateKey === key);
            if (!match) return key;
            return isNe ? match.shortLabelNe : match.shortLabelEn;
          })
      )
      .call((axis) =>
        axis
          .select('.domain')
          .attr('stroke', 'currentColor')
          .attr('stroke-opacity', 0.2)
      )
      .selectAll('text')
      .attr('fill', 'currentColor')
      .attr('font-size', '10px')
      .attr('dy', '12px');

    g.append('g')
      .call(
        d3
          .axisLeft(yRate)
          .tickValues([0, 25, 50, 75, 100])
          .tickFormat((val) => `${val}%`)
      )
      .call((axis) => axis.select('.domain').remove())
      .selectAll('text')
      .attr('fill', 'currentColor')
      .attr('font-size', '10px');

    g.append('g')
      .attr('transform', `translate(${innerW},0)`)
      .call(d3.axisRight(yVol).ticks(3).tickFormat((val) => `${val}`))
      .call((axis) => axis.select('.domain').remove())
      .selectAll('text')
      .attr('fill', 'currentColor')
      .attr('fill-opacity', 0.65)
      .attr('font-size', '9.5px');

    // Interactive invisible hover columns for zero-latency inspection
    g.selectAll('rect.hover-col')
      .data(series)
      .join('rect')
      .attr('class', 'hover-col')
      .attr('x', (d) => (xBand(d.dateKey) ?? 0) - 4)
      .attr('y', 0)
      .attr('width', xBand.bandwidth() + 8)
      .attr('height', innerH)
      .attr('fill', 'transparent')
      .style('cursor', 'pointer')
      .on('mouseenter', (_ev, d) => setHoveredDateKey(d.dateKey))
      .on('click', (_ev, d) => setHoveredDateKey(d.dateKey));
  }, [activeHoverPoint?.dateKey, isNe, report.deliverySeries]);

  // Secondary D3 Visualization: Delivery Outcome Donut Chart
  useEffect(() => {
    const svgEl = donutSvgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const size = 180;
    const radius = size / 2 - 10;
    const g = svg
      .append('g')
      .attr('transform', `translate(${size / 2},${size / 2})`);

    const nonZero = report.statusDistribution.filter((s) => s.count > 0);
    const pieData =
      nonZero.length > 0
        ? nonZero
        : [{ status: 'processed' as const, count: 1, pct: 100, color: '#2D2248' }];

    const pie = d3
      .pie<(typeof pieData)[number]>()
      .value((d) => d.count)
      .sort(null);

    const arc = d3
      .arc<d3.PieArcDatum<(typeof pieData)[number]>>()
      .innerRadius(radius * 0.6)
      .outerRadius(radius)
      .cornerRadius(5)
      .padAngle(0.03);

    g.selectAll('path')
      .data(pie(pieData))
      .join('path')
      .attr('d', arc)
      .attr('fill', (d) => d.data.color)
      .attr('stroke', 'rgba(9,6,18,0.6)')
      .attr('stroke-width', 1.2);

    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.12em')
      .attr('fill', 'currentColor')
      .attr('font-size', '18px')
      .attr('font-weight', '800')
      .text(`${report.deliverySuccessRatePct}%`);

    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.3em')
      .attr('fill', '#25F4EE')
      .attr('font-size', '9.5px')
      .attr('font-weight', '700')
      .text(t.autoAnalyticsSuccessShort);
  }, [report.deliverySuccessRatePct, report.statusDistribution, t.autoAnalyticsSuccessShort]);

  // Tertiary D3 Visualization: Festival Gifting Leaderboard Horizontal Bar Chart
  useEffect(() => {
    const svgEl = festivalLeaderboardSvgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    if (festivalLeaderboard.length === 0) return;

    const rowHeight = 32;
    const margin = { top: 10, right: 108, bottom: 20, left: 132 };
    const width = 620;
    const height = Math.max(
      140,
      margin.top + margin.bottom + festivalLeaderboard.length * rowHeight
    );
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const accentHex =
      featuredFestivalEntry?.definition.auraColorHex ?? '#F23868';
    const defs = svg.append('defs');
    const barGrad = defs
      .append('linearGradient')
      .attr('id', 'festLeaderboardBarGrad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');
    barGrad.append('stop').attr('offset', '0%').attr('stop-color', accentHex);
    barGrad.append('stop').attr('offset', '100%').attr('stop-color', '#FFD166');

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const y = d3
      .scaleBand<string>()
      .domain(festivalLeaderboard.map((r) => r.username))
      .range([0, innerH])
      .padding(0.28);

    const maxCoins = Math.max(
      10,
      d3.max(festivalLeaderboard, (r) => r.coinsSettled) ?? 10
    );
    const x = d3.scaleLinear().domain([0, maxCoins]).range([0, innerW]);

    g.selectAll('line.fest-grid')
      .data(x.ticks(4))
      .join('line')
      .attr('x1', (d) => x(d))
      .attr('x2', (d) => x(d))
      .attr('y1', 0)
      .attr('y2', innerH)
      .attr('stroke', 'currentColor')
      .attr('stroke-opacity', 0.1)
      .attr('stroke-dasharray', '3,3');

    g.selectAll('rect.fest-bar')
      .data(festivalLeaderboard)
      .join('rect')
      .attr('class', 'fest-bar')
      .attr('x', 0)
      .attr('y', (d) => y(d.username) ?? 0)
      .attr('width', (d) => Math.max(8, x(d.coinsSettled)))
      .attr('height', y.bandwidth())
      .attr('rx', 6)
      .attr('fill', 'url(#festLeaderboardBarGrad)')
      .attr('fill-opacity', (_d, idx) => (idx === 0 ? 0.95 : 0.78));

    // Left username labels
    g.selectAll('text.fest-name')
      .data(festivalLeaderboard)
      .join('text')
      .attr('class', 'fest-name')
      .attr('x', -10)
      .attr('y', (d) => (y(d.username) ?? 0) + y.bandwidth() / 2 + 4)
      .attr('text-anchor', 'end')
      .attr('fill', 'currentColor')
      .attr('font-size', '11px')
      .attr('font-weight', (d) => (d.isSelf ? '800' : '600'))
      .text((d, idx) => `#${idx + 1} @${d.username.slice(0, 14)}`);

    // Right value labels (gifts sent + coins)
    g.selectAll('text.fest-val')
      .data(festivalLeaderboard)
      .join('text')
      .attr('class', 'fest-val')
      .attr('x', (d) => Math.max(8, x(d.coinsSettled)) + 8)
      .attr('y', (d) => (y(d.username) ?? 0) + y.bandwidth() / 2 + 4)
      .attr('text-anchor', 'start')
      .attr('fill', '#FFD166')
      .attr('font-size', '10.5px')
      .attr('font-weight', '700')
      .text(
        (d) => `${d.topGiftEmoji} ${d.giftsSentCount} · ${d.coinsSettled.toLocaleString()} 🪙`
      );
  }, [featuredFestivalEntry?.definition.auraColorHex, festivalLeaderboard]);

  return (
    <div className="space-y-5">
      {/* Header & Interactive Dashboard Filters */}
      <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#25F4EE]">
              <BarChart3 size={14} />
              <span>{t.autoAnalyticsEyebrow}</span>
            </div>
            <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              {t.autoAnalyticsTitle}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {t.autoAnalyticsSub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Timeframe Segmented Control */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
              {(
                [
                  { id: 14 as const, label: t.autoAnalyticsRange14d },
                  { id: 30 as const, label: t.autoAnalyticsRange30d },
                  { id: 'all' as const, label: t.autoAnalyticsRangeAll },
                ] as const
              ).map((tf) => (
                <button
                  key={String(tf.id)}
                  type="button"
                  onClick={() => {
                    setTimeframeDays(tf.id);
                    setHoveredDateKey(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    timeframeDays === tf.id
                      ? 'bg-[#25F4EE] text-[#090612]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            {/* Direction Segmented Control */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
              {(
                [
                  { id: 'all' as const, label: t.all },
                  { id: 'dispatched' as const, label: t.autoGiftDirDispatched },
                  { id: 'received' as const, label: t.autoGiftDirReceived },
                ] as const
              ).map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  onClick={() => {
                    setDirectionFilter(dir.id);
                    setHoveredDateKey(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    directionFilter === dir.id
                      ? 'bg-gradient-to-r from-[#F23868] to-[#9B5DE5] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4-Column KPI Strip (Tabular Numerals, Hairline Surface) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#22C55E]">
              <CheckCircle2 size={13} />
              <span>{t.autoAnalyticsKpiSuccess}</span>
            </div>
            <div className="font-display font-mono-num tabular-nums text-2xl font-extrabold text-[var(--text-primary)]">
              {report.deliverySuccessRatePct}%
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono-num tabular-nums">
              {formatT(t.autoAnalyticsKpiSuccessSub, {
                delivered: report.deliveredCount,
                attempts: report.totalAttempts,
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FFD166]">
              <Coins size={13} />
              <span>{t.autoAnalyticsKpiCoins}</span>
            </div>
            <div className="font-display font-mono-num tabular-nums text-2xl font-extrabold text-[#FFD166]">
              {preferences.hideBalance
                ? '••••'
                : `${report.totalCoinsSettled.toLocaleString()} 🪙`}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono-num tabular-nums">
              {formatT(t.autoAnalyticsKpiCoinsSub, {
                credits: preferences.hideBalance
                  ? '•••'
                  : report.totalCreatorCredits.toLocaleString(),
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#25F4EE]">
              <TrendingUp size={13} />
              <span>{t.autoAnalyticsKpiEngagement}</span>
            </div>
            <div className="font-display font-mono-num tabular-nums text-2xl font-extrabold text-[#25F4EE]">
              {report.reciprocalEngagementRatePct}%
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono-num tabular-nums">
              {formatT(t.autoAnalyticsKpiEngagementSub, {
                engaged: report.engagedRecipientsCount,
                total: report.totalRecipientsCount,
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-color)] space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9B5DE5]">
              <ShieldCheck size={13} />
              <span>{t.autoAnalyticsKpiActiveRules}</span>
            </div>
            <div className="font-display font-mono-num tabular-nums text-2xl font-extrabold text-[var(--text-primary)]">
              {report.activeRulesCount}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-mono-num tabular-nums">
              {formatT(t.autoAnalyticsKpiActiveRulesSub, {
                queued: report.pendingCount,
                saved: report.guardrailsSavedCount,
              })}
            </div>
          </div>
        </div>
      </section>

      {report.deliverySeries.length === 0 ? (
        <TikNpEmptyState
          title={t.autoAnalyticsEmptyTitle}
          subtitle={t.autoAnalyticsEmptySub}
          actionLabel={t.autoAnalyticsResetFilters}
          onAction={() => {
            setTimeframeDays('all');
            setDirectionFilter('all');
          }}
        />
      ) : (
        <>
          {/* Primary D3 Time-Series Chart: Delivery Success Rates Over Time */}
          <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Activity size={16} className="text-[#25F4EE]" />
                  <span>{t.autoAnalyticsChartTitle}</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.autoAnalyticsChartSub}
                </p>
              </div>

              {/* Clean Legend */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#25F4EE]" />
                  <span>{t.autoAnalyticsLegendDaily}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-[#FFD166]" />
                  <span>{t.autoAnalyticsLegendRolling}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]/40" />
                  <span>{t.autoGiftStatusProcessed}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#F23868]/50" />
                  <span>{t.autoAnalyticsLegendSkippedFailed}</span>
                </span>
              </div>
            </div>

            {/* Interactive Hovered Date Readout Bar */}
            {activeHoverPoint && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)] text-xs">
                <div className="font-semibold text-[var(--text-primary)]">
                  {activeHoverPoint.dateKey} ·{' '}
                  <span className="text-[var(--text-secondary)]">
                    {isNe ? activeHoverPoint.bsShortNe : activeHoverPoint.bsShortEn}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-mono-num tabular-nums text-[11px]">
                  <span className="font-bold text-[#25F4EE]">
                    {t.autoAnalyticsTooltipRate}:{' '}
                    {activeHoverPoint.successRatePct !== null
                      ? `${activeHoverPoint.successRatePct}%`
                      : t.autoGiftStatusPending}
                  </span>
                  <span className="text-[#22C55E]">
                    {t.autoGiftStatusProcessed}: {activeHoverPoint.processedCount}
                  </span>
                  <span className="text-[#FFD166]">
                    {t.autoGiftStatusSkipped}: {activeHoverPoint.skippedCount}
                  </span>
                  <span className="text-[#F23868]">
                    {t.autoGiftStatusFailed}: {activeHoverPoint.failedCount}
                  </span>
                  <span className="text-[var(--text-primary)] font-bold">
                    {activeHoverPoint.coinsSettled.toLocaleString()} 🪙
                  </span>
                </div>
              </div>
            )}

            <div className="w-full overflow-x-auto no-scrollbar text-[var(--text-secondary)]">
              <svg
                ref={lineSvgRef}
                viewBox="0 0 680 255"
                className="w-full min-w-[480px] h-64 overflow-visible"
                role="img"
                aria-label={t.autoAnalyticsChartTitle}
              />
            </div>
          </section>

          {/* Secondary Split: D3 Outcome Distribution + Engagement by Trigger Mode */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Outcome Donut */}
            <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {t.autoAnalyticsOutcomeTitle}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {t.autoAnalyticsOutcomeSub}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <svg
                  ref={donutSvgRef}
                  viewBox="0 0 180 180"
                  className="w-40 h-40 shrink-0 text-[var(--text-primary)]"
                  role="img"
                  aria-label={t.autoAnalyticsOutcomeTitle}
                />

                <div className="flex-1 w-full divide-y divide-[var(--border-color)]/60">
                  {report.statusDistribution.map((slice) => (
                    <div
                      key={slice.status}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span>{statusLabel(slice.status)}</span>
                      </span>
                      <span className="font-mono-num tabular-nums text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">
                          {slice.count}
                        </strong>{' '}
                        ({slice.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Engagement by Trigger Mode */}
            <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {t.autoAnalyticsTriggerTitle}
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {t.autoAnalyticsTriggerSub}
                  </p>
                </div>
                {onOpenSmartScheduling && (
                  <button
                    type="button"
                    onClick={onOpenSmartScheduling}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] hover:border-[#25F4EE] text-[11px] font-bold text-[#25F4EE] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Calendar size={11} />
                    <span>{t.catalogTabSmartScheduling}</span>
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {report.triggerBreakdown.map((item) => (
                  <div key={item.triggerMode} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {triggerLabel(item.triggerMode)}
                      </span>
                      <span className="font-mono-num tabular-nums text-[11px] text-[var(--text-secondary)] shrink-0">
                        {item.successRatePct}% · {item.coinsSettled.toLocaleString()} 🪙 ·{' '}
                        {formatT(t.autoAnalyticsCreatorsUnit, {
                          count: item.engagedCreatorsCount,
                        })}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-primary)] overflow-hidden border border-[var(--border-color)]/60">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#25F4EE] to-[#9B5DE5]"
                        style={{ width: `${Math.max(8, item.successRatePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* High-Density Creator Engagement Performance Table */}
          <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#FFD166]" />
                  <span>{t.autoAnalyticsLeaderboardTitle}</span>
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {t.autoAnalyticsLeaderboardSub}
                </p>
              </div>
              <span className="text-[11px] font-mono-num tabular-nums text-[var(--text-secondary)]">
                {formatT(t.autoAnalyticsActiveChatsMeta, {
                  chats: report.activeChatRecipientsCount,
                  total: report.totalRecipientsCount,
                })}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[11px] text-[var(--text-secondary)]">
                    <th className="py-2 pr-3 font-semibold">{t.autoAnalyticsColCreator}</th>
                    <th className="py-2 px-2 text-right font-semibold">{t.autoAnalyticsColDelivered}</th>
                    <th className="py-2 px-2 text-right font-semibold">{t.autoAnalyticsColRate}</th>
                    <th className="py-2 px-2 text-right font-semibold">{t.autoAnalyticsColCoins}</th>
                    <th className="py-2 pl-2 text-right font-semibold">{t.autoAnalyticsColEngagement}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]/60">
                  {report.creatorLeaderboard.map((row) => {
                    const engagementText = [
                      row.reciprocalGiftsCount > 0
                        ? formatT(t.autoAnalyticsSigReciprocal, {
                            count: row.reciprocalGiftsCount,
                          })
                        : null,
                      row.hasActiveChat ? t.autoAnalyticsSigChat : null,
                      row.isFollowing ? t.autoAnalyticsSigFollowing : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');

                    return (
                      <tr
                        key={row.username}
                        className="h-11 hover:bg-[var(--bg-primary)]/60 transition-colors"
                      >
                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CreatorAvatar
                              displayName={row.displayName}
                              size={28}
                              genreKey={row.genreKey}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-[var(--text-primary)] truncate">
                                {row.displayName}
                              </div>
                              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                                @{row.username}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num tabular-nums text-[var(--text-primary)]">
                          {row.deliveredCount}/{row.totalLogs}
                        </td>
                        <td
                          className={`py-2 px-2 text-right font-mono-num tabular-nums font-bold ${
                            row.successRatePct >= 90
                              ? 'text-[#22C55E]'
                              : row.successRatePct >= 70
                                ? 'text-[#FFD166]'
                                : 'text-[#F23868]'
                          }`}
                        >
                          {row.successRatePct}%
                        </td>
                        <td className="py-2 px-2 text-right font-mono-num tabular-nums font-bold text-[#FFD166]">
                          {row.totalCoins.toLocaleString()} 🪙
                        </td>
                        <td className="py-2 pl-2 text-right text-[11px] font-medium text-[#25F4EE] whitespace-nowrap">
                          {engagementText || t.autoAnalyticsSigScheduled}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Festival Gifting Leaderboard Widget (D3 Horizontal Bar Chart + Ranked Senders) */}
          <section className="rounded-3xl bg-[var(--bg-secondary)] border border-[var(--border-color)] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <h3 className="font-display text-sm sm:text-base font-extrabold text-[var(--text-primary)] flex items-center gap-2">
                  <Trophy
                    size={16}
                    style={{
                      color:
                        featuredFestivalEntry?.definition.auraColorHex ?? '#FFD166',
                    }}
                  />
                  <span>{t.autoAnalyticsFestBoardTitle}</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.autoAnalyticsFestBoardSub}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => setFestPeriodScope('active')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    festPeriodScope === 'active'
                      ? 'bg-[#FFD166] text-[#090612]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {formatT(t.autoAnalyticsFestPeriodActive, {
                    festival: featuredFestivalEntry
                      ? (isNe
                          ? featuredFestivalEntry.festival.nameNe
                          : featuredFestivalEntry.festival.nameEn
                        ).split(' (')[0]
                      : 'Dashain',
                  })}
                </button>
                <button
                  type="button"
                  onClick={() => setFestPeriodScope('all')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    festPeriodScope === 'all'
                      ? 'bg-[#25F4EE] text-[#090612]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.autoAnalyticsFestPeriodAll}
                </button>
              </div>
            </div>

            {festivalLeaderboard.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                {t.autoAnalyticsFestEmptyBoard}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                <div className="lg:col-span-7 w-full overflow-x-auto no-scrollbar text-[var(--text-secondary)]">
                  <svg
                    ref={festivalLeaderboardSvgRef}
                    viewBox="0 0 620 180"
                    className="w-full min-w-[440px] h-auto overflow-visible"
                    role="img"
                    aria-label={t.autoAnalyticsFestBoardTitle}
                  />
                </div>

                <div className="lg:col-span-5 divide-y divide-[var(--border-color)]/60">
                  {festivalLeaderboard.map((row, idx) => (
                    <div
                      key={row.username}
                      className="py-2.5 flex items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-6 text-center font-mono-num tabular-nums font-extrabold text-xs shrink-0"
                          style={{
                            color:
                              idx === 0
                                ? '#FFD166'
                                : idx === 1
                                  ? '#25F4EE'
                                  : 'var(--text-secondary)',
                          }}
                        >
                          #{idx + 1}
                        </span>
                        <CreatorAvatar
                          displayName={row.displayName}
                          size={28}
                          genreKey={row.genreKey}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--text-primary)] truncate">
                            {row.displayName}
                            {row.isSelf && (
                              <span className="ml-1.5 text-[10px] font-extrabold text-[#25F4EE]">
                                · {t.autoAnalyticsFestYourselfLabel}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            @{row.username} ·{' '}
                            {formatT(t.autoAnalyticsFestGiftsUnit, {
                              count: row.giftsSentCount,
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num tabular-nums font-extrabold text-[#FFD166] shrink-0">
                        {row.coinsSettled.toLocaleString()} 🪙
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
