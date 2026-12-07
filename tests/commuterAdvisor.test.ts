import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulationState } from '../src/simulation/transitEngine.ts';
import {
  evaluateBoardingDecision,
  getArrivalsForStop,
  predictNextStopsLoad,
  shiftWaitingCohort,
} from '../src/simulation/commuterAdvisor.ts';

test('recommends WAIT_FOR_TRAILING when lead bus >80% and trailing bus <=65% within +6 min', () => {
  const state = createSimulationState('101', 'BALANCED_SMART');
  const stopsCount = state.active.stops.length;

  // Place Bus A very close to stop 5 at 94% load, and Bus B ~1.6 stops behind (~4 min later) at 36% load
  state.active.buses = state.active.buses.slice(0, 2);
  state.active.buses[0].currentStopIndex = 4;
  state.active.buses[0].segmentProgress = 0.7;
  state.active.buses[0].passengers = 47; // 94%

  state.active.buses[1].currentStopIndex = 3;
  state.active.buses[1].segmentProgress = 0.1;
  state.active.buses[1].passengers = 18; // 36%

  const arrivals = getArrivalsForStop(state.active.buses, stopsCount, 5);
  assert.equal(arrivals.length, 2);
  assert.equal(arrivals[0].bus.id, state.active.buses[0].id);

  const rec = evaluateBoardingDecision(state.active.buses, stopsCount, 5);
  assert.ok(rec);
  assert.equal(rec.action, 'WAIT_FOR_TRAILING');
  assert.equal(rec.recommendedArrival.bus.id, state.active.buses[1].id);
  assert.ok(rec.extraWaitMinutes > 0 && rec.extraWaitMinutes <= 6);
  assert.ok(rec.comfortGainPct > 40);
});

test('falls back gracefully to BOARD_NOW when only 1 bus exists or trailing bus is >6 min behind', () => {
  const state = createSimulationState('101', 'BALANCED_SMART');
  const stopsCount = state.active.stops.length;

  // Single bus scenario
  state.active.buses = [state.active.buses[0]];
  state.active.buses[0].currentStopIndex = 4;
  state.active.buses[0].segmentProgress = 0.6;
  state.active.buses[0].passengers = 46;

  const singleRec = evaluateBoardingDecision(state.active.buses, stopsCount, 5);
  assert.ok(singleRec);
  assert.equal(singleRec.action, 'BOARD_NOW');
  assert.equal(singleRec.recommendedArrival.bus.id, state.active.buses[0].id);
  assert.ok(Number.isFinite(singleRec.extraWaitMinutes));

  // Two buses where trailing bus is >6 min behind -> still BOARD_NOW
  const farState = createSimulationState('101', 'BALANCED_SMART');
  farState.active.buses = farState.active.buses.slice(0, 2);
  farState.active.buses[0].currentStopIndex = 4;
  farState.active.buses[0].segmentProgress = 0.6;
  farState.active.buses[0].passengers = 46;
  farState.active.buses[1].currentStopIndex = 1; // 3 stops (~9 min) behind lead bus
  farState.active.buses[1].segmentProgress = 0.0;
  farState.active.buses[1].passengers = 10;

  const farRec = evaluateBoardingDecision(farState.active.buses, stopsCount, 5);
  assert.ok(farRec);
  assert.equal(farRec.action, 'BOARD_NOW');
  assert.equal(farRec.recommendedArrival.bus.id, farState.active.buses[0].id);
});

test('shiftWaitingCohort clamps shifted riders to available waiting queue without negative values', () => {
  const state = createSimulationState('101', 'BALANCED_SMART');
  const stop = state.active.stops[5];
  stop.waitingPassengers = 3;
  const fromBus = state.active.buses[0];
  const toBus = state.active.buses[1];
  fromBus.passengers = 45;
  toBus.passengers = 18;

  const smallShift = shiftWaitingCohort(state, stop.id, fromBus.id, toBus.id, 8);
  assert.equal(smallShift.shiftedCount, 3);
  assert.equal(smallShift.state.active.stops[5].waitingPassengers, 0);
  assert.equal(smallShift.state.commuterSmartShiftsCount, 1);

  // Zero waiting riders remaining -> shifts 0 and stays non-negative
  const zeroShift = shiftWaitingCohort(smallShift.state, stop.id, fromBus.id, toBus.id, 8);
  assert.equal(zeroShift.shiftedCount, 0);
  assert.equal(zeroShift.state.active.stops[5].waitingPassengers, 0);
});

test('predictNextStopsLoad returns clamped 0-130% projections for next 3 stops', () => {
  const state = createSimulationState('101', 'BALANCED_SMART');
  const bus = state.active.buses[0];
  const projections = predictNextStopsLoad(bus, state.active.stops, 3);
  assert.equal(projections.length, 3);
  for (const p of projections) {
    assert.ok(p.stopName.length > 0);
    assert.ok(p.projectedPct >= 0 && p.projectedPct <= 130);
  }
});
