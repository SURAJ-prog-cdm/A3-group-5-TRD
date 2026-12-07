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
import { getArrivalsForStop } from '../../simulation/commuterAdvisor.ts';
import { useTransitSim } from '../../context/TransitSimContext.tsx';
import { DecisionMatrixCard } from './DecisionMatrixCard.tsx';
import { McdaCalculatorCard } from './McdaCalculatorCard.tsx';

export const ReasoningStudioTab: React.FC = () => {
  const { comparisonMetrics, simState, selectedStopId, runRuleSimulationTest } = useTransitSim();
  const [showFormulas, setShowFormulas] = useState(false);
  const [showRules, setShowRules] = useState(true);
  const [expandedRuleId, setExpandedRuleId] = useState<string>('BUS_BUNCHING');

  const { active, shadow, assumptions } = comparisonMetrics;
  const stopIdx = Math.max(
    0,
    simState.active.stops.findIndex((s) => s.id === selectedStopId)
  );
  const arrivals = getArrivalsForStop(simState.active.buses, simState.active.stops.length, stopIdx);
  const lead = arrivals[0];
  const trailing = arrivals[1] ?? arrivals[0];

  const kpiCards = [
    {
      label: 'Avg Wait Time',
      activeVal: `${active.avgWaitMinutes} min`,
      shadowVal: `${shadow.avgWaitMinutes}m baseline`,
      delta:
        comparisonMetrics.waitReductionPct > 0
          ? `-${comparisonMetrics.waitReductionPct}%`
          : 'Matched',
      icon: <Clock className="h-4 w-4 text-indigo-500" />,
      positive: active.avgWaitMinutes <= shadow.avgWaitMinutes,
    },
    {
      label: 'Overcrowded Trips',
      activeVal: `${active.overcrowdedRatePct}%`,
      shadowVal: `${shadow.overcrowdedRatePct}% baseline`,
      delta:
        comparisonMetrics.overcrowdingReductionPct > 0
          ? `-${comparisonMetrics.overcrowdingReductionPct}%`
          : '0%',
      icon: <Users className="h-4 w-4 text-rose-500" />,
      positive: active.overcrowdedRatePct <= shadow.overcrowdedRatePct,
    },
    {
      label: 'Comfort Rides (≤50)',
      activeVal: `${active.comfortRidePct}%`,
      shadowVal: `${shadow.comfortRidePct}% baseline`,
      delta:
        comparisonMetrics.comfortGainPts >= 0
          ? `+${comparisonMetrics.comfortGainPts} pts`
          : `${comparisonMetrics.comfortGainPts} pts`,
      icon: <ShieldCheck className="h-4 w-4 text-emerald-500" />,
      positive: comparisonMetrics.comfortGainPts >= 0,
    },
    {
      label: 'CO₂ Avoided',
      activeVal: `${comparisonMetrics.estimatedDailyCo2SavedKg} kg/d`,
      shadowVal: `${comparisonMetrics.retainedDailyCommuters} retained`,
      delta: 'SDG 11.2',
      icon: <Leaf className="h-4 w-4 text-cyan-500" />,
      positive: true,
    },
  ];

  return (
    <div className="animate-panel-in space-y-4">
      {/* Tier 1: Calm Electric Hero + 4 Before-vs-After KPIs */}
      <section className="electric-hero rounded-3xl p-5 text-white">
        <div className="bg-futuristic-grid pointer-events-none absolute inset-0 opacity-20" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
              <Award className="h-3.5 w-3.5 text-cyan-200" />
              SDG 11 · Shadow Twin Proof
            </span>
            <h2 className="font-display mt-1.5 text-lg font-extrabold sm:text-xl">
              Same Buses, Smarter Decisions — Live Baseline Comparison
            </h2>
          </div>
          <div className="rounded-2xl border border-white/20 bg-white/12 px-4 py-2 text-right backdrop-blur-md">
            <p className="font-mono-timer text-xl font-extrabold">
              {simState.active.voluntaryDeferrals}
            </p>
            <p className="text-[10px] font-bold text-cyan-100">voluntary deferrals</p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <div key={card.label} className="prismatic-card rounded-3xl p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {card.label}
              </span>
              {card.icon}
            </div>
            <p className="font-mono-timer mt-1.5 text-2xl font-extrabold tracking-tight">
              {card.activeVal}
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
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

      {/* Tier 2: Interactive TRD Topic 10 (MCDA) + Topic 6 (Conditional Logic) */}
      <McdaCalculatorCard
        leadOccPct={lead?.occupancyPct ?? 88}
        leadEtaMin={lead?.etaMinutes ?? 2}
        trailingOccPct={trailing?.occupancyPct ?? 38}
        trailingEtaMin={trailing?.etaMinutes ?? 6}
      />

      <section className="prismatic-card rounded-3xl p-4 sm:p-5">
        <button
          type="button"
          aria-expanded={showRules}
          onClick={() => setShowRules((v) => !v)}
          className="tactile-btn flex w-full items-center justify-between gap-3 text-left"
        >
          <div>
            <p className="font-mono-timer text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
              TRD Topic 6 · Conditional Logic &amp; Edge Cases
            </p>
            <h3 className="font-display text-base font-extrabold">
              4 Deterministic Fleet Rules (Problem → Signal → Action)
            </h3>
          </div>
          {showRules ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showRules && (
          <div className="animate-panel-in mt-4 grid gap-4 md:grid-cols-2">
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
        )}
      </section>

      {/* Tier 3: Collapsed Transparent Formulas Drawer */}
      <section className="prismatic-card rounded-3xl p-4 sm:p-5">
        <button
          type="button"
          aria-expanded={showFormulas}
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
                Capacity caps, wait-time paradox formula, and CO₂ mode-shift constants.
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
                {assumptions.comfortableStanding} standing). Smart cap = {assumptions.softSmartCap};
                Crush cap = {assumptions.crushUnregulatedCap}.
              </p>
            </div>
            <div className="prismatic-subcard rounded-2xl p-3.5">
              <p className="font-bold text-indigo-700 dark:text-cyan-300">Wait &amp; Comfort %</p>
              <p className="mt-1 font-mono-timer text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                Avg Wait uses Waiting Time Paradox (headway variance + stop queue). Comfort % =
                (boarded ≤ {assumptions.standardCapacity} / total) × 100.
              </p>
            </div>
            <div className="prismatic-subcard rounded-2xl p-3.5">
              <p className="font-bold text-indigo-700 dark:text-cyan-300">CO₂ Retention Heuristic</p>
              <p className="mt-1 font-mono-timer text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                Retained = (avoided crush + smart shifts × 2) ×{' '}
                {Math.round(assumptions.avoidedCrushModeShiftRate * 100)}% ×{' '}
                {assumptions.dailyServiceHoursFactor} × {assumptions.avgTripKm} km ×{' '}
                {assumptions.co2KgPerVehicleKm} kg/km.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
