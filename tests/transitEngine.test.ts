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
    metrics.shadow.overcrowdedRatePct > 0,
    `Expected shadow overcrowdedRatePct (${metrics.shadow.overcrowdedRatePct}) > 0 under rush surge`
  );
  assert.ok(
    metrics.active.overcrowdedRatePct < metrics.shadow.overcrowdedRatePct,
    `Expected active overcrowdedRatePct (${metrics.active.overcrowdedRatePct}) < shadow (${metrics.shadow.overcrowdedRatePct})`
  );
  assert.ok(metrics.active.avgWaitMinutes <= metrics.shadow.avgWaitMinutes);
  assert.ok(state.active.voluntaryDeferrals > 0, 'Smart nudges should produce voluntary deferrals');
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

  // Also ensure a stop is not skipped if the next trailing bus cannot arrive within the 10-tick ceiling
  let starvationState = createSimulationState('101', 'BALANCED_SMART');
  starvationState = setInterventions(starvationState, { skipStopEnabled: true });
  starvationState.active.stops[4].waitingPassengers = 2;
  starvationState.active.stops[4].ticksSinceLastService = 7;
  starvationState.active.stops[6].waitingPassengers = 20;
  starvationState.active.buses = [starvationState.active.buses[0], starvationState.active.buses[1]];
  starvationState.active.buses[0].currentStopIndex = 3;
  starvationState.active.buses[0].segmentProgress = 0.9;
  starvationState.active.buses[0].passengers = 8;
  starvationState.active.buses[0].alightingByStop = {};
  starvationState.active.buses[1].currentStopIndex = 0;
  starvationState.active.buses[1].segmentProgress = 0;

  for (let i = 0; i < 4; i++) {
    starvationState = stepSimulation(starvationState);
  }
  assert.ok(
    starvationState.active.stops[4].ticksSinceLastService <= 10,
    `Anti-starvation ceiling violated: ticksSinceLastService=${starvationState.active.stops[4].ticksSinceLastService}`
  );
});

test('anti-bunching detects zero-gap bunched buses and maintains exact alighting passenger conservation', () => {
  let state = createSimulationState('101', 'BALANCED_SMART');
  state = setInterventions(state, {
    nudgesEnabled: true,
    antiBunchingEnabled: true,
    skipStopEnabled: false,
  });

  // Force two buses onto the exact same stop/progress (zero-gap bunching)
  state.active.buses[1].currentStopIndex = 3;
  state.active.buses[1].segmentProgress = 0.9;
  state.active.buses[1].dwellTicksRemaining = 0;
  state.active.buses[1].holdTicksRemaining = 0;
  state.active.buses[0].currentStopIndex = 4;
  state.active.buses[0].segmentProgress = 0.0;
  state.active.buses[0].dwellTicksRemaining = 2;

  for (let i = 0; i < 2; i++) {
    state = stepSimulation(state);
  }
  const trailing = state.active.buses[1];
  assert.ok(
    trailing.status === 'HEADWAY_HOLD' || trailing.holdTicksRemaining > 0,
    `Expected zero-gap bunched trailing bus to enter HEADWAY_HOLD, got ${trailing.status}`
  );

  // Verify passenger conservation: sum(alightingByStop) === bus.passengers for all active buses
  for (const bus of state.active.buses) {
    const sumScheduled = Object.values(bus.alightingByStop).reduce((a, b) => a + b, 0);
    assert.equal(
      sumScheduled,
      bus.passengers,
      `${bus.id} alightingByStop sum (${sumScheduled}) must equal passengers (${bus.passengers})`
    );
  }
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
