import { CORRIDORS, SCENARIO_PRESETS } from '../data/corridors.ts';
import type {
  BusUnit,
  ComparisonMetrics,
  CorridorDefinition,
  CorridorId,
  FleetWorldState,
  InterventionFlags,
  ModelAssumptions,
  ScenarioPresetId,
  SimulationState,
  StopState,
  TickSnapshot,
  WorldSummaryMetrics,
} from '../types/transit.ts';

export const DEFAULT_MODEL_ASSUMPTIONS: ModelAssumptions = {
  standardCapacity: 50,
  seatedCapacity: 34,
  comfortableStanding: 16,
  softSmartCap: 55,
  crushUnregulatedCap: 65,
  avoidedCrushModeShiftRate: 0.15,
  avgTripKm: 6,
  co2KgPerVehicleKm: 0.14,
  dailyServiceHoursFactor: 18,
};

const WARMUP_TICKS = 25;
const MAX_HISTORY_LENGTH = 45;
const BASE_PROGRESS_PER_TICK = 0.24;
const MINUTES_PER_STOP_SEGMENT = 2.5;

function cloneStops(corridor: CorridorDefinition): StopState[] {
  return corridor.stops.map((stop, idx) => ({
    ...stop,
    sequence: idx + 1,
    waitingPassengers: Math.round(5 * stop.demandWeight),
    ticksSinceLastService: (idx * 2) % 5,
    deferredToTrailing: 0,
    skippedCount: 0,
  }));
}

function distributePassengersToStops(
  alightingByStop: Record<string, number>,
  stops: ReadonlyArray<{ id: string }>,
  fromStopIndex: number,
  count: number
): void {
  if (count <= 0 || stops.length === 0) return;
  const n = stops.length;
  const offsets = [2, 3, 4, 5];
  let remaining = count;
  for (let i = 0; i < offsets.length && remaining > 0; i++) {
    const destStop = stops[(fromStopIndex + offsets[i]) % n];
    const share =
      i === offsets.length - 1
        ? remaining
        : Math.max(0, Math.round((remaining * (offsets.length - i)) / ((offsets.length - i + 1) * 1.4)));
    const assigned = Math.min(remaining, share);
    if (assigned > 0) {
      alightingByStop[destStop.id] = (alightingByStop[destStop.id] ?? 0) + assigned;
      remaining -= assigned;
    }
  }
}

function createInitialAlightingMap(
  corridor: CorridorDefinition,
  startStopIndex: number,
  passengers: number
): Record<string, number> {
  const map: Record<string, number> = {};
  distributePassengersToStops(map, corridor.stops, startStopIndex, passengers);
  return map;
}

function cloneInitialBuses(corridor: CorridorDefinition): BusUnit[] {
  return corridor.initialBuses.map((seed) => ({
    id: seed.id,
    label: seed.label,
    registrationNo: seed.registrationNo,
    isRelief: false,
    currentStopIndex: seed.startStopIndex,
    segmentProgress: seed.startProgress,
    passengers: seed.initialPassengers,
    standardCapacity: DEFAULT_MODEL_ASSUMPTIONS.standardCapacity,
    seatedCapacity: DEFAULT_MODEL_ASSUMPTIONS.seatedCapacity,
    comfortableStanding: DEFAULT_MODEL_ASSUMPTIONS.comfortableStanding,
    speedKmh: 30,
    status: 'MOVING',
    dwellTicksRemaining: 0,
    holdTicksRemaining: 0,
    skippingStopIds: [],
    alightingByStop: createInitialAlightingMap(
      corridor,
      seed.startStopIndex,
      seed.initialPassengers
    ),
    colorHex: seed.colorHex,
  }));
}

function createWorldState(
  corridor: CorridorDefinition,
  interventions: InterventionFlags
): FleetWorldState {
  return {
    tick: 0,
    stops: cloneStops(corridor),
    buses: cloneInitialBuses(corridor),
    interventions: { ...interventions },
    totalBoarded: 0,
    comfortBoarded: 0,
    crushBoarded: 0,
    overcrowdedBusSamples: 0,
    totalBusSamples: 0,
    waitMinutesAccumulator: 0,
    waitSampleCount: 0,
    voluntaryDeferrals: 0,
    history: [],
  };
}

