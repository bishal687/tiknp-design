import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Activity, Search, TrendingUp } from 'lucide-react';
import { formatCompactCount, TRENDING_HASHTAGS } from '../data/seedData';
import { NepalTrendingTopicItem } from '../types/aiStudio';
import { useTikNpI18n } from '../i18n/translations';
import { TikNpCard } from './DesignSystem';

interface KeywordSeriesConfig {
  id: string;
  keyword: string;
  color: string;
  baseVolume: number;
  growthBias: number;
  phaseOffset: number;
}

interface DailyPoint {
  dayIndex: number;
  dateLabel: string;
  fullDateLabel: string;
  volume: number;
}

interface RenderedSeries extends KeywordSeriesConfig {
  points: DailyPoint[];
  latestVolume: number;
  pctChange: number;
}

const SERIES_PALETTE = ['#F23868', '#25F4EE', '#FFD166', '#9B5DE5', '#22C55E'];

const DEFAULT_NEPALI_KEYWORDS: KeywordSeriesConfig[] = [
  { id: 'kw_dashain', keyword: '#DashainVibes', color: '#F23868', baseVolume: 48200, growthBias: 1.42, phaseOffset: 0.4 },
  { id: 'kw_pokhara', keyword: '#PokharaDiaries', color: '#25F4EE', baseVolume: 41600, growthBias: 1.24, phaseOffset: 1.3 },
  { id: 'kw_momo', keyword: '#KathmanduMomo', color: '#FFD166', baseVolume: 36900, growthBias: 1.18, phaseOffset: 2.1 },
  { id: 'kw_sarangi', keyword: '#SarangiVibes', color: '#9B5DE5', baseVolume: 29400, growthBias: 1.31, phaseOffset: 3.0 },
  { id: 'kw_everest', keyword: '#EverestTrek', color: '#22C55E', baseVolume: 25100, growthBias: 1.12, phaseOffset: 0.9 },
];

function buildDailySearchVolumeSeries(
  configs: KeywordSeriesConfig[],
  days: 7 | 14
): RenderedSeries[] {
  const today = new Date();
  const dateSlots = Array.from({ length: days }, (_, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (days - 1 - idx));
    return {
      dayIndex: idx,
      dateLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      fullDateLabel: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    };
  });

  return configs.map((cfg) => {
    const points: DailyPoint[] = dateSlots.map((slot) => {
      const progress = slot.dayIndex / Math.max(1, days - 1);
      const trendCurve = 0.72 + progress * 0.46 * cfg.growthBias;
      const wave = Math.sin(slot.dayIndex * 0.85 + cfg.phaseOffset) * 0.14;
      const weekendPulse = slot.dayIndex % 7 === 5 || slot.dayIndex % 7 === 6 ? 0.12 : 0;
      const volume = Math.max(
        4500,
        Math.round(cfg.baseVolume * (trendCurve + wave + weekendPulse))
      );
      return {
        ...slot,
        volume,
      };
    });

    const first = points[0]?.volume ?? cfg.baseVolume;
    const last = points[points.length - 1]?.volume ?? cfg.baseVolume;
    const pctChange = first > 0 ? Math.round(((last - first) / first) * 100) : 0;

    return {
      ...cfg,
      points,
      latestVolume: last,
      pctChange,
    };
  });
}

