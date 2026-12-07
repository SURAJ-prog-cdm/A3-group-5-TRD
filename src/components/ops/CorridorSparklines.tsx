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
  const range = Math.max(1, maxVal - minVal);
  if (values.length === 1) {
    const clamped = Math.max(minVal, Math.min(maxVal, values[0]));
    const y = height - ((clamped - minVal) / range) * (height - 12) - 6;
    return `0,${y.toFixed(1)} ${width},${y.toFixed(1)}`;
  }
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
  const height = 100;
  const activeLatest = activeSeries[activeSeries.length - 1] ?? 0;
  const shadowLatest = shadowSeries[shadowSeries.length - 1] ?? 0;

  return (
    <div className="prismatic-subcard rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono-timer text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <div className="mt-0.5 flex items-baseline gap-2.5">
            <span className="font-mono-timer text-lg font-extrabold" style={{ color: activeColor }}>
              {activeLatest}
              {unit}
            </span>
            <span className="font-mono-timer text-xs font-bold text-slate-400">
              vs {shadowLatest}
              {unit} baseline
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
          <TrendingDown className="h-3 w-3 text-emerald-500" />
          {activeSeries.length} ticks
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="mt-2.5 h-20 w-full overflow-visible">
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
    </div>
  );
};

export const CorridorSparklines: React.FC<CorridorSparklinesProps> = ({
  activeHistory,
  shadowHistory,
}) => {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <SparklineCard
        title="Avg Passenger Wait Time"
        unit=" min"
        activeSeries={activeHistory.map((h) => h.avgWaitMinutes)}
        shadowSeries={shadowHistory.map((h) => h.avgWaitMinutes)}
        minVal={0}
        maxVal={18}
        activeColor="#4F46E5"
      />
      <SparklineCard
        title="Peak Corridor Occupancy"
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