function deterministicStopInflow(
  corridorId: CorridorId,
  stopIdx: number,
  tick: number,
  demandWeight: number,
  demandMultiplier: number,
  interchangeBoost: number,
  hasInterchange: boolean
): number {
  const corridorSeed = corridorId === '101' ? 11 : corridorId === '204' ? 23 : 37;
  const wave =
    0.8 +
    0.45 * Math.sin((tick + stopIdx * 3 + corridorSeed) * 0.35) +
    0.15 * Math.cos((tick * 2 + stopIdx) * 0.21);
  const boost = hasInterchange ? interchangeBoost : 1;
  const raw = 0.68 * demandWeight * demandMultiplier * boost * wave;
  const fractional = raw - Math.floor(raw);
  const dither = ((tick * 7 + stopIdx * 3 + corridorSeed) % 10) / 10 < fractional ? 1 : 0;
  return Math.max(0, Math.floor(raw) + dither);
}

function getBusLoopPosition(bus: BusUnit, stopsCount: number): number {
  return (bus.currentStopIndex + bus.segmentProgress) % stopsCount;
}

function getForwardGapStops(fromPos: number, toPos: number, stopsCount: number): number {
  const diff = (toPos - fromPos + stopsCount) % stopsCount;
  return diff < 0.0001 ? 0 : diff;
}

function findNearestTrailingBus(
  leadBus: BusUnit,
  buses: BusUnit[],
  stopsCount: number
): { bus: BusUnit; gapMinutes: number; loadPct: number } | null {
  const leadPos = getBusLoopPosition(leadBus, stopsCount);
  let best: { bus: BusUnit; gapMinutes: number; loadPct: number } | null = null;
  for (const candidate of buses) {
    if (candidate.id === leadBus.id) continue;
    const candPos = getBusLoopPosition(candidate, stopsCount);
    const gapStops = getForwardGapStops(candPos, leadPos, stopsCount);
    const gapMinutes = gapStops === 0 ? 0.5 : gapStops * MINUTES_PER_STOP_SEGMENT;
    if (!best || gapMinutes < best.gapMinutes) {
      best = {
        bus: candidate,
        gapMinutes,
        loadPct: Math.round((candidate.passengers / candidate.standardCapacity) * 100),
      };
    }
  }
  return best;
}

function findNearestLeadGapStops(bus: BusUnit, buses: BusUnit[], stopsCount: number): number {
  if (buses.length <= 1) return stopsCount;
  const myPos = getBusLoopPosition(bus, stopsCount);
  let minGap = stopsCount;
  for (const other of buses) {
    if (other.id === bus.id) continue;
    const otherPos = getBusLoopPosition(other, stopsCount);
    const gap = getForwardGapStops(myPos, otherPos, stopsCount);
    if (gap < minGap) {
      minGap = gap;
    }
  }
  return minGap;
}

function computeHeadwayIrregularityPenalty(buses: BusUnit[], stopsCount: number): number {
  if (buses.length <= 1) return 0;
  const targetGap = stopsCount / buses.length;
  let sqDiffSum = 0;
  for (const bus of buses) {
    const gap = findNearestLeadGapStops(bus, buses, stopsCount);
    const diff = gap - targetGap;
    sqDiffSum += diff * diff;
  }
  const varianceRatio = sqDiffSum / buses.length / Math.max(1, targetGap * targetGap);
  // Classic Waiting Time Paradox: E[W] = (H/2) * (1 + Var(H)/E[H]^2)
  return Number((varianceRatio * 4.2).toFixed(2));
}

