import React, { useState } from 'react';
import { Award, Sliders } from 'lucide-react';
import {
  computeMcdaScores,
  DEFAULT_MCDA_WEIGHTS,
  type McdaWeights,
} from '../../simulation/mcdaCalculator.ts';

interface McdaCalculatorCardProps {
  leadOccPct: number;
  leadEtaMin: number;
  trailingOccPct: number;
  trailingEtaMin: number;
}

const SLIDERS: Array<{ key: keyof McdaWeights; label: string }> = [
  { key: 'wait', label: 'Wait Time' },
  { key: 'comfort', label: 'Comfort / Crowd' },
  { key: 'headway', label: 'Headway Balance' },
  { key: 'sustainability', label: 'Sustainability' },
];

export const McdaCalculatorCard: React.FC<McdaCalculatorCardProps> = ({
  leadOccPct,
  leadEtaMin,
  trailingOccPct,
  trailingEtaMin,
}) => {
  const [weights, setWeights] = useState<McdaWeights>(DEFAULT_MCDA_WEIGHTS);
  const evaluation = computeMcdaScores(
    weights,
    leadOccPct,
    leadEtaMin,
    trailingOccPct,
    trailingEtaMin
  );

  return (
    <section className="prismatic-card rounded-3xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950/70 dark:text-cyan-300">
            <Sliders className="h-3 w-3" />
            TRD Topic 10 · Multi-Criteria Decision Analysis (MCDA)
          </span>
          <h3 className="font-display mt-1.5 text-base font-extrabold">
            Live Weighted Commuter Trade-Off Calculator
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setWeights(DEFAULT_MCDA_WEIGHTS)}
          className="tactile-btn rounded-xl border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50 dark:border-[#2E3646] dark:text-slate-300"
        >
          Reset 35/35/20/10
        </button>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-12">
        {/* Weight Sliders */}
        <div className="space-y-3 lg:col-span-5">
          {SLIDERS.map((s) => (
            <div key={s.key} className="prismatic-subcard rounded-2xl px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{s.label}</span>
                <span className="font-mono-timer text-indigo-600 dark:text-cyan-400">
                  {evaluation.normalizedWeights[s.key]}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={70}
                value={weights[s.key]}
                onChange={(e) =>
                  setWeights((prev) => ({ ...prev, [s.key]: Number(e.target.value) }))
                }
                aria-label={`${s.label} weight`}
                className="mt-1.5 w-full accent-indigo-600 cursor-pointer"
              />
            </div>
          ))}
        </div>

        {/* Scored Alternatives */}
        <div className="space-y-2.5 lg:col-span-7">
          {evaluation.options.map((opt) => {
            const isWinner = opt.id === evaluation.winner.id;
            return (
              <div
                key={opt.id}
                className={`rounded-2xl border p-3.5 transition-all ${
                  isWinner
                    ? 'border-emerald-400/80 bg-emerald-50/75 dark:border-emerald-700 dark:bg-emerald-950/35'
                    : 'border-slate-200/80 bg-white/75 dark:border-[#2E3646] dark:bg-[#141821]/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isWinner && <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                    <span className="text-xs font-extrabold sm:text-sm">{opt.label}</span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono-timer text-xs font-extrabold ${
                      isWinner
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {opt.weightedScore} / 10 {isWinner ? '· OPTIMAL' : ''}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-3 font-mono-timer text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Wait {opt.waitScore}</span>
                  <span>Comfort {opt.comfortScore}</span>
                  <span>Headway {opt.headwayScore}</span>
                  <span>Eco {opt.sustainabilityScore}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
