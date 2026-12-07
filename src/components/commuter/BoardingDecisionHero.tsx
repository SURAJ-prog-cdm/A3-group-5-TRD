import React from 'react';
import { ArrowRight, CheckCircle2, Clock, MapPin, Sparkles, Users } from 'lucide-react';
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

function getBandStyle(band: StopArrivalOption['loadBand']): string {
  if (band === 'COMFORTABLE') {
    return 'bg-emerald-500/20 text-emerald-100 border-emerald-300/40';
  }
  if (band === 'STANDING') {
    return 'bg-amber-400/25 text-amber-50 border-amber-200/45';
  }
  return 'bg-rose-500/35 text-rose-50 border-rose-200/50';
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
  const topArrivals = arrivals.slice(0, 3);
  const canShiftCohort =
    recommendation?.action === 'WAIT_FOR_TRAILING' && selectedStop.waitingPassengers > 0;

  return (
    <section className="electric-hero rounded-3xl p-5 text-white sm:p-6">
      <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
        {/* Left: Stop Selector + Smart Decision Guidance */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold tracking-wide backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-cyan-200" />
              COMMUTER DECISION RADAR
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/25 px-3 py-1 font-mono-timer text-xs font-bold">
              <Users className="h-3.5 w-3.5 text-cyan-200" />
              {selectedStop.waitingPassengers} waiting at stop
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="commuter-stop-select"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-100"
            >
              <MapPin className="h-4 w-4 text-cyan-200" />
              My Boarding Stop:
            </label>
            <select
              id="commuter-stop-select"
              value={selectedStop.id}
              onChange={(e) => onSelectStop(e.target.value)}
              className="rounded-xl border border-white/25 bg-slate-950/30 px-3 py-1.5 text-sm font-extrabold text-white backdrop-blur-md outline-none focus:border-cyan-200"
            >
              {stops.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                  {s.sequence}. {s.name} ({s.waitingPassengers} waiting)
                </option>
              ))}
            </select>
          </div>

          {recommendation && (
            <div className="rounded-2xl border border-white/20 bg-slate-950/20 p-4 backdrop-blur-md">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-200" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-extrabold tracking-tight sm:text-lg">
                    {recommendation.headline}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-indigo-100 sm:text-sm">
                    {recommendation.rationale}
                  </p>
                </div>
              </div>

              {recommendation.action === 'WAIT_FOR_TRAILING' && (
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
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
                    className="tactile-btn inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-indigo-700 shadow-lg hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    Choose {recommendation.recommendedArrival.bus.label} (+Shift Waiting Cohort)
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-timer text-[11px] font-bold text-cyan-100">
                    +{recommendation.extraWaitMinutes} min wait · -{recommendation.comfortGainPct}%
                    crowd load
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Next Arriving Buses */}
        <div className="space-y-2.5 lg:col-span-5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-100">
            Incoming Buses to {selectedStop.shortName}
          </p>
          {topArrivals.map((option, idx) => {
            const isSelected = option.bus.id === selectedBusId;
            const isRecommended = recommendation?.recommendedArrival.bus.id === option.bus.id;
            return (
              <button
                key={option.bus.id}
                type="button"
                onClick={() => onSelectBus(option.bus.id)}
                className={`tactile-btn flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-all ${
                  isSelected
                    ? 'border-white bg-white/22 shadow-md'
                    : 'border-white/15 bg-slate-950/20 hover:bg-white/14'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-extrabold">{option.bus.label}</span>
                    {idx === 0 && (
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                        NEXT
                      </span>
                    )}
                    {isRecommended && (
                      <span className="rounded-full bg-emerald-400/25 px-2 py-0.5 text-[10px] font-extrabold text-emerald-100">
                        BEST CHOICE
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-indigo-100">
                    {option.seatsRemaining > 0
                      ? `${option.seatsRemaining} seats free`
                      : 'Standing room / near capacity'}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono-timer text-[11px] font-extrabold ${getBandStyle(option.loadBand)}`}
                  >
                    {option.occupancyPct}%
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-slate-950/35 px-2.5 py-1 font-mono-timer text-xs font-extrabold">
                    <Clock className="h-3 w-3 text-cyan-200" />
                    {option.etaMinutes}m
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