function stepWorld(
  world: FleetWorldState,
  corridor: CorridorDefinition,
  demandMultiplier: number,
  interchangeBoost: number
): FleetWorldState {
  const nextTick = world.tick + 1;
  const stopsCount = corridor.stops.length;
  const stops: StopState[] = world.stops.map((s, idx) => {
    const inflow = deterministicStopInflow(
      corridor.id,
      idx,
      nextTick,
      s.demandWeight,
      demandMultiplier,
      interchangeBoost,
      Boolean(s.metroInterchange)
    );
    return {
      ...s,
      waitingPassengers: Math.min(60, s.waitingPassengers + inflow),
      ticksSinceLastService: s.ticksSinceLastService + 1,
    };
  });

  const buses: BusUnit[] = world.buses.map((b) => ({
    ...b,
    skippingStopIds: [...b.skippingStopIds],
    alightingByStop: { ...b.alightingByStop },
  }));

  const targetHeadwayStops = stopsCount / Math.max(1, buses.length);
  const hasBottleneckDownstream = stops.some((s) => s.waitingPassengers >= 12);

  let totalBoarded = world.totalBoarded;
  let comfortBoarded = world.comfortBoarded;
  let crushBoarded = world.crushBoarded;
  let voluntaryDeferrals = world.voluntaryDeferrals;

  for (const bus of buses) {
    if (bus.holdTicksRemaining > 0) {
      bus.holdTicksRemaining -= 1;
      bus.status = 'HEADWAY_HOLD';
      bus.speedKmh = 0;
      continue;
    }

    if (bus.dwellTicksRemaining > 0) {
      bus.dwellTicksRemaining -= 1;
      bus.status = bus.isRelief ? 'RELIEF_ACTIVE' : 'BOARDING';
      bus.speedKmh = 0;
      continue;
    }

    const leadGapStops = findNearestLeadGapStops(bus, buses, stopsCount);
    const greenWaveFactor =
      world.interventions.antiBunchingEnabled && leadGapStops > targetHeadwayStops * 1.15
        ? 1.18
        : 1.0;

    // Crowded unregulated buses dwell and crawl slower while lightly-loaded trailing buses catch up
    const loadPctBeforeMove = (bus.passengers / bus.standardCapacity) * 100;
    const crowdDrag = !world.interventions.antiBunchingEnabled
      ? loadPctBeforeMove > 80
        ? 0.68
        : loadPctBeforeMove < 45
          ? 1.12
          : 1.0
      : 1.0;

    const nextProgress = bus.segmentProgress + BASE_PROGRESS_PER_TICK * greenWaveFactor * crowdDrag;

    if (nextProgress < 1) {
      bus.segmentProgress = Number(nextProgress.toFixed(3));
      bus.status = bus.isRelief ? 'RELIEF_ACTIVE' : 'MOVING';
      bus.speedKmh = Math.round(28 * greenWaveFactor * crowdDrag);
      continue;
    }

    // Arrived at next stop
    const nextStopIdx = (bus.currentStopIndex + 1) % stopsCount;
    bus.currentStopIndex = nextStopIdx;
    bus.segmentProgress = 0;
    const stop = stops[nextStopIdx];

    const scheduledAlight = bus.alightingByStop[stop.id] ?? 0;
    const currentLoadPct = (bus.passengers / bus.standardCapacity) * 100;
    const trailing = findNearestTrailingBus(bus, buses, stopsCount);
    const trailingEtaTicks = trailing
      ? Math.ceil(trailing.gapMinutes / (BASE_PROGRESS_PER_TICK * MINUTES_PER_STOP_SEGMENT))
      : 99;

    const shouldSkipStop =
      world.interventions.skipStopEnabled &&
      currentLoadPct < 45 &&
      hasBottleneckDownstream &&
      stop.waitingPassengers < 4 &&
      scheduledAlight === 0 &&
      stop.ticksSinceLastService + trailingEtaTicks <= 10;

    if (shouldSkipStop) {
      stop.skippedCount += 1;
      if (!bus.skippingStopIds.includes(stop.id)) {
        bus.skippingStopIds.push(stop.id);
      }
      bus.status = 'EXPRESS_SKIP';
      bus.speedKmh = 36;
      continue;
    }

    // Service this stop
    stop.ticksSinceLastService = 0;
    bus.skippingStopIds = bus.skippingStopIds.filter((id) => id !== stop.id);

    // 1) Exact alighting from scheduled destination map
    const totalAlight = Math.min(bus.passengers, scheduledAlight);
    bus.passengers = Math.max(0, bus.passengers - totalAlight);
    bus.alightingByStop[stop.id] = 0;

    // 2) Boarding & Smart Nudges
    const projectedLoadPct =
      ((bus.passengers + stop.waitingPassengers) / bus.standardCapacity) * 100;
    const shouldNudgeDefer =
      world.interventions.nudgesEnabled &&
      projectedLoadPct > 75 &&
      trailing !== null &&
      trailing.gapMinutes <= 9.0 &&
      trailing.loadPct < 78 &&
      stop.waitingPassengers > 1;

    let willingToBoard = stop.waitingPassengers;
    if (shouldNudgeDefer) {
      const deferred = Math.max(1, Math.floor(stop.waitingPassengers * 0.5));
      willingToBoard = Math.max(1, stop.waitingPassengers - deferred);
      stop.deferredToTrailing += deferred;
      voluntaryDeferrals += deferred;
    }

    const cap = world.interventions.nudgesEnabled
      ? DEFAULT_MODEL_ASSUMPTIONS.softSmartCap
      : DEFAULT_MODEL_ASSUMPTIONS.crushUnregulatedCap;
    const availableSpace = Math.max(0, cap - bus.passengers);
    const boarded = Math.min(willingToBoard, availableSpace);

    if (boarded > 0) {
      const comfortableSpace = Math.max(
        0,
        DEFAULT_MODEL_ASSUMPTIONS.standardCapacity - bus.passengers
      );
      const boardedComfort = Math.min(boarded, comfortableSpace);
      const boardedCrush = boarded - boardedComfort;
      totalBoarded += boarded;
      comfortBoarded += boardedComfort;
      crushBoarded += boardedCrush;

      bus.passengers += boarded;
      stop.waitingPassengers = Math.max(0, stop.waitingPassengers - boarded);
      distributePassengersToStops(bus.alightingByStop, stops, nextStopIdx, boarded);
    }

    // 3) Dwell time + Anti-Bunching Headway Control
    const postBoardLoadPct = (bus.passengers / bus.standardCapacity) * 100;
    bus.dwellTicksRemaining = Math.min(
      3,
      Math.floor(boarded / 6) + (postBoardLoadPct > 85 && !world.interventions.antiBunchingEnabled ? 1 : 0)
    );

    const updatedLeadGap = findNearestLeadGapStops(bus, buses, stopsCount);
    if (
      world.interventions.antiBunchingEnabled &&
      buses.length > 1 &&
      updatedLeadGap < targetHeadwayStops * 0.55
    ) {
      bus.holdTicksRemaining = 2;
      bus.status = 'HEADWAY_HOLD';
      bus.speedKmh = 0;
    } else {
      bus.status = bus.isRelief ? 'RELIEF_ACTIVE' : 'BOARDING';
      bus.speedKmh = 0;
    }
  }

  // Record tick metrics
  const occupancies = buses.map((b) => Math.round((b.passengers / b.standardCapacity) * 100));
  const peakOccupancyPct = occupancies.length > 0 ? Math.max(...occupancies) : 0;
  const avgOccupancyPct =
    occupancies.length > 0
      ? Math.round(occupancies.reduce((acc, v) => acc + v, 0) / occupancies.length)
      : 0;
  const overcrowdedCount = occupancies.filter((pct) => pct > 85).length;
  const overcrowdedBusPct =
    buses.length > 0 ? Math.round((overcrowdedCount / buses.length) * 100) : 0;

  const totalWaiting = stops.reduce((acc, s) => acc + s.waitingPassengers, 0);
  const baseHalfHeadwayMin = (corridor.targetHeadwayMinutes / 2) * (4 / Math.max(1, buses.length));
  const irregularityPenalty = computeHeadwayIrregularityPenalty(buses, stopsCount);
  const dwellDelayPenalty = world.interventions.nudgesEnabled ? 0 : 0.7;
  const avgWaitMinutes = Number(
    Math.min(
      18,
      Math.max(
        1.8,
        baseHalfHeadwayMin +
          (totalWaiting / stopsCount) * 0.28 +
          irregularityPenalty +
          dwellDelayPenalty
      )
    ).toFixed(1)
  );

  const snapshot: TickSnapshot = {
    tick: nextTick,
    avgWaitMinutes,
    peakOccupancyPct,
    avgOccupancyPct,
    overcrowdedBusPct,
  };

  return {
    tick: nextTick,
    stops,
    buses,
    interventions: { ...world.interventions },
    totalBoarded,
    comfortBoarded,
    crushBoarded,
    overcrowdedBusSamples: world.overcrowdedBusSamples + overcrowdedCount,
    totalBusSamples: world.totalBusSamples + buses.length,
    waitMinutesAccumulator: world.waitMinutesAccumulator + avgWaitMinutes,
    waitSampleCount: world.waitSampleCount + 1,
    voluntaryDeferrals,
    history: [...world.history.slice(-(MAX_HISTORY_LENGTH - 1)), snapshot],
  };
}

