import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMcdaScores, DEFAULT_MCDA_WEIGHTS } from '../src/simulation/mcdaCalculator.ts';

test('scores WAIT_TRAILING highest when lead bus is packed and trailing bus is comfortable', () => {
  const result = computeMcdaScores(DEFAULT_MCDA_WEIGHTS, 94, 2, 36, 6);
  assert.equal(result.options.length, 3);
  assert.equal(result.winner.id, 'WAIT_TRAILING');
  assert.ok(result.winner.weightedScore > result.options[0].weightedScore);
  assert.equal(
    Math.round(
      result.normalizedWeights.wait +
        result.normalizedWeights.comfort +
        result.normalizedWeights.headway +
        result.normalizedWeights.sustainability
    ),
    100
  );
});

test('shifts winner to BOARD_LEAD when wait weight dominates and lead bus is comfortable', () => {
  const result = computeMcdaScores(
    { wait: 80, comfort: 10, headway: 5, sustainability: 5 },
    42,
    2,
    38,
    7
  );
  assert.equal(result.winner.id, 'BOARD_LEAD');
});
