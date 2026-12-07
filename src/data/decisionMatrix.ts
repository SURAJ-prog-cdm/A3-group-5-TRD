import type { DecisionRuleTestConfig } from '../types/transit.ts';

export interface DecisionRuleItem {
  id: string;
  title: string;
  category: string;
  problem: string;
  signal: string;
  ifThenRule: string;
  tradeOff: string;
  testConfig: DecisionRuleTestConfig;
}

export const DECISION_RULES: DecisionRuleItem[] = [
  {
    id: 'BUS_BUNCHING',
    title: 'Anti-Bunching Headway Control',
    category: 'Fleet Spacing Logic',
    problem:
      'Crowded lead buses dwell longer at every stop while empty trailing buses catch up, creating pairs of buses followed by long 15-minute gaps.',
    signal: 'Gap behind preceding bus drops below 55% of target corridor headway.',
    ifThenRule:
      'IF trailing bus gap < 0.55 × target headway THEN hold trailing bus 1–2 ticks at stop and grant green-wave pacing to lead bus.',
    tradeOff:
      '+30–60 sec localized hold for riders onboard the trailing bus vs. cutting corridor-wide waiting variance by up to 40%.',
    testConfig: {
      presetId: 'BALANCED_SMART',
      interventions: {
        nudgesEnabled: false,
        antiBunchingEnabled: true,
        skipStopEnabled: false,
      },
      triggerSurge: true,
    },
  },
  {
    id: 'CROWD_REDISTRIBUTION',
    title: 'Commuter Occupancy Visibility & Nudges',
    category: 'Behavioral Decision Support',
    problem:
      'Waiting commuters blindly squeeze into the first arriving bus because they cannot tell how crowded it is or how soon a quieter bus arrives.',
    signal: 'Lead bus load > 72% AND trailing bus (< 68% load) arrives within 7.5 minutes.',
    ifThenRule:
      'IF lead bus > 72% AND quieter trailing bus ≤ 7.5 min behind THEN show "Skip & Wait" prompt so ~50% of flexible riders defer.',
    tradeOff:
      '+2–4 min intentional wait for flexible commuters vs. guaranteed seating and elimination of crush-load dwell slowdowns.',
    testConfig: {
      presetId: 'BALANCED_SMART',
      interventions: {
        nudgesEnabled: true,
        antiBunchingEnabled: false,
        skipStopEnabled: false,
      },
    },
  },
  {
    id: 'RELIEF_DISPATCH',
    title: 'Dynamic Upstream Relief Dispatch',
    category: 'Targeted Capacity Injection',
    problem:
      'Sudden demand surges (metro feeder spikes or office dismissal waves) overwhelm scheduled buses before an extra fleet cycle can start at terminals.',
    signal: 'Peak stop waiting queue spikes above 15+ riders with lead buses near saturation.',
    ifThenRule:
      'IF bottleneck queue spikes AND relief slot open THEN inject 0%-load electric relief bus R1 two stops upstream of the worst bottleneck.',
    tradeOff:
      'Requires 1 standby shuttle allocation vs. immediately draining severe stop queues without adding full-corridor deadhead runs.',
    testConfig: {
      presetId: 'METRO_FEEDER_SURGE',
      interventions: {
        nudgesEnabled: true,
        antiBunchingEnabled: true,
        skipStopEnabled: false,
      },
      triggerSurge: true,
      dispatchRelief: true,
    },
  },
  {
    id: 'EXPRESS_LEAPFROG',
    title: 'Express Skip-Stop (Leapfrog) Routing',
    category: 'Dynamic Stop Prioritization',
    problem:
      'Lightly loaded trailing buses waste time stopping at near-empty stops while major downstream transfer hubs overflow.',
    signal:
      'Trailing bus < 45% full AND downstream bottleneck ≥ 12 waiting AND intermediate stop < 4 waiting with 0 alighting.',
    ifThenRule:
      'IF no onboard rider alights at intermediate low-demand stop AND wait ceiling < 10 ticks THEN leapfrog straight to the bottleneck hub.',
    tradeOff:
      'Minor extra wait at very low-demand stops (capped strictly at 10 ticks) vs. rapid queue relief at major hubs.',
    testConfig: {
      presetId: 'METRO_FEEDER_SURGE',
      interventions: {
        nudgesEnabled: true,
        antiBunchingEnabled: true,
        skipStopEnabled: true,
      },
    },
  },
];