function prewarmState(state: SimulationState, ticks: number): SimulationState {
  let current = state;
  for (let i = 0; i < ticks; i++) {
    current = stepSimulation(current);
  }
  return current;
}

export function createSimulationState(
  corridorId: CorridorId,
  presetId: ScenarioPresetId = 'BALANCED_SMART'
): SimulationState {
  const corridor = CORRIDORS[corridorId];
  const preset = SCENARIO_PRESETS[presetId];
  const initial: SimulationState = {
    corridorId,
    presetId,
    demandMultiplier: preset.demandMultiplier,
    interchangeBoost: preset.interchangeBoost,
    surgeActive: presetId === 'UNREGULATED_RUSH',
    active: createWorldState(corridor, preset.interventions),
    shadow: createWorldState(corridor, {
      nudgesEnabled: false,
      antiBunchingEnabled: false,
      skipStopEnabled: false,
    }),
    commuterSmartShiftsCount: 0,
  };
  return prewarmState(initial, WARMUP_TICKS);
}

export function stepSimulation(state: SimulationState): SimulationState {
  const corridor = CORRIDORS[state.corridorId];
  return {
    ...state,
    active: stepWorld(state.active, corridor, state.demandMultiplier, state.interchangeBoost),
    shadow: stepWorld(state.shadow, corridor, state.demandMultiplier, state.interchangeBoost),
  };
}

