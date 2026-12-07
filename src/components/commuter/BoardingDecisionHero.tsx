import React from 'react';
import { ArrowRight, Bus, MapPin, Users } from 'lucide-react';
import type { BoardingRecommendation, StopArrivalOption } from '../../simulation/commuterAdvisor.ts';
import type { StopState } from '../../types/transit.ts';

interface BoardingDecisionHeroProps {
  stops: StopState[];
  selectedStop: StopState;
  onSelectStop: (stopId: string) => void;
  arrivals: StopArrivalOption[];
  recommendation: BoardingRecommendation | null;
  selectedBusId: string;
  onSelectBus: (busId: string) => void;
  onShiftCohort: (stopId: string, fromBusId: string, toBusId: string) => void;
}

export const BoardingDecisionHero: React.FC<BoardingDecisionHeroProps> = ({
  stops,
  selectedStop,
  onSelectStop,
  arrivals,
  recommendation,
  selectedBusId,
  onSelectBus,
  onShiftCohort,
}) => {
  const nextArrival = arrivals[0];
  const canShiftCohort =
    recommendation?.action === 'WAIT_FOR_TRAILING' && selectedStop.waitingPassengers > 0;

  return (
    <section className="electric-hero rounded-3xl p-5 text-white sm:p-6">
      <div className="bg-futuristic-grid pointer-events-none absolute inset-0 opacity-20" />

      {/* Top Status Strip (Sreenidhi Express Pattern) */}
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/18 backdrop-blur-xs">
            <Bus className="h-4 w-4 text-white" />
          </span>
          <span className="font-display text-sm font-extrabold tracking-tight">
            {nextArrival ? nextArrival.bus.label : 'Corridor Live'}
          </span>
          {nextArrival && (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono-timer text-[10px] font-bold text-cyan-50 ring-1 ring-white/25">
              {nextArrival.bus.passengers}/{nextArrival.bus.standardCapacity} Onboard (
              {nextArrival.occupancyPct}%)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="commuter-stop-select">
            My Boarding Stop
          </label>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/16 px-3 py-1 text-xs font-bold backdrop-blur-xs">
            <MapPin className="h-3.5 w-3.5 text-cyan-200" />
            <select
              id="commuter-stop-select"
              value={selectedStop.id}
              onChange={(e) => onSelectStop(e.target.value)}
              className="bg-transparent text-xs font-extrabold text-white outline-none cursor-pointer"
            >
              {stops.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                  {s.sequence}. {s.shortName} ({s.waitingPassengers} wait)
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Split Metric Row (Exact Sreenidhi Express Priority Hierarchy) */}
      {recommendation && (
        <div className="relative mt-4 grid gap-3 rounded-2xl border border-white/15 bg-white/12 p-4 backdrop-blur-md sm:grid-cols-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-indigo-100/90">
              Next Bus ETA ({selectedStop.shortName}):
            </p>
            <p className="font-mono-timer mt-0.5 text-2xl font-black tracking-tight text-white">
              {recommendation.primaryArrival.etaMinutes} min
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-100/95">
              <Users className="h-3 w-3" />
              {selectedStop.waitingPassengers} waiting at stop ·{' '}
              {recommendation.primaryArrival.seatsRemaining} seats free
            </p>
          </div>

          <div className="min-w-0 sm:border-l sm:border-white/20 sm:pl-4">
            <p className="text-[11px] font-semibold text-indigo-100/90">Smart Boarding Choice:</p>
            <p className="mt-0.5 text-base font-extrabold leading-snug text-white">
              {recommendation.headline}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-cyan-100/95">
              {recommendation.action === 'WAIT_FOR_TRAILING'
                ? `+${recommendation.extraWaitMinutes}m wait saves ${recommendation.comfortGainPct}% crowd load`
                : 'Optimal load on incoming bus'}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Minimal Action Row */}
      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {arrivals.slice(0, 3).map((option) => {
            const active = option.bus.id === selectedBusId;
            return (
              <button
                key={option.bus.id}
                type="button"
                onClick={() => onSelectBus(option.bus.id)}
                className={`tactile-btn rounded-xl px-3 py-1.5 font-mono-timer text-[11px] font-bold transition ${
                  active
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {option.bus.isRelief ? 'R1' : option.bus.id} · {option.etaMinutes}m (
                {option.occupancyPct}%)
              </button>
            );
          })}
        </div>

        {recommendation?.action === 'WAIT_FOR_TRAILING' && (
          <button
            type="button"
            disabled={!canShiftCohort}
            onClick={() =>
              onShiftCohort(
                selectedStop.id,
                recommendation.primaryArrival.bus.id,
                recommendation.recommendedArrival.bus.id
              )
            }
            className="animate-electric-sheen tactile-btn relative inline-flex items-center gap-1.5 overflow-hidden rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#4F46E5] shadow-md hover:bg-indigo-50 disabled:opacity-55"
          >
            Choose {recommendation.recommendedArrival.bus.label} (+Shift Waiting Cohort)
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  );
};
