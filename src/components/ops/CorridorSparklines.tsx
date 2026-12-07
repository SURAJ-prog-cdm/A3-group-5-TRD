import React from 'react';
import { TrendingDown } from 'lucide-react';
import type { TickSnapshot } from '../../types/transit.ts';

interface CorridorSparklinesProps {
  activeHistory: TickSnapshot[];
  shadowHistory: TickSnapshot[];
}

function buildPolylinePoints(
  values: number[],
  width: number,
  height: number,
  minVal: number,
  maxVal: number
): string {
  if (values.length === 0) return '';
  if (values.length === 1) {
    const y = height - ((values[0] - minVal) / Math.max(1, maxVal - minVal)) * height;
    return `0,${y.toFixed(1)} ${width},${y.toFixed(1)}`;
  }
  const range = Math.max(1, maxVal - minVal);
  return values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * width;
      const clamped = Math.max(minVal, Math.min(maxVal, v));
      const y = height - ((clamped - minVal) / range) * (height - 12) - 6;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

const SparklineCard: React.FC<{
  title: string;
  unit: string;
  activeSeries: number[];
  shadowSeries: number[];
  minVal: number;
  maxVal: number;
  activeColor: string;
}> = ({ title, unit, activeSeries, shadowSeries, minVal, maxVal, activeColor }) => {
  const width = 360;
  const height = 104;
  const activeLatest = activeSeries[activeSeries.length - 1] ?? 0;
  const shadowLatest = shadowSeries[shadowSeries.length - 1] ?? 0;

  return (
    <div className="prismatic-card rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono-timer text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="font-mono-timer text-xl font-extrabold" style={{ color: activeColor }}>
              {activeLatest}
              {unit}
            </span>
            <span className="font-mono-timer text-xs font-bold text-slate-400">
              vs {shadowLatest}
              {unit} unregulated
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-extrabold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <TrendingDown className="h-3 w-3 text-emerald-500" />
          Last {activeSeries.length} ticks
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="mt-3 h-24 w-full overflow-visible">
        <line
          x1={0}
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="currentColor"
          strokeOpacity={0.1}
          strokeDasharray="4 4"
        />
        <polyline
          fill="none"
          stroke="#94A3B8"
          strokeWidth={2}
          strokeDasharray="5 4"
          points={buildPolylinePoints(shadowSeries, width, height, minVal, maxVal)}
        />
        <polyline
          fill="none"
          stroke={activeColor}
          strokeWidth={2.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={buildPolylinePoints(activeSeries, width, height, minVal, maxVal)}
        />
      </svg>

      <div className="mt-1 flex items-center gap-4 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
          <span className="h-2 w-4 rounded-full" style={{ backgroundColor: activeColor }} />
          Active Fleet
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
          Shadow Unregulated Baseline
        </span>
      </div>
    </div>
  );
};

export const CorridorSparklines: React.FC<CorridorSparklinesProps> = ({
  activeHistory,
  shadowHistory,
}) => {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <SparklineCard
        title="Corridor Avg Passenger Wait Time"
        unit=" min"
        activeSeries={activeHistory.map((h) => h.avgWaitMinutes)}
        shadowSeries={shadowHistory.map((h) => h.avgWaitMinutes)}
        minVal={0}
        maxVal={16}
        activeColor="#4F46E5"
      />
      <SparklineCard
        title="Peak Corridor Bus Occupancy"
        unit="%"
        activeSeries={activeHistory.map((h) => h.peakOccupancyPct)}
        shadowSeries={shadowHistory.map((h) => h.peakOccupancyPct)}
        minVal={20}
        maxVal={135}
        activeColor="#06B6D4"
      />
    </div>
  );
};
