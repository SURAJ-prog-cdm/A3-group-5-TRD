import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { useTransitSim } from '../../context/TransitSimContext.tsx';
import { evaluateBoardingDecision, getArrivalsForStop } from '../../simulation/commuterAdvisor.ts';
import { MultiBusCorridorMap } from '../map/MultiBusCorridorMap.tsx';
import { BoardingDecisionHero } from '../commuter/BoardingDecisionHero.tsx';
import { BusCabinVisualizer } from '../commuter/BusCabinVisualizer.tsx';
import { MetroInterchangeCard } from '../commuter/MetroInterchangeCard.tsx';

export const CommuterRadarTab: React.FC = () => {
  const {
    simState,
    corridor,
    selectedStopId,
    setSelectedStopId,
    selectedBusId,
    setSelectedBusId,
    performCohortShift,
  } = useTransitSim();
  const [showDetails, setShowDetails] = useState(false);

  const stops = simState.active.stops;
  const buses = simState.active.buses;
  const selectedStopIdx = Math.max(
    0,
    stops.findIndex((s) => s.id === selectedStopId)
  );
  const selectedStop = stops[selectedStopIdx] || stops[0];
  const selectedBus = buses.find((b) => b.id === selectedBusId) || buses[0];

  const arrivals = getArrivalsForStop(buses, stops.length, selectedStopIdx);
  const recommendation = evaluateBoardingDecision(buses, stops.length, selectedStopIdx);
  const selectedBusOccPct = Math.round(
    (selectedBus.passengers / selectedBus.standardCapacity) * 100
  );

  return (
    <div className="animate-panel-in space-y-4">
      {/* Tier 1: Primary Boarding Decision Hero */}
      <BoardingDecisionHero
        stops={stops}
        selectedStop={selectedStop}
        onSelectStop={setSelectedStopId}
        arrivals={arrivals}
        recommendation={recommendation}
        selectedBusId={selectedBus.id}
        onSelectBus={setSelectedBusId}
        onShiftCohort={performCohortShift}
      />

      {/* Tier 2: Live Corridor Schematic */}
      <MultiBusCorridorMap
        corridor={corridor}
        buses={buses}
        stops={stops}
        selectedStopId={selectedStop.id}
        selectedBusId={selectedBus.id}
        onSelectStop={setSelectedStopId}
        onSelectBus={setSelectedBusId}
      />

      {/* Tier 3: Progressive Disclosure for Cabin Seats & Interchange */}
      <section className="prismatic-card rounded-3xl p-4 sm:p-5">
        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((v) => !v)}
          className="flex w-full cursor-pointer select-none items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-cyan-300">
              <Layers className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-extrabold">
                  Cabin Seat Map &amp; Metro Interchange
                </h3>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono-timer text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-cyan-300">
                  {selectedBus.label} · {selectedBusOccPct}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Optional detail view: inspect 2D seat layout, next-3-stops load, and rail transfer.
              </p>
            </div>
          </div>
          {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showDetails && (
          <div className="animate-panel-in mt-4 grid gap-4 border-t border-slate-200/75 pt-4 dark:border-[#2E3646] lg:grid-cols-12">
            <div className="lg:col-span-7">
              <BusCabinVisualizer bus={selectedBus} stops={stops} />
            </div>
            <div className="lg:col-span-5">
              <MetroInterchangeCard
                selectedStop={selectedStop}
                allStops={stops}
                onJumpToStop={setSelectedStopId}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