export function setInterventions(
  state: SimulationState,
  patch: Partial<InterventionFlags>
): SimulationState {
  return {
    ...state,
    active: {
      ...state.active,
      interventions: {
        ...state.active.interventions,
        ...patch,
      },
    },
  };
}

export function applyScenarioPreset(
  state: SimulationState,
  presetId: ScenarioPresetId
): SimulationState {
  return createSimulationState(state.corridorId, presetId);
}

export function triggerDemandSurge(state: SimulationState): SimulationState {
  const nextMultiplier = state.surgeActive
    ? state.demandMultiplier
    : Number((state.demandMultiplier * 1.45).toFixed(2));
  const boostStopDemand = (world: FleetWorldState): FleetWorldState => ({
    ...world,
    stops: world.stops.map((s) => ({
      ...s,
      waitingPassengers: Math.min(60, s.waitingPassengers + Math.round(5 * s.demandWeight)),
    })),
  });
  return {
    ...state,
    surgeActive: true,
    demandMultiplier: nextMultiplier,
    active: boostStopDemand(state.active),
    shadow: boostStopDemand(state.shadow),
  };
}

export function dispatchReliefBus(state: SimulationState): SimulationState {
  if (state.active.buses.some((b) => b.id === 'R1')) {
    return state;
  }
  const corridor = CORRIDORS[state.corridorId];
  const stopsCount = corridor.stops.length;
  let worstStopIdx = 0;
  let worstQueue = -1;
  state.active.stops.forEach((s, idx) => {
    if (s.waitingPassengers > worstQueue) {
      worstQueue = s.waitingPassengers;
      worstStopIdx = idx;
    }
  });
  const spawnStopIdx = (worstStopIdx - 2 + stopsCount) % stopsCount;
  const reliefBus: BusUnit = {
    id: 'R1',
    label: `Relief ${state.corridorId}-R1`,
    registrationNo: `TG-09-EV-${state.corridorId}R`,
    isRelief: true,
    currentStopIndex: spawnStopIdx,
    segmentProgress: 0.15,
    passengers: 0,
    standardCapacity: DEFAULT_MODEL_ASSUMPTIONS.standardCapacity,
    seatedCapacity: DEFAULT_MODEL_ASSUMPTIONS.seatedCapacity,
    comfortableStanding: DEFAULT_MODEL_ASSUMPTIONS.comfortableStanding,
    speedKmh: 34,
    status: 'RELIEF_ACTIVE',
    dwellTicksRemaining: 0,
    holdTicksRemaining: 0,
    skippingStopIds: [],
    alightingByStop: {},
    colorHex: '#0EA5E9',
  };
  return {
    ...state,
    active: {
      ...state.active,
      buses: [...state.active.buses, reliefBus],
    },
  };
}

