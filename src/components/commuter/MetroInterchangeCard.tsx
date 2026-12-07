import React from 'react';
import { ArrowUpRight, Footprints, Sparkles, TrainFront } from 'lucide-react';
import type { StopState } from '../../types/transit.ts';

interface MetroInterchangeCardProps {
  selectedStop: StopState;
  allStops: StopState[];
  onJumpToStop: (stopId: string) => void;
}

export const MetroInterchangeCard: React.FC<MetroInterchangeCardProps> = ({
  selectedStop,
  allStops,
  onJumpToStop,
}) => {
  const interchange = selectedStop.metroInterchange;
  const selectedIdx = allStops.findIndex((s) => s.id === selectedStop.id);

  // Find true nearest interchange by stop distance along corridor
  const nearestHub = allStops
    .map((s, idx) => ({ stop: s, dist: Math.abs(idx - Math.max(0, selectedIdx)) }))
    .filter((item) => Boolean(item.stop.metroInterchange))
    .sort((a, b) => a.dist - b.dist)[0]?.stop;

  if (!interchange) {
    return (
      <div className="prismatic-card flex flex-col justify-between rounded-3xl p-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <TrainFront className="h-3.5 w-3.5 text-cyan-500" />
            MULTIMODAL FEEDER
          </span>
          <h3 className="font-display mt-2 text-base font-extrabold">
            No Direct Rail Link at {selectedStop.shortName}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Metro relief transfers are available at nearby interchange hubs to bypass peak road
            congestion.
          </p>
        </div>

        {nearestHub && (
          <button
            type="button"
            onClick={() => onJumpToStop(nearestHub.id)}
            className="tactile-btn mt-4 inline-flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-left text-xs font-extrabold text-indigo-800 hover:bg-indigo-100/80 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-cyan-300"
          >
            <span>
              Nearest Hub: {nearestHub.shortName} ({nearestHub.metroInterchange?.stationName})
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </button>
        )}
      </div>
    );
  }

  const lineBadge =
    interchange.line === 'Red Line'
      ? 'bg-rose-500 text-white'
      : interchange.line === 'Blue Line'
        ? 'bg-sky-600 text-white'
        : 'bg-emerald-600 text-white';

  return (
    <div className="prismatic-card flex flex-col justify-between rounded-3xl p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-extrabold text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300">
            <TrainFront className="h-3.5 w-3.5" />
            SMART INTERCHANGE
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${lineBadge}`}>
            {interchange.line}
          </span>
        </div>

        <h3 className="font-display mt-2 text-lg font-extrabold">{interchange.stationName}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          When queues build at {selectedStop.shortName}, shifting long-haul trips onto rail cuts
          corridor dwell delays.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <div className="prismatic-subcard rounded-2xl p-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <Footprints className="h-3.5 w-3.5 text-indigo-500" />
            Walk Transfer
          </span>
          <p className="font-mono-timer mt-1 text-base font-extrabold">
            {interchange.walkMinutes} min
          </p>
        </div>
        <div className="prismatic-subcard rounded-2xl p-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            Time Saved
          </span>
          <p className="font-mono-timer mt-1 text-base font-extrabold text-emerald-600 dark:text-emerald-400">
            ~{interchange.timeSavedMinutes} min
          </p>
        </div>
      </div>
    </div>
  );
};
