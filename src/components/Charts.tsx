import React, { useMemo, useState } from 'react';
import { JobExecution } from '../types/schema';

interface DayBucket {
  key: string;
  label: string;
  success: number;
  failed: number;
  running: number;
  total: number;
}

export const SevenDayTrendChart: React.FC<{ executions: JobExecution[] }> = ({ executions }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const buckets = useMemo<DayBucket[]>(() => {
    const days: DayBucket[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const label = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
      days.push({ key, label, success: 0, failed: 0, running: 0, total: 0 });
    }

    const bucketMap = new Map(days.map((b) => [b.key, b]));
    for (const ex of executions) {
      const d = new Date(ex.started_at);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const bucket = bucketMap.get(key);
      if (!bucket) continue;
      if (ex.status === 'SUCCESS') bucket.success += 1;
      else if (ex.status === 'FAILED') bucket.failed += 1;
      else bucket.running += 1;
      bucket.total += 1;
    }
    return days;
  }, [executions]);

  const maxTotal = Math.max(4, ...buckets.map((b) => b.total));
  const chartHeight = 188;
  const chartTop = 16;
  const chartBottom = chartTop + chartHeight;
  const barWidth = 34;
  const slotWidth = 76;
  const svgWidth = slotWidth * 7 + 44;

  const yTicks = [0, Math.ceil(maxTotal / 2), maxTotal];
  const activeBucket = hoveredIdx !== null ? buckets[hoveredIdx] : null;

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            7-day execution trend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily job runs grouped by completion state
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
            Success
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
            Failed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
            Running
          </span>
        </div>
      </div>

      {/* Hover readout */}
      <div className="h-7 mb-2 flex items-center text-xs tabular-nums">
        {activeBucket ? (
          <div className="inline-flex items-center gap-3 px-3 py-1 rounded-lg glass-subtle text-slate-700 dark:text-slate-200 animate-fade-up">
            <span className="font-semibold">{activeBucket.label}</span>
            <span className="text-emerald-600 dark:text-emerald-400">
              {activeBucket.success} passed
            </span>
            <span className="text-rose-600 dark:text-rose-400">
              {activeBucket.failed} failed
            </span>
            {activeBucket.running > 0 && (
              <span className="text-indigo-600 dark:text-indigo-400">
                {activeBucket.running} running
              </span>
            )}
          </div>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">
            Hover any day column for run breakdown
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${chartBottom + 32}`}
          className="w-full min-w-[420px] h-[230px]"
          role="img"
          aria-label="7-day job execution trend bar chart"
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = chartBottom - (tick / maxTotal) * chartHeight;
            return (
              <g key={tick}>
                <line
                  x1={32}
                  y1={y}
                  x2={svgWidth - 8}
                  y2={y}
                  className="stroke-slate-300/60 dark:stroke-white/10"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth={1}
                />
                <text
                  x={24}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {buckets.map((bucket, idx) => {
            const xCenter = 36 + idx * slotWidth + slotWidth / 2;
            const x = xCenter - barWidth / 2;
            const successH = (bucket.success / maxTotal) * chartHeight;
            const failedH = (bucket.failed / maxTotal) * chartHeight;
            const runningH = (bucket.running / maxTotal) * chartHeight;

            const successY = chartBottom - successH;
            const failedY = successY - failedH;
            const runningY = failedY - runningH;

            const isHovered = hoveredIdx === idx;
            const isDimmed = hoveredIdx !== null && !isHovered;

            return (
              <g
                key={bucket.key}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer transition-opacity duration-150"
                style={{ opacity: isDimmed ? 0.55 : 1 }}
              >
                {/* Invisible hover target column */}
                <rect
                  x={xCenter - slotWidth / 2}
                  y={chartTop}
                  width={slotWidth}
                  height={chartHeight + 28}
                  fill="transparent"
                />
                {/* Highlight background pillar */}
                {isHovered && (
                  <rect
                    x={x - 6}
                    y={chartTop}
                    width={barWidth + 12}
                    height={chartHeight}
                    rx={10}
                    className="fill-indigo-500/8 dark:fill-indigo-400/10"
                  />
                )}

                {/* Subtle empty slot baseline marker */}
                {bucket.total === 0 && (
                  <rect
                    x={x}
                    y={chartBottom - 4}
                    width={barWidth}
                    height={4}
                    rx={2}
                    className="fill-slate-300/60 dark:fill-white/10"
                  />
                )}

                {bucket.success > 0 && (
                  <rect
                    x={x}
                    y={successY}
                    width={barWidth}
                    height={Math.max(successH, 3)}
                    rx={bucket.failed === 0 && bucket.running === 0 ? 6 : 2}
                    className="fill-emerald-500 dark:fill-emerald-400/90 transition-all duration-200"
                  />
                )}
                {bucket.failed > 0 && (
                  <rect
                    x={x}
                    y={failedY}
                    width={barWidth}
                    height={Math.max(failedH, 3)}
                    rx={bucket.running === 0 ? 6 : 2}
                    className="fill-rose-500 dark:fill-rose-400/90 transition-all duration-200"
                  />
                )}
                {bucket.running > 0 && (
                  <rect
                    x={x}
                    y={runningY}
                    width={barWidth}
                    height={Math.max(runningH, 3)}
                    rx={6}
                    className="fill-indigo-500 dark:fill-indigo-400 transition-all duration-200"
                  />
                )}

                <text
                  x={xCenter}
                  y={chartBottom + 20}
                  textAnchor="middle"
                  className={`text-[11px] font-medium transition-colors ${
                    isHovered
                      ? 'fill-indigo-600 dark:fill-indigo-300 font-semibold'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {bucket.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const ExecutionStatusDonut: React.FC<{ executions: JobExecution[] }> = ({ executions }) => {
  const [activeKey, setActiveKey] = useState<'SUCCESS' | 'FAILED' | 'RUNNING' | null>(null);

  const counts = useMemo(() => {
    let success = 0;
    let failed = 0;
    let running = 0;
    for (const ex of executions) {
      if (ex.status === 'SUCCESS') success += 1;
      else if (ex.status === 'FAILED') failed += 1;
      else running += 1;
    }
    return { success, failed, running, total: executions.length };
  }, [executions]);

  const segments: Array<{
    key: 'SUCCESS' | 'FAILED' | 'RUNNING';
    label: string;
    value: number;
    color: string;
    dot: string;
    text: string;
  }> = [
    {
      key: 'SUCCESS',
      label: 'Success',
      value: counts.success,
      color: '#10b981',
      dot: 'bg-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      key: 'FAILED',
      label: 'Failed',
      value: counts.failed,
      color: '#f43f5e',
      dot: 'bg-rose-500',
      text: 'text-rose-600 dark:text-rose-400',
    },
    {
      key: 'RUNNING',
      label: 'Running',
      value: counts.running,
      color: '#6366f1',
      dot: 'bg-indigo-500',
      text: 'text-indigo-600 dark:text-indigo-400',
    },
  ];

  const radius = 64;
  const stroke = 16;
  const circumference = 2 * Math.PI * radius;
  const total = Math.max(1, counts.total);

  let offsetAcc = 0;
  const arcs = segments.map((seg) => {
    const length = (seg.value / total) * circumference;
    const offset = -offsetAcc;
    offsetAcc += length;
    return { ...seg, length, offset };
  });

  const focused = activeKey ? segments.find((s) => s.key === activeKey) : null;
  const successPct = counts.total > 0 ? Math.round((counts.success / counts.total) * 100) : 0;

  return (
    <div className="h-full flex flex-col">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Execution status
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Distribution across all recorded runs
        </p>
      </div>

      <div className="flex-1 flex flex-col sm:flex-row lg:flex-col items-center justify-center gap-6 py-4">
        <div className="relative w-44 h-44 shrink-0">
          <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
            <circle
              cx={90}
              cy={90}
              r={radius}
              fill="none"
              strokeWidth={stroke}
              className="stroke-slate-200/70 dark:stroke-white/8"
            />
            {arcs.map((arc) => {
              if (arc.value === 0) return null;
              const isSelected = activeKey === arc.key;
              const dimmed = activeKey !== null && !isSelected;
              return (
                <circle
                  key={arc.key}
                  cx={90}
                  cy={90}
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={isSelected ? stroke + 4 : stroke}
                  strokeDasharray={`${Math.max(0, arc.length - 3)} ${circumference}`}
                  strokeDashoffset={arc.offset}
                  strokeLinecap="round"
                  className="transition-all duration-200 cursor-pointer"
                  style={{ opacity: dimmed ? 0.35 : 1 }}
                  onMouseEnter={() => setActiveKey(arc.key)}
                  onMouseLeave={() => setActiveKey(null)}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {focused
                ? `${Math.round((focused.value / total) * 100)}%`
                : `${successPct}%`}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {focused ? focused.label : 'Success rate'}
            </span>
          </div>
        </div>

        <div className="w-full space-y-2">
          {segments.map((seg) => {
            const pct = counts.total > 0 ? Math.round((seg.value / counts.total) * 100) : 0;
            return (
              <button
                key={seg.key}
                type="button"
                onMouseEnter={() => setActiveKey(seg.key)}
                onMouseLeave={() => setActiveKey(null)}
                onClick={() => setActiveKey((prev) => (prev === seg.key ? null : seg.key))}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                  activeKey === seg.key
                    ? 'bg-slate-200/70 dark:bg-white/10'
                    : 'hover:bg-slate-200/40 dark:hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                  <span className={`w-2.5 h-2.5 rounded-full ${seg.dot}`} />
                  {seg.label}
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <strong className={seg.text}>{seg.value}</strong> · {pct}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
