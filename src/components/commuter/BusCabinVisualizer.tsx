import React from 'react';
import { Armchair, Footprints, Gauge, ShieldAlert } from 'lucide-react';
import { predictNextStopsLoad } from '../../simulation/commuterAdvisor.ts';
import type { BusUnit, StopState } from '../../types/transit.ts';

interface BusCabinVisualizerProps {
  bus: BusUnit;
  stops: StopState[];
}

export const BusCabinVisualizer: React.FC<BusCabinVisualizerProps> = ({ bus, stops }) => {
  const occPct = Math.round((bus.passengers / bus.standardCapacity) * 100);
  const seatedFilled = Math.min(bus.passengers, bus.seatedCapacity);
  const standingFilled = Math.max(
    0,
    Math.min(bus.passengers - bus.seatedCapacity, bus.comfortableStanding)
  );
  const crushOverflow = Math.max(0, bus.passengers - bus.standardCapacity);
  const nextLoads = predictNextStopsLoad(bus, stops, 3);

  const badgeTone =
    occPct <= 60
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
      : occPct <= 85
        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';

  const statusLabel =
    occPct <= 60 ? 'Comfortable · Seats Open' : occPct <= 85 ? 'Filling · Standing Room' : 'Packed · Overcrowded';

  // Render 34 seats across 9 rows (rows 1-8 have 2+2=32 seats; back bench has 2 seats shown cleanly)
  const seatIndices = Array.from({ length: bus.seatedCapacity }, (_, i) => i);
  const standingIndices = Array.from({ length: bus.comfortableStanding }, (_, i) => i);

  return (
    <div className="prismatic-card rounded-3xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono-timer text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
            2D Live Cabin Occupancy · {bus.registrationNo}
          </p>
          <h3 className="font-display mt-0.5 text-lg font-extrabold">
            {bus.label} — {bus.passengers}/{bus.standardCapacity} Riders ({occPct}%)
          </h3>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${badgeTone}`}>
          {statusLabel}
        </span>
      </div>

      {/* Top-Down Bus Cabin Shell */}
      <div className="prismatic-subcard mt-4 rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <Armchair className="h-3.5 w-3.5 text-indigo-500" />
            Seated: {seatedFilled}/{bus.seatedCapacity}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Footprints className="h-3.5 w-3.5 text-amber-500" />
            Standing Aisle: {standingFilled}/{bus.comfortableStanding}
          </span>
          {crushOverflow > 0 ? (
            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              +{crushOverflow} Crush Overflow
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Gauge className="h-3.5 w-3.5 text-cyan-500" />
              {bus.speedKmh} km/h
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-12 sm:items-center">
          {/* Driver Cab */}
          <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-100/70 px-3 py-3 text-center dark:border-slate-700 dark:bg-slate-900/70 sm:col-span-2 sm:h-full">
            <div>
              <p className="font-mono-timer text-[10px] font-extrabold uppercase text-slate-500">
                CAB
              </p>
              <p className="mt-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                Front Door
              </p>
            </div>
          </div>

          {/* 2+2 Seats + Center Standing Aisle */}
          <div className="space-y-2 sm:col-span-10">
            <div className="grid grid-cols-9 gap-1.5" aria-label="Seated occupancy grid">
              {seatIndices.slice(0, 18).map((idx) => {
                const occupied = idx < seatedFilled;
                return (
                  <div
                    key={`top-${idx}`}
                    title={`Seat ${idx + 1}: ${occupied ? 'Occupied' : 'Free'}`}
                    className={`h-5 rounded-md border transition-colors ${
                      occupied
                        ? occPct > 85
                          ? 'border-rose-500 bg-rose-500/85'
                          : 'border-indigo-500 bg-indigo-500/85'
                        : 'border-emerald-300 bg-emerald-100/70 dark:border-emerald-800 dark:bg-emerald-950/40'
                    }`}
                  />
                );
              })}
            </div>

            {/* Center Standing Aisle */}
            <div
              className="flex flex-wrap items-center justify-between gap-1 rounded-xl border border-slate-200 bg-white/75 px-2.5 py-2 dark:border-slate-700 dark:bg-slate-950/60"
              aria-label="Standing aisle density"
            >
              <div className="flex flex-wrap items-center gap-1">
                {standingIndices.map((idx) => {
                  const occupied = idx < standingFilled;
                  return (
                    <span
                      key={`aisle-${idx}`}
                      className={`h-3 w-3 rounded-full transition-colors ${
                        occupied
                          ? crushOverflow > 0
                            ? 'bg-rose-500'
                            : 'bg-amber-500'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
              {crushOverflow > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 font-mono-timer text-[10px] font-extrabold text-white">
                  +{crushOverflow} CRUSH
                </span>
              )}
            </div>

            <div className="grid grid-cols-8 gap-1.5" aria-label="Lower row seated occupancy grid">
              {seatIndices.slice(18).map((idx) => {
                const occupied = idx < seatedFilled;
                return (
                  <div
                    key={`bot-${idx}`}
                    title={`Seat ${idx + 1}: ${occupied ? 'Occupied' : 'Free'}`}
                    className={`h-5 rounded-md border transition-colors ${
                      occupied
                        ? occPct > 85
                          ? 'border-rose-500 bg-rose-500/85'
                          : 'border-indigo-500 bg-indigo-500/85'
                        : 'border-emerald-300 bg-emerald-100/70 dark:border-emerald-800 dark:bg-emerald-950/40'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Next 3 Stops Load Prediction */}
      <div className="mt-4">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Predicted Load Over Next 3 Stops
        </p>
        <div className="mt-2 grid grid-cols-3 gap-2.5">
          {nextLoads.map((item) => {
            const barColor =
              item.projectedPct <= 60
                ? 'bg-emerald-500'
                : item.projectedPct <= 85
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
            return (
              <div key={item.stopName} className="prismatic-subcard rounded-xl p-2.5">
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                  <span className="truncate">{item.stopName}</span>
                  <span className="font-mono-timer">{item.projectedPct}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${Math.min(100, item.projectedPct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