export function recallReliefBus(state: SimulationState): SimulationState {
  return {
    ...state,
    active: {
      ...state.active,
      buses: state.active.buses.filter((b) => b.id !== 'R1'),
    },
  };
}

function summarizeWorld(world: FleetWorldState): WorldSummaryMetrics {
  const latest = world.history[world.history.length - 1];
  const avgWaitMinutes =
    world.waitSampleCount > 0
      ? Number((world.waitMinutesAccumulator / world.waitSampleCount).toFixed(1))
      : latest?.avgWaitMinutes ?? 0;

  const occupancies = world.buses.map((b) =>
    Math.round((b.passengers / b.standardCapacity) * 100)
  );
  const peakOccupancyPct = occupancies.length > 0 ? Math.max(...occupancies) : 0;
  const avgOccupancyPct =
    occupancies.length > 0
      ? Math.round(occupancies.reduce((acc, v) => acc + v, 0) / occupancies.length)
      : 0;

  const overcrowdedRatePct =
    world.totalBusSamples > 0
      ? Math.round((world.overcrowdedBusSamples / world.totalBusSamples) * 100)
      : 0;

  const comfortRidePct =
    world.totalBoarded > 0 ? Math.round((world.comfortBoarded / world.totalBoarded) * 100) : 100;

  const totalWaitingNow = world.stops.reduce((acc, s) => acc + s.waitingPassengers, 0);

  return {
    avgWaitMinutes,
    peakOccupancyPct,
    avgOccupancyPct,
    overcrowdedRatePct,
    comfortRidePct,
    totalWaitingNow,
  };
}

export function computeComparisonMetrics(state: SimulationState): ComparisonMetrics {
  const active = summarizeWorld(state.active);
  const shadow = summarizeWorld(state.shadow);

  const waitReductionPct =
    shadow.avgWaitMinutes > 0
      ? Math.max(
          0,
          Math.round(((shadow.avgWaitMinutes - active.avgWaitMinutes) / shadow.avgWaitMinutes) * 100)
        )
      : 0;

  const overcrowdingReductionPct =
    shadow.overcrowdedRatePct > 0
      ? Math.max(
          0,
          Math.round(
            ((shadow.overcrowdedRatePct - active.overcrowdedRatePct) / shadow.overcrowdedRatePct) *
              100
          )
        )
      : 0;

  const comfortGainPts = active.comfortRidePct - shadow.comfortRidePct;

  const avoidedCrushRiders = Math.max(
    0,
    state.shadow.crushBoarded - state.active.crushBoarded + state.commuterSmartShiftsCount * 2
  );
  const retainedDailyCommuters = Math.round(
    avoidedCrushRiders *
      DEFAULT_MODEL_ASSUMPTIONS.avoidedCrushModeShiftRate *
      DEFAULT_MODEL_ASSUMPTIONS.dailyServiceHoursFactor
  );
  const estimatedDailyCo2SavedKg = Number(
    (
      retainedDailyCommuters *
      DEFAULT_MODEL_ASSUMPTIONS.avgTripKm *
      DEFAULT_MODEL_ASSUMPTIONS.co2KgPerVehicleKm
    ).toFixed(1)
  );

  return {
    active,
    shadow,
    waitReductionPct,
    overcrowdingReductionPct,
    comfortGainPts,
    estimatedDailyCo2SavedKg,
    retainedDailyCommuters,
    assumptions: DEFAULT_MODEL_ASSUMPTIONS,
  };
}
