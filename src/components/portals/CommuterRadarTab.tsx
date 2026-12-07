import React from 'react';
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

  return (
    <div className="animate-panel-in space-y-5">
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

      <MultiBusCorridorMap
        corridor={corridor}
        buses={buses}
        stops={stops}
        selectedStopId={selectedStop.id}
        selectedBusId={selectedBus.id}
        onSelectStop={setSelectedStopId}
        onSelectBus={setSelectedBusId}
      />

      <div className="grid gap-5 lg:grid-cols-12">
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
    </div>
  );
};
