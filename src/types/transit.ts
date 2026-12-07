export type CorridorId = '101' | '204' | '308';

export type ScenarioPresetId =
  | 'BALANCED_SMART'
  | 'UNREGULATED_RUSH'
  | 'METRO_FEEDER_SURGE';

export type SimulationSpeed = 0 | 1 | 2 | 5;

export type BusStatus =
  | 'MOVING'
  | 'BOARDING'
  | 'HEADWAY_HOLD'
  | 'EXPRESS_SKIP'
  | 'RELIEF_ACTIVE';

export interface MetroInterchangeInfo {
  stationName: string;
  line: 'Red Line' | 'Blue Line' | 'Green Line';
  walkMinutes: number;
  timeSavedMinutes: number;
}

export interface StopDefinition {
  id: string;
  name: string;
  shortName: string;
  demandWeight: number;
  alightBias: number;
  metroInterchange?: MetroInterchangeInfo;
}

export interface StopState extends StopDefinition {
  sequence: number;
  waitingPassengers: number;
  ticksSinceLastService: number;
  deferredToTrailing: number;
  skippedCount: number;
}

export interface BusUnit {
  id: string;
  label: string;
  registrationNo: string;
  isRelief: boolean;
  currentStopIndex: number;
  segmentProgress: number;
  passengers: number;
  standardCapacity: number;
  seatedCapacity: number;
  comfortableStanding: number;
  speedKmh: number;
  status: BusStatus;
  dwellTicksRemaining: number;
  holdTicksRemaining: number;
  skippingStopIds: string[];
  alightingByStop: Record<string, number>;
  colorHex: string;
}

export interface InitialBusSeed {
  id: string;
  label: string;
  registrationNo: string;
  startStopIndex: number;
  startProgress: number;
  initialPassengers: number;
  colorHex: string;
}

export interface CorridorDefinition {
  id: CorridorId;
  routeNumber: string;
  name: string;
  summary: string;
  targetHeadwayMinutes: number;
  segmentMinutes: number;
  stops: StopDefinition[];
  initialBuses: InitialBusSeed[];
}

export interface InterventionFlags {
  nudgesEnabled: boolean;
  antiBunchingEnabled: boolean;
  skipStopEnabled: boolean;
}

export interface ScenarioPreset {
  id: ScenarioPresetId;
  name: string;
  badge: string;
  description: string;
  demandMultiplier: number;
  interchangeBoost: number;
  interventions: InterventionFlags;
}

export interface TickSnapshot {
  tick: number;
  avgWaitMinutes: number;
  peakOccupancyPct: number;
  avgOccupancyPct: number;
  overcrowdedBusPct: number;
}

export interface FleetWorldState {
  tick: number;
  stops: StopState[];
  buses: BusUnit[];
  interventions: InterventionFlags;
  totalBoarded: number;
  comfortBoarded: number;
  crushBoarded: number;
  overcrowdedBusSamples: number;
  totalBusSamples: number;
  waitMinutesAccumulator: number;
  waitSampleCount: number;
  voluntaryDeferrals: number;
  history: TickSnapshot[];
}

export interface SimulationState {
  corridorId: CorridorId;
  presetId: ScenarioPresetId;
  demandMultiplier: number;
  interchangeBoost: number;
  surgeActive: boolean;
  active: FleetWorldState;
  shadow: FleetWorldState;
  commuterSmartShiftsCount: number;
}

export interface WorldSummaryMetrics {
  avgWaitMinutes: number;
  peakOccupancyPct: number;
  avgOccupancyPct: number;
  overcrowdedRatePct: number;
  comfortRidePct: number;
  totalWaitingNow: number;
}

export interface ModelAssumptions {
  standardCapacity: number;
  seatedCapacity: number;
  comfortableStanding: number;
  softSmartCap: number;
  crushUnregulatedCap: number;
  avoidedCrushModeShiftRate: number;
  avgTripKm: number;
  co2KgPerVehicleKm: number;
  dailyServiceHoursFactor: number;
}

export interface ComparisonMetrics {
  active: WorldSummaryMetrics;
  shadow: WorldSummaryMetrics;
  waitReductionPct: number;
  overcrowdingReductionPct: number;
  comfortGainPts: number;
  estimatedDailyCo2SavedKg: number;
  retainedDailyCommuters: number;
  assumptions: ModelAssumptions;
}

export interface DecisionRuleTestConfig {
  presetId: ScenarioPresetId;
  interventions: InterventionFlags;
  triggerSurge?: boolean;
  dispatchRelief?: boolean;
}
