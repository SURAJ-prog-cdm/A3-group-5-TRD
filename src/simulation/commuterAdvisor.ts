import type { BusUnit, SimulationState, StopState } from '../types/transit.ts';

export type LoadBand = 'COMFORTABLE' | 'STANDING' | 'PACKED';

export interface StopArrivalOption {
  bus: BusUnit;
  etaMinutes: number;
  occupancyPct: number;
  seatsRemaining: number;
  loadBand: LoadBand;
}

export interface BoardingRecommendation {
  action: 'BOARD_NOW' | 'WAIT_FOR_TRAILING';
  headline: string;
  rationale: string;
  primaryArrival: StopArrivalOption;
  recommendedArrival: StopArrivalOption;
  extraWaitMinutes: number;
  comfortGainPct: number;
}

export function getLoadBand(occupancyPct: number): LoadBand {
  if (occupancyPct <= 60) return 'COMFORTABLE';
  if (occupancyPct <= 85) return 'STANDING';
  return 'PACKED';
}

export function getArrivalsForStop(
  buses: BusUnit[],
  stopsCount: number,
  stopIndex: number
): StopArrivalOption[] {
  if (stopsCount <= 0 || buses.length === 0) return [];
  const options: StopArrivalOption[] = buses.map((bus) => {
    const busPos = (bus.currentStopIndex + bus.segmentProgress) % stopsCount;
    const rawStopsAway = (stopIndex - busPos + stopsCount) % stopsCount;
    const isAtStop = rawStopsAway < 0.05;
    const etaMinutes = isAtStop ? 0.5 : Number(Math.max(0.8, rawStopsAway * 2.5).toFixed(1));
    const occupancyPct = Math.round((bus.passengers / bus.standardCapacity) * 100);
    const seatsRemaining = Math.max(0, bus.seatedCapacity - bus.passengers);
    return {
      bus,
      etaMinutes,
      occupancyPct,
      seatsRemaining,
      loadBand: getLoadBand(occupancyPct),
    };
  });

  return options.sort((a, b) => a.etaMinutes - b.etaMinutes);
}

export function evaluateBoardingDecision(
  buses: BusUnit[],
  stopsCount: number,
  stopIndex: number
): BoardingRecommendation | null {
  const arrivals = getArrivalsForStop(buses, stopsCount, stopIndex);
  if (arrivals.length === 0) return null;

  const primary = arrivals[0];
  if (primary.occupancyPct > 80) {
    const trailing = arrivals.slice(1).find((candidate) => {
      const extraWait = candidate.etaMinutes - primary.etaMinutes;
      return extraWait > 0 && extraWait <= 6 && candidate.occupancyPct <= 65;
    });

    if (trailing) {
      const extraWaitMinutes = Number((trailing.etaMinutes - primary.etaMinutes).toFixed(1));
      const comfortGainPct = Math.max(0, primary.occupancyPct - trailing.occupancyPct);
      return {
        action: 'WAIT_FOR_TRAILING',
        headline: `Skip Crowded ${primary.bus.label} — Wait ${extraWaitMinutes} min for ${trailing.bus.label}`,
        rationale: `${primary.bus.label} arrives in ${primary.etaMinutes} min at ${primary.occupancyPct}% (${primary.loadBand.toLowerCase()}). Waiting ${extraWaitMinutes} min lets you board ${trailing.bus.label} at ${trailing.occupancyPct}% with ${trailing.seatsRemaining} seats free.`,
        primaryArrival: primary,
        recommendedArrival: trailing,
        extraWaitMinutes,
        comfortGainPct,
      };
    }
  }

  return {
    action: 'BOARD_NOW',
    headline:
      primary.occupancyPct <= 60
        ? `Board ${primary.bus.label} Now — Comfortable Seating Available`
        : primary.occupancyPct <= 85
          ? `Board ${primary.bus.label} Now — Moderate Standing Load`
          : `Board ${primary.bus.label} — No Quieter Bus Within 6 min`,
    rationale:
      primary.seatsRemaining > 0
        ? `${primary.bus.label} arrives in ${primary.etaMinutes} min at ${primary.occupancyPct}% load with ${primary.seatsRemaining} seats available.`
        : `${primary.bus.label} arrives in ${primary.etaMinutes} min at ${primary.occupancyPct}% load; no less-crowded trailing bus is within 6 minutes.`,
    primaryArrival: primary,
    recommendedArrival: primary,
    extraWaitMinutes: 0,
    comfortGainPct: 0,
  };
}

