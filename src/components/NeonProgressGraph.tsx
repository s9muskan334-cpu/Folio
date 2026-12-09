import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Gauge,
  Sparkles,
} from 'lucide-react';
import { Book, ReadingSession } from '../types/reading';
import {
  AnalyticsTimeframe,
  buildDailyAnalyticsSeries,
  computeLiveSpeedMetrics,
  getBookPaceEstimate,
  getCompletionPercent,
  isBookCompleted,
} from '../utils/readingMath';
import { soundEngine } from '../utils/soundEngine';

interface NeonProgressGraphProps {
  books: Book[];
  sessions: ReadingSession[];
  onOpenBook: (bookId: string) => void;
  onOpenAuthor: (authorName: string) => void;
}

interface Point {
  x: number;
  y: number;
}

/**
 * Generates a smooth monotone-clamped cubic Bezier SVG path
 * so the reading momentum / forgetting-curve style graph flows fluidly without overshoot.
 */
function buildSmoothCurvePath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const tension = 0.22;
    let cp1x = p1.x + (p2.x - p0.x) * tension;
    let cp1y = p1.y + (p2.y - p0.y) * tension;
    let cp2x = p2.x - (p3.x - p1.x) * tension;
    let cp2y = p2.y - (p3.y - p1.y) * tension;

    // Clamp Y control points to avoid dipping below the baseline or spiking unrealistically
    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    cp1y = Math.max(minY - 8, Math.min(maxY + 4, cp1y));
    cp2y = Math.max(minY - 8, Math.min(maxY + 4, cp2y));

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const NeonProgressGraph: React.FC<NeonProgressGraphProps> = ({
  books,
  sessions,
  onOpenBook,
  onOpenAuthor,
}) => {
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('7d');
  const [bookFilter, setBookFilter] = useState<string>('all');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showAllEstimates, setShowAllEstimates] = useState(false);

  // Reset book filter if filtered book was deleted
  useEffect(() => {
    if (bookFilter !== 'all' && !books.some((b) => b.id === bookFilter)) {
      setBookFilter('all');
    }
  }, [books, bookFilter]);

  const filteredSessions = useMemo(
    () =>
      bookFilter === 'all'
        ? sessions
        : sessions.filter((s) => s.bookId === bookFilter),
    [sessions, bookFilter]
  );

  const speed = useMemo(
    () => computeLiveSpeedMetrics(filteredSessions),
    [filteredSessions]
  );

  const series = useMemo(
    () => buildDailyAnalyticsSeries(sessions, timeframe, bookFilter),
    [sessions, timeframe, bookFilter]
  );

  // Compute forgetting-curve style daily momentum index (decays smoothly on rest days, surges on reading days)
  const momentumSeries = useMemo(() => {
    let momentum = 0;
    const peakPages = Math.max(12, ...series.map((d) => d.pages));
    return series.map((pt) => {
      if (pt.pages > 0) {
        momentum = Math.min(peakPages, momentum * 0.52 + pt.pages * 0.92);
      } else {
        // Exponential forgetting-curve style decay on idle days
        momentum = momentum * 0.68;
      }
      return Math.round(momentum * 10) / 10;
    });
  }, [series]);

  useEffect(() => {
    if (series.length === 0) {
      setSelectedIndex(null);
      return;
    }
    let lastActive = series.length - 1;
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i].pages > 0 || series[i].minutes > 0) {
        lastActive = i;
        break;
      }
    }
    setSelectedIndex(lastActive);
  }, [series]);

  const activePoint =
    selectedIndex !== null && series[selectedIndex]
      ? series[selectedIndex]
      : series[series.length - 1] ?? null;

  const activeBooks = useMemo(
    () =>
      books
        .filter((b) => !isBookCompleted(b))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [books]
  );

  // Featured finish projection: selected book or most recently active book
  const projectedBook = useMemo(() => {
    if (bookFilter !== 'all') {
      return books.find((b) => b.id === bookFilter) ?? null;
    }
    return activeBooks[0] ?? null;
  }, [bookFilter, books, activeBooks]);

  const projectedPace = useMemo(() => {
    if (!projectedBook || isBookCompleted(projectedBook)) return null;
    return getBookPaceEstimate(projectedBook, sessions);
  }, [projectedBook, sessions]);

  // SVG Chart geometry
  const maxPages = Math.max(12, ...series.map((d) => d.pages), ...momentumSeries);
  const svgWidth = 720;
  const svgHeight = 236;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const baseY = padTop + plotH;

  const yTicks = [0, Math.round(maxPages / 2), Math.ceil(maxPages)];

  const getX = (idx: number) => {
    if (series.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (series.length - 1)) * plotW;
  };

  const getY = (val: number) => {
    return padTop + plotH - (Math.max(0, val) / maxPages) * plotH;
  };

  const pagePoints: Point[] = useMemo(
    () => series.map((pt, i) => ({ x: getX(i), y: getY(pt.pages) })),
    [series, maxPages]
  );

  const momentumPoints: Point[] = useMemo(
    () => momentumSeries.map((val, i) => ({ x: getX(i), y: getY(val) })),
    [momentumSeries, maxPages]
  );

  const pagesCurvePath = useMemo(() => buildSmoothCurvePath(pagePoints), [pagePoints]);
  const momentumCurvePath = useMemo(() => buildSmoothCurvePath(momentumPoints), [momentumPoints]);

  const pagesAreaPath = useMemo(() => {
    if (pagePoints.length === 0) return '';
    const firstX = pagePoints[0].x.toFixed(1);
    const lastX = pagePoints[pagePoints.length - 1].x.toFixed(1);
    return `${pagesCurvePath} L ${lastX} ${baseY.toFixed(1)} L ${firstX} ${baseY.toFixed(1)} Z`;
  }, [pagesCurvePath, pagePoints, baseY]);

  const labelInterval =
    series.length <= 7 ? 1 : series.length <= 15 ? 2 : Math.ceil(series.length / 6);

  return (
    <section
      aria-label="Neon reading momentum and speed analytics"
      className="studio-card rounded-2xl p-5 sm:p-6"
    >
      {/* Header & Controls */}
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-cyan)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reading Momentum Curve</span>
          </div>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-[var(--text-primary)] sm:text-xl">
            Pages Per Day &amp; Live Pace
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Book Filter */}
          <label htmlFor="front-analytics-book" className="sr-only">
            Filter reading curve by book
          </label>
          <select
            id="front-analytics-book"
            value={bookFilter}
            onChange={(e) => {
              soundEngine.playWoodTap(1.04);
              setBookFilter(e.target.value);
            }}
            className="min-h-[40px] max-w-[210px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-cyan)] focus:outline-none"
          >
            <option value="all">All Books ({books.length})</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>

          {/* 7D / 30D / All Time Segmented Toggle */}
          <div
            className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            role="tablist"
            aria-label="Select graph timeframe"
          >
            {(
              [
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((tf) => {
              const active = timeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    soundEngine.playWoodTap(1.06);
                    setTimeframe(tf.id);
                  }}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-contrast)] neon-coral-glow'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Reading Speed + Estimated Finish Strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <Gauge className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span>Pages / Hour</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--accent-cyan)]">
            {speed.pagesPerHour > 0 ? speed.pagesPerHour : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent-violet)]" aria-hidden="true" />
            <span>Min / Page</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
            {speed.minutesPerPage > 0 ? `${speed.minutesPerPage}m` : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <Activity className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Daily Average</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[var(--accent-primary)]">
            {speed.dailyAveragePages > 0 ? `${speed.dailyAveragePages} pg` : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <Calendar className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
            <span>Est. Finish</span>
          </div>
          {projectedBook && projectedPace ? (
            <div className="mt-1">
              <p className="truncate font-mono text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {projectedPace.estimatedFinishDate}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {projectedBook.title} · ~{projectedPace.daysLeft}d
              </p>
            </div>
          ) : projectedBook && isBookCompleted(projectedBook) ? (
            <p className="mt-1 font-mono text-sm font-bold text-[var(--accent-cyan)]">
              Completed
            </p>
          ) : (
            <p className="mt-1 font-mono text-xl font-bold text-[var(--text-muted)]">—</p>
          )}
        </div>
      </div>

      {/* Selected Day Live Inspector */}
      {activePoint && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[var(--text-primary)]">
              {activePoint.shortLabel}
            </span>
            <span className="font-mono text-[var(--text-muted)]">
              {activePoint.date}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
            <span className="font-bold text-[var(--accent-primary)]">
              {activePoint.pages} {activePoint.pages === 1 ? 'page' : 'pages'}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[var(--accent-cyan)]">
              {activePoint.minutes} {activePoint.minutes === 1 ? 'min' : 'mins'}
            </span>
            <span className="text-[var(--text-muted)]" aria-hidden="true">
              ·
            </span>
            <span className="text-[var(--text-secondary)]">
              {activePoint.sessionsCount}{' '}
              {activePoint.sessionsCount === 1 ? 'session' : 'sessions'}
            </span>
          </div>
        </div>
      )}

      {/* Glowing Neon Smooth Curve / Forgetting-Curve Style Area Chart */}
      <div className="mt-3 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-auto w-full min-w-[320px] select-none"
          role="img"
          aria-label="Glowing neon reading momentum and daily pages curve"
        >
          <defs>
            {/* Primary Neon Coral -> Electric Violet -> Cyan Stroke Gradient */}
            <linearGradient id="neon-stroke-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="52%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FF5A79" />
            </linearGradient>

            {/* Luminous Area Fill under the curve */}
            <linearGradient id="neon-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#0B0D1A" stopOpacity="0.0" />
            </linearGradient>

            {/* Soft Neon Glow Filter */}
            <filter id="neon-curve-glow" x="-15%" y="-25%" width="130%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="coral-point-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Grid Lines & Y-Axis Ticks */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="rgba(139, 92, 246, 0.16)"
                  strokeDasharray={tick === 0 ? undefined : '4 5'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#7C88B0"
                  fontSize="10.5"
                  fontFamily="var(--font-mono)"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Translucent Neon Area Fill (fades in smoothly as curve draws) */}
          {pagesAreaPath && (
            <motion.path
              key={`area-${timeframe}-${bookFilter}`}
              d={pagesAreaPath}
              fill="url(#neon-area-grad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {/* Forgetting-Curve Style Momentum Retention Ribbon (draws smoothly) */}
          {momentumCurvePath && (
            <motion.path
              key={`momentum-${timeframe}-${bookFilter}`}
              d={momentumCurvePath}
              fill="none"
              stroke="#8B5CF6"
              strokeOpacity="0.52"
              strokeWidth="1.75"
              strokeDasharray="5 5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {/* Main Luminous Neon Daily Pages Curve (self-draws on load & filter switch) */}
          {pagesCurvePath && (
            <motion.path
              key={`curve-${timeframe}-${bookFilter}`}
              d={pagesCurvePath}
              fill="none"
              stroke="url(#neon-stroke-grad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#neon-curve-glow)"
              initial={{ pathLength: 0, opacity: 0.25 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {/* Interactive Tap Columns & Softly Pulsing Neon Data Nodes */}
          {series.map((pt, i) => {
            const cx = getX(i);
            const cy = getY(pt.pages);
            const isSelected = selectedIndex === i;
            const slotWidth = plotW / Math.max(1, series.length);

            return (
              <g
                key={`${timeframe}-${pt.date}`}
                onClick={() => {
                  soundEngine.playWoodTap(1.08);
                  setSelectedIndex(i);
                }}
                className="cursor-pointer"
              >
                {/* Wide tap target column */}
                <rect
                  x={cx - slotWidth / 2}
                  y={padTop}
                  width={slotWidth}
                  height={plotH + padBottom}
                  fill="transparent"
                />

                {isSelected && (
                  <line
                    x1={cx}
                    y1={padTop}
                    x2={cx}
                    y2={baseY}
                    stroke="#38BDF8"
                    strokeDasharray="3 4"
                    strokeWidth="1.2"
                    opacity="0.72"
                  />
                )}

                {/* Softly pulsing neon data halo */}
                {(isSelected || pt.pages > 0) && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 10 : 7}
                    fill={isSelected ? 'rgba(255, 90, 121, 0.34)' : 'rgba(56, 189, 248, 0.24)'}
                    filter={isSelected ? 'url(#coral-point-glow)' : undefined}
                    className="neon-node-halo"
                    style={{ animationDelay: `${(i % 6) * 0.28}s` }}
                  />
                )}

                <motion.circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 6 : pt.pages > 0 ? 4 : 2.4}
                  fill={isSelected ? '#FF5A79' : pt.pages > 0 ? '#38BDF8' : '#3B426B'}
                  stroke="#13172B"
                  strokeWidth="2"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 320,
                    damping: 22,
                    delay: Math.min(0.18 + i * 0.03, 0.65),
                  }}
                />

                {isSelected && pt.pages > 0 && (
                  <text
                    x={cx}
                    y={Math.max(14, cy - 12)}
                    textAnchor="middle"
                    fill="#FF5A79"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.pages}p
                  </text>
                )}

                {(i % labelInterval === 0 || i === series.length - 1) && (
                  <text
                    x={cx}
                    y={svgHeight - 10}
                    textAnchor="middle"
                    fill={isSelected ? '#F8FAFC' : '#7C88B0'}
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.shortLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Subtle Curve Legend & Expandable Active Book Finish Projections */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-[var(--accent-cyan)]" aria-hidden="true" />
            <span>Pages / day</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-0.5 w-4 border-t border-dashed border-[var(--accent-violet)]"
              aria-hidden="true"
            />
            <span>Momentum curve</span>
          </span>
        </div>

        {activeBooks.length > 1 && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playWoodTap(1.04);
              setShowAllEstimates((v) => !v);
            }}
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent-cyan)] hover:underline"
          >
            <span>
              {showAllEstimates
                ? 'Hide finish dates'
                : `All ${activeBooks.length} finish projections`}
            </span>
            {showAllEstimates ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {showAllEstimates && activeBooks.length > 0 && (
        <div className="mt-3 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-4 py-2">
          {activeBooks.map((book) => {
            const pace = getBookPaceEstimate(book, sessions);
            const pct = getCompletionPercent(book);
            return (
              <div
                key={book.id}
                onClick={() => onOpenBook(book.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenBook(book.id);
                  }
                }}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-2 py-2.5 text-left transition-colors hover:opacity-90"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {book.title}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playWoodTap(1.05);
                      onOpenAuthor(book.author);
                    }}
                    className="text-xs text-[var(--accent-primary)] hover:underline"
                  >
                    {book.author}
                  </button>
                </div>
                <div className="font-mono text-xs tabular-nums text-right">
                  <p className="font-bold text-[var(--accent-cyan)]">{pace.estimatedFinishDate}</p>
                  <p className="text-[var(--text-muted)]">
                    ~{pace.daysLeft}d left · {pct}%
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
