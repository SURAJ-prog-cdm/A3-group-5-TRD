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
    title: 'Keep Buses Evenly Spaced',
    category: 'Spacing Rule',
    problem:
      'A crowded front bus slows down at stops while an empty bus behind catches up—so two buses arrive together after a long 15-minute gap.',
    signal: 'Gap behind the bus ahead becomes less than half of the normal spacing.',
    ifThenRule:
      'IF two buses get too close THEN pause the back bus briefly (1–2 steps) and let the front bus keep moving.',
    tradeOff:
      'People on the back bus wait 30–60 seconds extra, but everyone along the route gets regular bus arrivals.',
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
    title: 'Show Crowd Info & Nudge Riders',
    category: 'Passenger Choice',
    problem:
      'People at a stop squeeze onto the first bus because they cannot see how packed it is or that a quiet bus is just behind.',
    signal: 'Front bus is > 75% full AND a quieter bus (< 78% full) is arriving within 9 minutes.',
    ifThenRule:
      'IF front bus is crowded AND a quieter bus is right behind THEN suggest waiting so ~50% of flexible riders take the next bus.',
    tradeOff:
      'Wait 2–4 minutes longer at the stop in exchange for a seat and a much more comfortable ride.',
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
    title: 'Send an Extra Backup Bus',
    category: 'Extra Capacity',
    problem:
      'Sudden crowds (like Metro trains emptying or office closing times) fill stops faster than regular buses can clear them.',
    signal: 'A busy stop builds a huge waiting line while regular buses are full.',
    ifThenRule:
      'IF a stop gets jammed AND backup bus R1 is free THEN start empty bus R1 two stops before the biggest crowd.',
    tradeOff:
      'Uses 1 standby bus to clear crowded stops fast without running an empty bus across the whole city.',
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
    title: 'Skip Nearly Empty Stops',
    category: 'Fast Rescue',
    problem:
      'A mostly empty back bus wastes time stopping for 1–2 people while a major stop ahead is overflowing.',
    signal:
      'Back bus is < 45% full AND a stop ahead has 12+ waiting AND the current stop has < 4 waiting with nobody getting off.',
    ifThenRule:
      'IF nobody needs to get off here AND the stop has not waited 10 steps THEN drive straight past to help the crowded stop.',
    tradeOff:
      'Low-crowd stops wait slightly longer (strictly capped at 10 steps so nobody is left behind) while busy hubs clear fast.',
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
