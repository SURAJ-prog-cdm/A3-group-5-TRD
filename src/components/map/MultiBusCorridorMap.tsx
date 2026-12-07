import React, { useId } from 'react';
import { Radio, TrainFront, Users } from 'lucide-react';
import type { BusUnit, CorridorDefinition, StopState } from '../../types/transit.ts';

interface MultiBusCorridorMapProps {
  corridor: CorridorDefinition;
  buses: BusUnit[];
  stops: StopState[];
  selectedStopId: string;
  selectedBusId: string;
  onSelectStop: (stopId: string) => void;
  onSelectBus: (busId: string) => void;
}

interface Pt {
  x: number;
  y: number;
}

interface CubicSeg {
  p0: Pt;
  cp1: Pt;
  cp2: Pt;
  p3: Pt;
}

function buildSegmentBezier(a: Pt, b: Pt): CubicSeg {
  const midX = (a.x + b.x) / 2;
  return {
    p0: a,
    cp1: { x: midX, y: a.y },
    cp2: { x: midX, y: b.y },
    p3: b,
  };
}

function evalCubicBezier(seg: CubicSeg, t: number): Pt {
  const u = Math.max(0, Math.min(1, t));
  const mt = 1 - u;
  const mt2 = mt * mt;
  const u2 = u * u;
  return {
    x: mt2 * mt * seg.p0.x + 3 * mt2 * u * seg.cp1.x + 3 * mt * u2 * seg.cp2.x + u2 * u * seg.p3.x,
    y: mt2 * mt * seg.p0.y + 3 * mt2 * u * seg.cp1.y + 3 * mt * u2 * seg.cp2.y + u2 * u * seg.p3.y,
  };
}

function getOccupancyColor(pct: number): { fill: string; stroke: string; badgeBg: string } {
  if (pct <= 60) {
    return { fill: '#10B981', stroke: '#059669', badgeBg: '#ECFDF5' };
  }
  if (pct <= 85) {
    return { fill: '#F59E0B', stroke: '#D97706', badgeBg: '#FFFBEB' };
  }
  return { fill: '#EF4444', stroke: '#DC2626', badgeBg: '#FEF2F2' };
}

function getShortStatus(status: BusUnit['status'], isRelief: boolean): string {
  if (status === 'HEADWAY_HOLD') return 'HOLD';
  if (status === 'EXPRESS_SKIP') return 'EXPRESS';
  if (isRelief) return 'RELIEF';
  if (status === 'BOARDING') return 'STOP';
  return 'LIVE';
}

