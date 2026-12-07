import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Leaf,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DECISION_RULES } from '../../data/decisionMatrix.ts';
import { useTransitSim } from '../../context/TransitSimContext.tsx';
import { DecisionMatrixCard } from './DecisionMatrixCard.tsx';

export const ReasoningStudioTab: React.FC = () => {
  const { comparisonMetrics, simState, runRuleSimulationTest } = useTransitSim();
  const [showFormulas, setShowFormulas] = useState(false);
  const [expandedRuleId, setExpandedRuleId] = useState<string>('BUS_BUNCHING');

  const { active, shadow, assumptions } = comparisonMetrics;

  const kpiCards = [
    {
      label: 'Avg Passenger Wait Time',
      activeVal: `${active.avgWaitMinutes} min`,
      shadowVal: `${shadow.avgWaitMinutes} min unregulated`,
      delta:
        comparisonMetrics.waitReductionPct > 0
          ? `-${comparisonMetrics.waitReductionPct}% wait`
          : 'Matched baseline',
      icon: <Clock className="h-4 w-4 text-indigo-500" />,
      positive: active.avgWaitMinutes <= shadow.avgWaitMinutes,
    },
    {
      label: 'Overcrowded Trips (>85% Load)',
      activeVal: `${active.overcrowdedRatePct}%`,
      shadowVal: `${shadow.overcrowdedRatePct}% unregulated`,
      delta:
        comparisonMetrics.overcrowdingReductionPct > 0
          ? `-${comparisonMetrics.overcrowdingReductionPct}% crush`
          : '0% reduction',
      icon: <Users className="h-4 w-4 text-rose-500" />,
      positive: active.overcrowdedRatePct <= shadow.overcrowdedRatePct,
    },
    {
      label: 'Comfort-Weighted Rides (≤50 Pax)',
      activeVal: `${active.comfortRidePct}%`,
      shadowVal: `${shadow.comfortRidePct}% unregulated`,
      delta:
        comparisonMetrics.comfortGainPts >= 0
          ? `+${comparisonMetrics.comfortGainPts} pts`
          : `${comparisonMetrics.comfortGainPts} pts`,
      icon: <ShieldCheck className="h-4 w-4 text-emerald-500" />,
      positive: comparisonMetrics.comfortGainPts >= 0,
    },
    {
      label: 'Est. Mode-Shift CO₂ Avoided',
      activeVal: `${comparisonMetrics.estimatedDailyCo2SavedKg} kg/day`,
      shadowVal: `${comparisonMetrics.retainedDailyCommuters} riders retained`,
      delta: 'SDG 11.2 Impact',
      icon: <Leaf className="h-4 w-4 text-cyan-500" />,
      positive: true,
    },
  ];

  return (
    <div className="animate-panel-in space-y-5">
      {/* SDG 11 Hero Banner */}
      <section className="electric-hero rounded-3xl p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider">
              <Award className="h-3.5 w-3.5 text-cyan-200" />
              SDG 11 · Thinking, Reasoning &amp; Decision Making Studio
            </span>
            <h2 className="font-display mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">
              Reducing Wait Times &amp; Overcrowding Without Buying More Buses
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-indigo-100 sm:text-sm">
              Every tick below runs a live <strong>Shadow Unregulated Twin</strong> with the exact
              same passenger arrivals (tick {simState.shadow.tick}) and zero smart interventions,
              proving how occupancy transparency and headway control transform existing capacity.
            </p>
          </div>
          <div className="rounded-2xl border border-white/20 bg-slate-950/25 px-4 py-3 text-right backdrop-blur-md">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-200">
              Active Fleet Deferrals
            </p>
            <p className="font-mono-timer mt-0.5 text-2xl font-extrabold">
              {simState.active.voluntaryDeferrals}
            </p>
            <p className="text-[11px] text-indigo-100">riders shifted to quieter buses</p>
          </div>
        </div>
      </section>

      {/* Before vs After Shadow Twin Scorecard */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <div key={card.label} className="prismatic-card rounded-3xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {card.label}
              </span>
              {card.icon}
            </div>
            <p className="font-mono-timer mt-2 text-2xl font-extrabold tracking-tight">
              {card.activeVal}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">{card.shadowVal}</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono-timer font-extrabold ${
                  card.positive
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                }`}
              >
                {card.delta}
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* Expandable Model Assumptions & Formulas Drawer */}
      <section className="prismatic-card rounded-3xl p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setShowFormulas((v) => !v)}
          className="tactile-btn flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
            <div>
              <h3 className="font-display text-sm font-extrabold">
                Model Assumptions &amp; Transparent Formulas
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Inspect exact mathematical parameters behind Shadow Twin KPIs, Comfort %, and CO₂
                mode-shift estimates.
              </p>
            </div>
          </div>
          {showFormulas ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showFormulas && (
          <div className="animate-panel-in mt-4 grid gap-3 border-t border-slate-200/80 pt-4 text-xs dark:border-[#2E3646] md:grid-cols-3">
            <div className="prismatic-subcard rounded-2xl p-3.5">
              <p className="font-bold text-indigo-700 dark:text-cyan-300">Capacity Thresholds</p>
              <p className="mt-1 font-mono-timer text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                Standard = {assumptions.standardCapacity} ({assumptions.seatedCapacity} seats +{' '}
                {assumptions.comfortableStanding} standing). Smart soft cap ={' '}
                {assumptions.softSmartCap}; Unregulated crush cap ={' '}
                {assumptions.crushUnregulatedCap}.
              </p>
            </div>
            <div className="prismatic-subcard rounded-2xl p-3.5">
              <p className="font-bold text-indigo-700 dark:text-cyan-300">Wait &amp; Comfort %</p>
              <p className="mt-1 font-mono-timer text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                Avg Wait = f(queue depth, headway irregularity). Comfort Ride % = (boarded ≤{' '}
                {assumptions.standardCapacity} pax / total boarded) × 100.
              </p>
            </div>
            <div className="prismatic-subcard rounded-2xl p-3.5">
              <p className="font-bold text-indigo-700 dark:text-cyan-300">CO₂ Retention Heuristic</p>
              <p className="mt-1 font-mono-timer text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                Retained = avoided crush riders ×{' '}
                {Math.round(assumptions.avoidedCrushModeShiftRate * 100)}% mode-shift ×{' '}
                {assumptions.dailyServiceHoursFactor} daily factor × {assumptions.avgTripKm} km ×{' '}
                {assumptions.co2KgPerVehicleKm} kg/km.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Interactive 4-Rule Decision Matrix */}
      <section className="space-y-3">
        <div>
          <h3 className="font-display text-lg font-extrabold tracking-tight">
            Interactive Decision-Making Matrix (Problem → Signal → Reasoning → Action)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any rule to inspect its If-Then logic and trade-off, then test it directly inside
            the live simulator.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {DECISION_RULES.map((rule) => (
            <DecisionMatrixCard
              key={rule.id}
              rule={rule}
              expanded={expandedRuleId === rule.id}
              onToggleExpand={() =>
                setExpandedRuleId((prev) => (prev === rule.id ? '' : rule.id))
              }
              onTestRule={runRuleSimulationTest}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
