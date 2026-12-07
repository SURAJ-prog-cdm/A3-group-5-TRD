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
  const nearestHub = allStops.find((s) => Boolean(s.metroInterchange));

  if (!interchange) {
    return (
      <div className="prismatic-card flex flex-col justify-between rounded-3xl p-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <TrainFront className="h-3.5 w-3.5 text-cyan-500" />
            MULTIMODAL FEEDER CHECK
          </span>
          <h3 className="font-display mt-2 text-base font-extrabold">
            No Direct Rail Link at {selectedStop.shortName}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Direct metro relief transfers are available at major interchange hubs along this
            corridor to offload crowded trunk buses during peak waves.
          </p>
        </div>

        {nearestHub && (
          <button
            type="button"
            onClick={() => onJumpToStop(nearestHub.id)}
            className="tactile-btn mt-4 inline-flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-left text-xs font-extrabold text-indigo-800 hover:bg-indigo-100/80 dark:border-indigo-800/70 dark:bg-indigo-950/40 dark:text-cyan-300"
          >
            <span>
              Inspect Nearest Hub: {nearestHub.shortName} ({nearestHub.metroInterchange?.stationName})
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
            SMART INTERCHANGE OPTION
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${lineBadge}`}>
            {interchange.line}
          </span>
        </div>

        <h3 className="font-display mt-2 text-lg font-extrabold">{interchange.stationName}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          When bus queues spike at {selectedStop.shortName}, shifting long-haul riders onto rail
          cuts bus corridor dwell times and lowers overcrowding downstream.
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
            Congestion Saved
          </span>
          <p className="font-mono-timer mt-1 text-base font-extrabold text-emerald-600 dark:text-emerald-400">
            ~{interchange.timeSavedMinutes} min
          </p>
        </div>
      </div>
    </div>
  );
};
