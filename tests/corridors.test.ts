import test from 'node:test';
import assert from 'node:assert/strict';
import { CORRIDORS, CORRIDOR_LIST, SCENARIO_PRESETS } from '../src/data/corridors.ts';

test('defines 3 Hyderabad corridors with 10 stops each and 3-4 initial buses', () => {
  assert.equal(CORRIDOR_LIST.length, 3);
  for (const c of CORRIDOR_LIST) {
    assert.equal(c.stops.length, 10, `${c.id} should have 10 stops`);
    assert.ok(c.initialBuses.length >= 3 && c.initialBuses.length <= 4);
    assert.ok(c.stops.some((s) => Boolean(s.metroInterchange)), `${c.id} needs metro interchange`);
  }
  assert.ok(CORRIDORS['101'] && CORRIDORS['204'] && CORRIDORS['308']);
  assert.ok(
    SCENARIO_PRESETS.BALANCED_SMART &&
      SCENARIO_PRESETS.UNREGULATED_RUSH &&
      SCENARIO_PRESETS.METRO_FEEDER_SURGE
  );
});