export const MultiBusCorridorMap: React.FC<MultiBusCorridorMapProps> = ({
  corridor,
  buses,
  stops,
  selectedStopId,
  selectedBusId,
  onSelectStop,
  onSelectBus,
}) => {
  const gradId = useId().replace(/:/g, '');
  const viewWidth = Math.max(880, 120 + Math.max(stops.length - 1, 1) * 94);
  const viewHeight = 250;
  const padX = 64;

  const stationPoints = stops.map((stop, idx) => {
    const total = Math.max(stops.length - 1, 1);
    const x = Math.round(padX + (idx / total) * (viewWidth - padX * 2));
    const isTerminus = idx === 0 || idx === stops.length - 1;
    const y = isTerminus
      ? 122
      : idx % 2 === 1
        ? idx % 4 === 1
          ? 84
          : 96
        : idx % 4 === 0
          ? 148
          : 136;
    return {
      stop,
      idx,
      x,
      y,
      isUpper: !isTerminus && idx % 2 === 1,
    };
  });

  const segments: CubicSeg[] = [];
  for (let i = 0; i < stationPoints.length - 1; i++) {
    segments.push(buildSegmentBezier(stationPoints[i], stationPoints[i + 1]));
  }

  const fullTrackD =
    stationPoints.length > 0
      ? [
          `M ${stationPoints[0].x} ${stationPoints[0].y}`,
          ...segments.map(
            (s) =>
              `C ${s.cp1.x.toFixed(1)} ${s.cp1.y.toFixed(1)}, ${s.cp2.x.toFixed(1)} ${s.cp2.y.toFixed(1)}, ${s.p3.x.toFixed(1)} ${s.p3.y.toFixed(1)}`
          ),
        ].join(' ')
      : '';

  return (
    <div className="prismatic-card rounded-3xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:bg-indigo-950/70 dark:text-cyan-300">
              <Radio className="h-3 w-3 animate-pulse" />
              LIVE CORRIDOR SCHEMATIC
            </span>
            <span className="font-mono-timer text-xs font-bold text-slate-500 dark:text-slate-400">
              {buses.length} Active Buses · Click any stop or bus
            </span>
          </div>
          <h3 className="font-display mt-1 text-base font-extrabold tracking-tight">
            {corridor.routeNumber}: {corridor.name}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            ≤60% Seated
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            61–85% Standing
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            &gt;85% Packed
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${viewWidth} ${viewHeight}`}
          className="h-[240px] w-full min-w-[760px] select-none"
          role="img"
          aria-label={`Live corridor schematic map for ${corridor.routeNumber}`}
        >
          <defs>
            <linearGradient id={`track-${gradId}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#4F46E5" />
              <stop offset="55%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>

          {/* Loop Wrap-Around Hint */}
          {stationPoints.length >= 2 && (
            <path
              d={`M ${stationPoints[stationPoints.length - 1].x} ${stationPoints[stationPoints.length - 1].y} C ${stationPoints[stationPoints.length - 1].x + 36} ${viewHeight - 24}, ${stationPoints[0].x - 36} ${viewHeight - 24}, ${stationPoints[0].x} ${stationPoints[0].y}`}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.14}
              strokeWidth={2}
              strokeDasharray="5 5"
            />
          )}

          {/* Track Underlay & Gradient Corridor Spine */}
          <path
            d={fullTrackD}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.1}
            strokeWidth={12}
            strokeLinecap="round"
          />
          <path
            d={fullTrackD}
            fill="none"
            stroke={`url(#track-${gradId})`}
            strokeWidth={5}
            strokeLinecap="round"
          />

          {/* Stop Nodes */}
          {stationPoints.map(({ stop, idx, x, y, isUpper }) => {
            const isSelected = stop.id === selectedStopId;
            const queueTone =
              stop.waitingPassengers >= 14
                ? { bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5' }
                : stop.waitingPassengers >= 8
                  ? { bg: '#FEF3C7', text: '#B45309', border: '#FCD34D' }
                  : { bg: '#EEF2FF', text: '#4338CA', border: '#C7D2FE' };
            const labelY = isUpper ? y - 34 : y + 32;
            const queueY = isUpper ? y - 18 : y + 48;

            return (
              <g
                key={stop.id}
                onClick={() => onSelectStop(stop.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Select stop ${stop.name}, ${stop.waitingPassengers} waiting`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStop(stop.id);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r={16}
                    fill="none"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    strokeOpacity={0.55}
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 10 : 7.5}
                  fill={isSelected ? '#4F46E5' : '#FFFFFF'}
                  stroke={isSelected ? '#06B6D4' : '#4F46E5'}
                  strokeWidth={isSelected ? 3 : 2.5}
                />
                {stop.metroInterchange && (
                  <circle cx={x + 9} cy={y - 9} r={5} fill="#06B6D4" stroke="#FFFFFF" strokeWidth={1.5} />
                )}

                <text
                  x={x}
                  y={labelY}
                  textAnchor="middle"
                  className="fill-slate-800 text-[11px] font-bold dark:fill-slate-100"
                >
                  {idx + 1}. {stop.shortName}
                </text>

                {/* Live Waiting Queue Pill */}
                <g transform={`translate(${x - 24}, ${queueY - 10})`}>
                  <rect
                    width={48}
                    height={16}
                    rx={8}
                    fill={queueTone.bg}
                    stroke={queueTone.border}
                    strokeWidth={1}
                  />
                  <text
                    x={24}
                    y={11}
                    textAnchor="middle"
                    fill={queueTone.text}
                    className="font-mono-timer text-[9.5px] font-extrabold"
                  >
                    {stop.waitingPassengers} wait
                  </text>
                </g>

                {stop.metroInterchange && (
                  <text
                    x={x}
                    y={isUpper ? labelY - 12 : queueY + 18}
                    textAnchor="middle"
                    className="fill-cyan-600 text-[9px] font-extrabold dark:fill-cyan-400"
                  >
                    M · {stop.metroInterchange.line.replace(' Line', '')}
                  </text>
                )}
              </g>
            );
          })}

          {/* Multi-Bus Live Pins */}
          {buses.map((bus) => {
            const segIdx = Math.min(bus.currentStopIndex, Math.max(0, segments.length - 1));
            const pt: Pt =
              bus.currentStopIndex >= segments.length
                ? stationPoints[stationPoints.length - 1]
                : evalCubicBezier(segments[segIdx], bus.segmentProgress);

            const occPct = Math.round((bus.passengers / bus.standardCapacity) * 100);
            const palette = getOccupancyColor(occPct);
            const isSelected = bus.id === selectedBusId;
            const statusText = getShortStatus(bus.status, bus.isRelief);
            const busX = Math.max(36, Math.min(viewWidth - 36, pt.x));
            const busY = Math.max(44, Math.min(viewHeight - 40, pt.y));

            return (
              <g
                key={bus.id}
                transform={`translate(${busX}, ${busY})`}
                onClick={() => onSelectBus(bus.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Select ${bus.label}, ${occPct}% full`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBus(bus.id);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    cx={0}
                    cy={0}
                    r={18}
                    fill={palette.fill}
                    fillOpacity={0.28}
                    className="animate-bus-pulse"
                  />
                )}
                <circle
                  cx={0}
                  cy={0}
                  r={isSelected ? 13 : 11}
                  fill={palette.fill}
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                />
                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  className="font-mono-timer text-[8.5px] font-extrabold"
                >
                  {bus.isRelief ? 'R1' : bus.id.split('-')[1] || bus.id}
                </text>

                {/* Floating Telemetry Pill */}
                <g transform="translate(-36, -38)">
                  <rect
                    width={72}
                    height={21}
                    rx={10.5}
                    fill={isSelected ? '#0F172A' : palette.badgeBg}
                    stroke={isSelected ? '#06B6D4' : palette.stroke}
                    strokeWidth={1.3}
                  />
                  <text
                    x={36}
                    y={14}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : palette.stroke}
                    className="font-mono-timer text-[9.5px] font-extrabold"
                  >
                    {bus.isRelief ? 'R1' : bus.id} · {occPct}%
                  </text>
                </g>

                {statusText !== 'LIVE' && (
                  <g transform="translate(-24, 15)">
                    <rect width={48} height={14} rx={7} fill="#1E293B" />
                    <text
                      x={24}
                      y={10}
                      textAnchor="middle"
                      fill="#38BDF8"
                      className="font-mono-timer text-[8px] font-bold"
                    >
                      {statusText}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Quick Legend Footer */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500 dark:border-[#2E3646] dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-indigo-500" />
          Stop pills show live waiting passenger queues.
        </span>
        <span className="inline-flex items-center gap-1.5">
          <TrainFront className="h-3.5 w-3.5 text-cyan-500" />
          Cyan dot marks Metro Interchange hubs.
        </span>
      </div>
    </div>
  );
};