export function shiftWaitingCohort(
  state: SimulationState,
  stopId: string,
  _fromBusId: string,
  toBusId: string,
  maxShift = 8
): { state: SimulationState; shiftedCount: number } {
  const stops = state.active.stops;
  const stopIdx = stops.findIndex((s) => s.id === stopId);
  const targetBus = state.active.buses.find((b) => b.id === toBusId);
  if (stopIdx < 0 || !targetBus || maxShift <= 0) {
    return { state, shiftedCount: 0 };
  }
  const stop = stops[stopIdx];
  const targetCap = targetBus.standardCapacity + 5;
  const targetRoom = Math.max(0, targetCap - targetBus.passengers);
  const shiftedCount = Math.min(maxShift, Math.max(0, stop.waitingPassengers), targetRoom);
  if (shiftedCount <= 0) {
    return { state, shiftedCount: 0 };
  }

  const nextStops = stops.map((s, idx) =>
    idx === stopIdx
      ? {
          ...s,
          waitingPassengers: Math.max(0, s.waitingPassengers - shiftedCount),
          deferredToTrailing: s.deferredToTrailing + shiftedCount,
        }
      : s
  );

  const nextBuses = state.active.buses.map((b) => {
    if (b.id !== toBusId) return b;
    const nextAlighting = { ...b.alightingByStop };
    const offsets = [2, 3, 4];
    let remaining = shiftedCount;
    for (let i = 0; i < offsets.length && remaining > 0; i++) {
      const dest = stops[(stopIdx + offsets[i]) % stops.length];
      const chunk =
        i === offsets.length - 1 ? remaining : Math.round(remaining / (offsets.length - i));
      nextAlighting[dest.id] = (nextAlighting[dest.id] ?? 0) + chunk;
      remaining -= chunk;
    }
    return {
      ...b,
      passengers: b.passengers + shiftedCount,
      alightingByStop: nextAlighting,
    };
  });

  const comfortableAdded = Math.min(
    shiftedCount,
    Math.max(0, targetBus.standardCapacity - targetBus.passengers)
  );

  return {
    shiftedCount,
    state: {
      ...state,
      commuterSmartShiftsCount: state.commuterSmartShiftsCount + 1,
      active: {
        ...state.active,
        stops: nextStops,
        buses: nextBuses,
        voluntaryDeferrals: state.active.voluntaryDeferrals + shiftedCount,
        comfortBoarded: state.active.comfortBoarded + comfortableAdded,
        totalBoarded: state.active.totalBoarded + shiftedCount,
      },
    },
  };
}

export function predictNextStopsLoad(
  bus: BusUnit,
  stops: StopState[],
  count = 3
): Array<{ stopName: string; projectedPct: number }> {
  if (stops.length === 0 || count <= 0) return [];
  const results: Array<{ stopName: string; projectedPct: number }> = [];
  let runningPassengers = bus.passengers;
  const n = stops.length;

  for (let offset = 1; offset <= count; offset++) {
    const stop = stops[(bus.currentStopIndex + offset) % n];
    const scheduledAlight = bus.alightingByStop[stop.id] ?? 0;
    const estAlight = Math.min(
      runningPassengers,
      scheduledAlight + Math.round(runningPassengers * stop.alightBias * 0.45)
    );
    runningPassengers = Math.max(0, runningPassengers - estAlight);
    const estBoard = Math.min(
      Math.max(0, stop.waitingPassengers),
      Math.max(0, bus.standardCapacity + 10 - runningPassengers)
    );
    runningPassengers = Math.min(Math.round(bus.standardCapacity * 1.3), runningPassengers + estBoard);
    const projectedPct = Math.min(
      130,
      Math.max(0, Math.round((runningPassengers / bus.standardCapacity) * 100))
    );
    results.push({
      stopName: stop.shortName || stop.name,
      projectedPct,
    });
  }

  return results;
}