export const DiscoverSearchTrendsD3: React.FC<{
  groundedTopics?: NepalTrendingTopicItem[];
  onSelectKeyword?: (keyword: string) => void;
}> = ({ groundedTopics, onSelectKeyword }) => {
  const { t } = useTikNpI18n();
  const [timeframe, setTimeframe] = useState<7 | 14>(7);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const keywordConfigs = useMemo<KeywordSeriesConfig[]>(() => {
    if (groundedTopics && groundedTopics.length >= 3) {
      return groundedTopics.slice(0, 5).map((topic, idx) => ({
        id: topic.id || `grounded_${idx}`,
        keyword: topic.hashtag.startsWith('#') ? topic.hashtag : `#${topic.hashtag}`,
        color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
        baseVolume: Math.max(18000, 52000 - idx * 6800),
        growthBias: Math.max(1.08, 1.46 - idx * 0.08),
        phaseOffset: idx * 0.95 + 0.35,
      }));
    }

    const fromCatalog = [...TRENDING_HASHTAGS]
      .sort((a, b) => b.viewsCount - a.viewsCount)
      .slice(0, 5);

    if (fromCatalog.length >= 4) {
      return fromCatalog.map((item, idx) => ({
        id: `tag_${item.tag}`,
        keyword: item.tag,
        color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
        baseVolume: Math.max(18000, Math.round(item.viewsCount / 55)),
        growthBias: Math.max(1.1, 1.42 - idx * 0.07),
        phaseOffset: idx * 0.9 + 0.4,
      }));
    }

    return DEFAULT_NEPALI_KEYWORDS;
  }, [groundedTopics]);

  const seriesList = useMemo(
    () => buildDailySearchVolumeSeries(keywordConfigs, timeframe),
    [keywordConfigs, timeframe]
  );

  const visibleSeries = useMemo(() => {
    if (!focusedId) return seriesList;
    const match = seriesList.find((s) => s.id === focusedId);
    return match ? [match] : seriesList;
  }, [focusedId, seriesList]);

  useEffect(() => {
    if (focusedId && !seriesList.some((s) => s.id === focusedId)) {
      setFocusedId(null);
    }
  }, [focusedId, seriesList]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || visibleSeries.length === 0) return;

    const width = 640;
    const height = 240;
    const margin = { top: 18, right: 18, bottom: 32, left: 52 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const firstPoints = visibleSeries[0].points;
    const allVolumes = visibleSeries.flatMap((s) => s.points.map((p) => p.volume));
    const maxVol = d3.max(allVolumes) ?? 60000;

    const defs = svg.append('defs');
    visibleSeries.forEach((s) => {
      const grad = defs
        .append('linearGradient')
        .attr('id', `tiknpTrendArea-${s.id.replace(/[^a-zA-Z0-9_-]/g, '')}`)
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%');
      grad.append('stop').attr('offset', '0%').attr('stop-color', s.color).attr('stop-opacity', 0.28);
      grad.append('stop').attr('offset', '100%').attr('stop-color', s.color).attr('stop-opacity', 0.01);
    });

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3
      .scalePoint<number>()
      .domain(firstPoints.map((p) => p.dayIndex))
      .range([0, innerW])
      .padding(0.15);

    const y = d3
      .scaleLinear()
      .domain([0, maxVol * 1.14])
      .nice()
      .range([innerH, 0]);

    // Horizontal grid lines
    g.append('g')
      .selectAll('line')
      .data(y.ticks(4))
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => y(d))
      .attr('y2', (d) => y(d))
      .attr('stroke', 'currentColor')
      .attr('stroke-opacity', 0.1)
      .attr('stroke-dasharray', '3,3');

    // Bottom axis
    const xAxis = d3
      .axisBottom<number>(x)
      .tickValues(
        firstPoints
          .filter((_, i) => timeframe === 7 || i % 2 === 0 || i === firstPoints.length - 1)
          .map((p) => p.dayIndex)
      )
      .tickFormat((idx) => firstPoints[idx]?.dateLabel ?? '')
      .tickSize(0);

    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(xAxis)
      .call((sel) => sel.select('.domain').attr('stroke', 'currentColor').attr('stroke-opacity', 0.16))
      .selectAll('text')
      .attr('fill', 'currentColor')
      .attr('opacity', 0.72)
      .attr('dy', '1.1em')
      .style('font-size', '10px')
      .style('font-weight', '600');

    // Left axis
    const yAxis = d3
      .axisLeft<number>(y)
      .ticks(4)
      .tickFormat((v) => `${Math.round(Number(v) / 1000)}k`)
      .tickSize(0);

    g.append('g')
      .call(yAxis)
      .call((sel) => sel.select('.domain').remove())
      .selectAll('text')
      .attr('fill', 'currentColor')
      .attr('opacity', 0.72)
      .attr('dx', '-0.5em')
      .style('font-size', '10px')
      .style('font-family', 'monospace');

    const lineGen = d3
      .line<DailyPoint>()
      .x((d) => x(d.dayIndex) ?? 0)
      .y((d) => y(d.volume))
      .curve(d3.curveMonotoneX);

    const areaGen = d3
      .area<DailyPoint>()
      .x((d) => x(d.dayIndex) ?? 0)
      .y0(innerH)
      .y1((d) => y(d.volume))
      .curve(d3.curveMonotoneX);

    // Draw subtle area for the primary/top series (or focused single series)
    const areaTarget = visibleSeries[0];
    if (areaTarget) {
      g.append('path')
        .datum(areaTarget.points)
        .attr(
          'fill',
          `url(#tiknpTrendArea-${areaTarget.id.replace(/[^a-zA-Z0-9_-]/g, '')})`
        )
        .attr('d', areaGen);
    }

    // Draw each keyword line & dots
    visibleSeries.forEach((s, sIdx) => {
      g.append('path')
        .datum(s.points)
        .attr('fill', 'none')
        .attr('stroke', s.color)
        .attr('stroke-width', focusedId || sIdx === 0 ? 2.75 : 2)
        .attr('stroke-linecap', 'round')
        .attr('d', lineGen);

      g.selectAll(`.dot-${sIdx}`)
        .data(s.points)
        .join('circle')
        .attr('cx', (d) => x(d.dayIndex) ?? 0)
        .attr('cy', (d) => y(d.volume))
        .attr('r', (d) => (hoveredDayIdx === d.dayIndex ? 5 : 2.8))
        .attr('fill', s.color)
        .attr('stroke', '#090612')
        .attr('stroke-width', 1.4);
    });

    // Hover crosshair guide line
    if (hoveredDayIdx !== null) {
      const hx = x(hoveredDayIdx);
      if (hx !== undefined) {
        g.append('line')
          .attr('x1', hx)
          .attr('x2', hx)
          .attr('y1', 0)
          .attr('y2', innerH)
          .attr('stroke', '#25F4EE')
          .attr('stroke-width', 1.25)
          .attr('stroke-dasharray', '4,3')
          .attr('opacity', 0.75);
      }
    }

    // Interactive invisible columns for smooth day hover
    const colWidth = innerW / Math.max(1, firstPoints.length);
    g.selectAll('.hover-band')
      .data(firstPoints)
      .join('rect')
      .attr('x', (d) => Math.max(0, (x(d.dayIndex) ?? 0) - colWidth / 2))
      .attr('y', 0)
      .attr('width', colWidth)
      .attr('height', innerH)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('mouseenter', (_ev, d) => setHoveredDayIdx(d.dayIndex))
      .on('touchstart', (_ev, d) => setHoveredDayIdx(d.dayIndex));
  }, [visibleSeries, timeframe, focusedId, hoveredDayIdx]);

  const activeDayIndex = hoveredDayIdx ?? timeframe - 1;
  const activeDateLabel =
    visibleSeries[0]?.points[activeDayIndex]?.fullDateLabel ?? '';
  const totalDayVolume = visibleSeries.reduce(
    (sum, s) => sum + (s.points[activeDayIndex]?.volume ?? 0),
    0
  );

  return (
    <TikNpCard
      level={2}
      className="p-4 sm:p-5 space-y-4 border-[var(--border-color)] bg-gradient-to-br from-[#9B5DE5]/8 via-[var(--bg-secondary)] to-[#25F4EE]/8"
    >
      {/* Header + 7D/14D toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-[#25F4EE] shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
              {t.discoverSearchVolTitle}
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#9B5DE5]/18 text-[#C084FC] border border-[#9B5DE5]/35">
              D3
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {t.discoverSearchVolSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)]">
          {([7, 14] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => {
                setTimeframe(days);
                setHoveredDayIdx(null);
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer transition-colors ${
                timeframe === days
                  ? 'bg-[#25F4EE] text-[#090612]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {days}D
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Keyword Legend & Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFocusedId(null)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border transition-colors ${
            focusedId === null
              ? 'bg-[var(--accent)] text-white border-transparent'
              : 'bg-[var(--bg-primary)] border-[var(--border-color)] text-[var(--text-secondary)]'
          }`}
        >
          {t.discoverSearchVolAllBtn}
        </button>

        {seriesList.map((s) => {
          const isFocused = focusedId === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setFocusedId((prev) => (prev === s.id ? null : s.id))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border transition-all ${
                isFocused
                  ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm'
                  : focusedId
                    ? 'bg-[var(--bg-primary)]/50 text-[var(--text-secondary)] opacity-60 border-[var(--border-color)]'
                    : 'bg-[var(--bg-primary)] text-[var(--text-primary)] border-[var(--border-color)] hover:border-[#25F4EE]'
              }`}
              style={isFocused ? { borderColor: s.color } : undefined}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.keyword}</span>
              <span className="font-mono-num text-[10px] text-[#22C55E]">
                {s.pctChange >= 0 ? `+${s.pctChange}%` : `${s.pctChange}%`}
              </span>
            </button>
          );
        })}
      </div>

      {/* D3 SVG Line Chart */}
      <div
        className="w-full rounded-2xl bg-[var(--bg-primary)]/75 border border-[var(--border-color)] p-2.5 sm:p-3 text-[var(--text-secondary)]"
        onMouseLeave={() => setHoveredDayIdx(null)}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 640 240"
          className="w-full h-48 sm:h-56 overflow-visible"
          role="img"
          aria-label={t.discoverSearchVolTitle}
        />
      </div>

      {/* Active Day Readout + Quick Search Shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-bold text-[var(--text-primary)]">
            <TrendingUp size={13} className="text-[#22C55E]" />
            {activeDateLabel}:
          </span>
          <span className="font-mono-num font-extrabold text-[#FFD166]">
            {formatCompactCount(totalDayVolume)} {t.discoverSearchVolTotalLabel}
          </span>
          {visibleSeries.slice(0, 3).map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-primary)] border border-[var(--border-color)] text-[11px]"
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="font-semibold text-[var(--text-primary)]">{s.keyword}</span>
              <span className="font-mono-num text-[var(--text-secondary)]">
                {formatCompactCount(s.points[activeDayIndex]?.volume ?? 0)}
              </span>
            </span>
          ))}
        </div>

        {onSelectKeyword && visibleSeries[0] && (
          <button
            type="button"
            onClick={() => onSelectKeyword(visibleSeries[0].keyword)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#25F4EE]/15 border border-[#25F4EE]/40 text-[#25F4EE] text-[11px] font-bold hover:bg-[#25F4EE]/25 cursor-pointer"
          >
            <Search size={11} /> {t.discoverSearchVolInspectBtn} {visibleSeries[0].keyword}
          </button>
        )}
      </div>
    </TikNpCard>
  );
};
