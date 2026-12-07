export interface McdaWeights {
  wait: number;
  comfort: number;
  headway: number;
  sustainability: number;
}

export interface McdaOptionScore {
  id: 'BOARD_LEAD' | 'WAIT_TRAILING' | 'PRIVATE_VEHICLE';
  label: string;
  waitScore: number;
  comfortScore: number;
  headwayScore: number;
  sustainabilityScore: number;
  weightedScore: number;
}

export interface McdaEvaluation {
  normalizedWeights: McdaWeights;
  options: McdaOptionScore[];
  winner: McdaOptionScore;
}

export const DEFAULT_MCDA_WEIGHTS: McdaWeights = {
  wait: 35,
  comfort: 35,
  headway: 20,
  sustainability: 10,
};

function clampScore(v: number): number {
  return Number(Math.max(1, Math.min(10, v)).toFixed(1));
}

function waitMinutesToScore(minutes: number): number {
  return clampScore(10 - minutes * 0.65);
}

function occupancyToComfortScore(pct: number): number {
  return clampScore(11 - pct / 10.5);
}

export function computeMcdaScores(
  weights: McdaWeights,
  leadOccPct: number,
  leadEtaMin: number,
  trailingOccPct: number,
  trailingEtaMin: number
): McdaEvaluation {
  const sum = Math.max(
    1,
    weights.wait + weights.comfort + weights.headway + weights.sustainability
  );
  const normalizedWeights: McdaWeights = {
    wait: Number(((weights.wait / sum) * 100).toFixed(1)),
    comfort: Number(((weights.comfort / sum) * 100).toFixed(1)),
    headway: Number(((weights.headway / sum) * 100).toFixed(1)),
    sustainability: Number(((weights.sustainability / sum) * 100).toFixed(1)),
  };

  const scoreOption = (
    id: McdaOptionScore['id'],
    label: string,
    waitScore: number,
    comfortScore: number,
    headwayScore: number,
    sustainabilityScore: number
  ): McdaOptionScore => {
    const weighted =
      (waitScore * normalizedWeights.wait +
        comfortScore * normalizedWeights.comfort +
        headwayScore * normalizedWeights.headway +
        sustainabilityScore * normalizedWeights.sustainability) /
      100;
    return {
      id,
      label,
      waitScore,
      comfortScore,
      headwayScore,
      sustainabilityScore,
      weightedScore: Number(weighted.toFixed(2)),
    };
  };

  const leadHeadway = leadOccPct > 80 ? 3.5 : 7.5;
  const trailingHeadway = trailingOccPct <= 65 ? 8.5 : 6.0;

  const options: McdaOptionScore[] = [
    scoreOption(
      'BOARD_LEAD',
      `Board Lead Bus (${leadEtaMin}m · ${leadOccPct}%)`,
      waitMinutesToScore(leadEtaMin),
      occupancyToComfortScore(leadOccPct),
      leadHeadway,
      leadOccPct > 85 ? 5.5 : 8.5
    ),
    scoreOption(
      'WAIT_TRAILING',
      `Wait for Trailing Bus (${trailingEtaMin}m · ${trailingOccPct}%)`,
      waitMinutesToScore(trailingEtaMin),
      occupancyToComfortScore(trailingOccPct),
      trailingHeadway,
      9.0
    ),
    scoreOption(
      'PRIVATE_VEHICLE',
      'Switch to Private 2-Wheeler / Cab',
      7.0,
      9.0,
      5.0,
      1.0
    ),
  ];

  const winner = options.reduce((best, cur) =>
    cur.weightedScore > best.weightedScore ? cur : best
  );

  return { normalizedWeights, options, winner };
}
