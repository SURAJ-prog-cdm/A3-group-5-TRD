import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyScenarioPreset,
  computeComparisonMetrics,
  createSimulationState,
  dispatchReliefBus,
  recallReliefBus,
  setInterventions,
  stepSimulation,
  triggerDemandSurge,
} from '../src/simulation/transitEngine.ts';

test('initializes pre-warmed 25 ticks with parallel shadow twin on the same corridor', () => {
  const state = createSimulationState('101', 'BALANCED_SMART');
  assert.equal(state.corridorId, '101');
  assert.equal(state.active.tick, 25);
  assert.equal(state.shadow.tick, 25);
  assert.equal(state.active.history.length, 25);
  assert.equal(state.shadow.history.length, 25);
  assert.ok(state.active.buses.every((b) => Number.isFinite(b.passengers) && b.passengers >= 0));
  assert.ok(state.active.stops.some((s) => s.waitingPassengers > 0));
});

test('keeps shadow twin interventions disabled and improves active overcrowding under rush demand', () => {
  let state = createSimulationState('101', 'BALANCED_SMART');
  state = triggerDemandSurge(state);
  for (let i = 0; i < 45; i++) {
    state = stepSimulation(state);
  }
  assert.equal(state.shadow.interventions.nudgesEnabled, false);
  assert.equal(state.shadow.interventions.antiBunchingEnabled, false);
  assert.equal(state.shadow.interventions.skipStopEnabled, false);

  const metrics = computeComparisonMetrics(state);
  assert.ok(
    metrics.active.overcrowdedRatePct <= metrics.shadow.overcrowdedRatePct,
    `Expected active overcrowdedRatePct (${metrics.active.overcrowdedRatePct}) <= shadow (${metrics.shadow.overcrowdedRatePct})`
  );
  assert.ok(metrics.active.avgWaitMinutes <= metrics.shadow.avgWaitMinutes + 1);
});

test('express skip-stop never traps onboard passengers and enforces 10-tick anti-starvation ceiling', () => {
  let state = createSimulationState('101', 'BALANCED_SMART');
  state = setInterventions(state, {
    nudgesEnabled: false,
    antiBunchingEnabled: false,
    skipStopEnabled: true,
  });

  // Put low demand on stop index 4 and an onboard passenger wanting to alight there
  state.active.stops[4].waitingPassengers = 1;
  state.active.stops[4].ticksSinceLastService = 2;
  const leadBus = state.active.buses[0];
  leadBus.passengers = 10;
  leadBus.standardCapacity = 50;
  leadBus.currentStopIndex = 3;
  leadBus.segmentProgress = 0.85;
  leadBus.alightingByStop[state.active.stops[4].id] = 3;
  // High bottleneck downstream at stop 6
  state.active.stops[6].waitingPassengers = 18;

  for (let i = 0; i < 6; i++) {
    state = stepSimulation(state);
  }
  const updatedBus = state.active.buses.find((b) => b.id === leadBus.id)!;
  assert.equal(
    updatedBus.alightingByStop[state.active.stops[4].id] ?? 0,
    0,
    'Onboard passengers must alight when bus passes their stop'
  );

  // Also ensure no stop stays unserved beyond 10 ticks once a bus reaches it
  let starvationState = createSimulationState('101', 'BALANCED_SMART');
  starvationState = setInterventions(starvationState, { skipStopEnabled: true });
  starvationState.active.stops[4].waitingPassengers = 2;
  starvationState.active.stops[4].ticksSinceLastService = 11;
  starvationState.active.stops[6].waitingPassengers = 20;
  starvationState.active.buses[0].currentStopIndex = 3;
  starvationState.active.buses[0].segmentProgress = 0.9;
  starvationState.active.buses[0].passengers = 8;

  for (let i = 0; i < 4; i++) {
    starvationState = stepSimulation(starvationState);
  }
  assert.ok(
    starvationState.active.stops[4].ticksSinceLastService < 11,
    'Anti-starvation ceiling must force service at stop >= 10 ticks'
  );
});

test('dispatchReliefBus caps at one R1 upstream of worst queue and recallReliefBus removes only R1', () => {
  let state = createSimulationState('204', 'BALANCED_SMART');
  const baseCount = state.active.buses.length;
  state.active.stops.forEach((s, idx) => {
    s.waitingPassengers = idx === 5 ? 58 : 4;
  });

  state = dispatchReliefBus(state);
  assert.equal(state.active.buses.length, baseCount + 1);
  const relief = state.active.buses.find((b) => b.id === 'R1');
  assert.ok(relief && relief.isRelief);
  assert.equal(relief.currentStopIndex, 3);

  // Calling dispatch again must remain idempotent
  state = dispatchReliefBus(state);
  assert.equal(state.active.buses.length, baseCount + 1);

  state = recallReliefBus(state);
  assert.equal(state.active.buses.length, baseCount);
  assert.equal(state.active.buses.find((b) => b.id === 'R1'), undefined);
});

test('switching presets or triggering surge keeps active and shadow twin aligned', () => {
  let state = createSimulationState('308', 'BALANCED_SMART');
  state = triggerDemandSurge(state);
  assert.equal(state.surgeActive, true);
  assert.ok(state.demandMultiplier > 1.5);

  state = applyScenarioPreset(state, 'METRO_FEEDER_SURGE');
  assert.equal(state.presetId, 'METRO_FEEDER_SURGE');
  assert.equal(state.active.tick, 25);
  assert.equal(state.shadow.tick, 25);
  assert.equal(state.shadow.interventions.nudgesEnabled, false);
  assert.equal(state.active.interventions.nudgesEnabled, true);
});
