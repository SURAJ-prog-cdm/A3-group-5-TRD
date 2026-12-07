import React, { useState } from 'react';
import {
  Activity,
  Bus,
  ChevronDown,
  ChevronUp,
  Flame,
  Gauge,
  GitCommitHorizontal,
  PlusCircle,
  SkipForward,
  Sparkles,
  ZapOff,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../../data/corridors.ts';
import { useTransitSim } from '../../context/TransitSimContext.tsx';
import type { BusUnit, InterventionFlags, ScenarioPresetId } from '../../types/transit.ts';
import { MultiBusCorridorMap } from '../map/MultiBusCorridorMap.tsx';
import { CorridorSparklines } from './CorridorSparklines.tsx';

const INTERVENTION_ITEMS: Array<{
  key: keyof InterventionFlags;
  title: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'nudgesEnabled',
    title: 'Occupancy Nudges',
    icon: <Sparkles className="h-3.5 w-3.5 text-indigo-500" />,
  },
  {
    key: 'antiBunchingEnabled',
    title: 'Headway Control',
    icon: <GitCommitHorizontal className="h-3.5 w-3.5 text-cyan-500" />,
  },
  {
    key: 'skipStopEnabled',
    title: 'Express Skip-Stop',
    icon: <SkipForward className="h-3.5 w-3.5 text-emerald-500" />,
  },
];

function computeLeadGapMinutes(bus: BusUnit, allBuses: BusUnit[], stopsCount: number): number {
  if (allBuses.length <= 1) return 0;
  const myPos = (bus.currentStopIndex + bus.segmentProgress) % stopsCount;
  let minStops = stopsCount;
  for (const other of allBuses) {
    if (other.id === bus.id) continue;
    const otherPos = (other.currentStopIndex + other.segmentProgress) % stopsCount;
    const diff = (otherPos - myPos + stopsCount) % stopsCount;
    if (diff < minStops) minStops = diff;
  }
  return Number((minStops * 2.5).toFixed(1));
}

export const OpsSimulatorTab: React.FC = () => {
  const {
    simState,
    corridor,
    comparisonMetrics,
    selectedStopId,
    setSelectedStopId,
    selectedBusId,
    setSelectedBusId,
    applyPreset,
    toggleIntervention,
    triggerSurge,
    toggleReliefBus,
    highlightedRuleId,
  } = useTransitSim();
  const [showTelemetry, setShowTelemetry] = useState(false);

  const hasReliefBus = simState.active.buses.some((b) => b.id === 'R1');
  const stopsCount = simState.active.stops.length;

  return (
    <div className="animate-panel-in space-y-4">
      {/* Tier 1: Compact Fleet Control Bar (Presets + Toggles + Actions) */}
      <section className="prismatic-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-timer text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
              Fleet Control · {comparisonMetrics.active.overcrowdedRatePct}% Overcrowded (vs{' '}
              {comparisonMetrics.shadow.overcrowdedRatePct}% Baseline)
            </p>
            <h2 className="font-display text-base font-extrabold sm:text-lg">
              {SCENARIO_PRESETS[simState.presetId].name}
            </h2>
          </div>

          {highlightedRuleId && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono-timer text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-cyan-300">
              Rule Active: {highlightedRuleId}
            </span>
          )}
        </div>

        {/* 1-Click Scenario Pills */}
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SCENARIO_PRESETS) as ScenarioPresetId[]).map((presetId) => {
            const preset = SCENARIO_PRESETS[presetId];
            const active = simState.presetId === presetId;
            return (
              <button
                key={presetId}
                type="button"
                onClick={() => applyPreset(presetId)}
                className={`tactile-btn rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white/80 text-slate-700 hover:border-indigo-300 dark:border-[#2E3646] dark:bg-[#141821] dark:text-slate-200'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        {/* 3 Compact Intervention Toggles + Surge & Relief Actions */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          {INTERVENTION_ITEMS.map((item) => {
            const enabled = simState.active.interventions[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => toggleIntervention(item.key)}
                className={`tactile-btn flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left ${
                  enabled
                    ? 'border-emerald-300/80 bg-emerald-50/55 dark:border-emerald-800/80 dark:bg-emerald-950/30'
                    : 'border-slate-200/80 bg-slate-50/70 dark:border-[#2E3646] dark:bg-[#141821]/70'
                }`}
              >
                <span className="inline-flex items-center gap-2 text-xs font-extrabold">
                  {item.icon}
                  {item.title}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono-timer text-[10px] font-extrabold ${
                    enabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-300 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                  }`}
                >
                  {enabled ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={triggerSurge}
            disabled={simState.surgeActive}
            className="tactile-btn inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200"
          >
            <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            {simState.surgeActive
              ? 'Rush-Hour Surge Active'
              : 'Trigger Rush-Hour Surge (+45% Demand)'}
          </button>

          <button
            type="button"
            onClick={toggleReliefBus}
            className={`tactile-btn inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold text-white ${
              hasReliefBus
                ? 'bg-slate-800 hover:bg-slate-900 dark:bg-slate-700'
                : 'electric-cta'
            }`}
          >
            {hasReliefBus ? (
              <>
                <ZapOff className="h-4 w-4" />
                Recall Relief Bus (R1)
              </>
            ) : (
              <>
                <PlusCircle className="h-4 w-4" />
                Dispatch Relief Bus (R1)
              </>
            )}
          </button>
        </div>
      </section>

      {/* Tier 2: Live Corridor Schematic */}
      <MultiBusCorridorMap
        corridor={corridor}
        buses={simState.active.buses}
        stops={simState.active.stops}
        selectedStopId={selectedStopId}
        selectedBusId={selectedBusId}
        onSelectStop={setSelectedStopId}
        onSelectBus={setSelectedBusId}
      />

      {/* Tier 3: Collapsible Fleet Telemetry & Sparklines */}
      <section className="prismatic-card rounded-3xl p-4 sm:p-5">
        <button
          type="button"
          aria-expanded={showTelemetry}
          onClick={() => setShowTelemetry((v) => !v)}
          className="flex w-full cursor-pointer select-none items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-cyan-300">
              <Activity className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-extrabold">
                  Fleet Telemetry &amp; Trend Sparklines
                </h3>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono-timer text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-cyan-300">
                  {simState.active.buses.length} Buses
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Inspect per-bus headway gaps, load bars, and wait-time trends vs. unregulated twin.
              </p>
            </div>
          </div>
          {showTelemetry ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showTelemetry && (
          <div className="animate-panel-in mt-4 space-y-4 border-t border-slate-200/75 pt-4 dark:border-[#2E3646]">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {simState.active.buses.map((bus) => {
                const occPct = Math.round((bus.passengers / bus.standardCapacity) * 100);
                const gapMin = computeLeadGapMinutes(bus, simState.active.buses, stopsCount);
                const barColor =
                  occPct <= 60 ? 'bg-emerald-500' : occPct <= 85 ? 'bg-amber-500' : 'bg-rose-500';
                return (
                  <button
                    key={bus.id}
                    type="button"
                    onClick={() => setSelectedBusId(bus.id)}
                    className={`prismatic-subcard tactile-btn rounded-2xl p-3.5 text-left ${
                      bus.id === selectedBusId
                        ? 'ring-2 ring-indigo-500 dark:ring-cyan-400'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold">
                        <Bus className="h-3.5 w-3.5 text-indigo-500" />
                        {bus.label}
                      </span>
                      <span className="font-mono-timer text-[10px] font-bold text-slate-500">
                        {bus.status}
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="font-mono-timer text-base font-extrabold">{occPct}%</span>
                      <span className="font-mono-timer text-[10px] font-semibold text-slate-500">
                        Gap: {gapMin}m
                      </span>
                    </div>

                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(100, occPct)}%` }}
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                      <span>{bus.passengers}/{bus.standardCapacity} pax</span>
                      <span className="inline-flex items-center gap-1 font-mono-timer font-bold">
                        <Gauge className="h-3 w-3 text-cyan-500" />
                        {bus.speedKmh} km/h
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <CorridorSparklines
              activeHistory={simState.active.history}
              shadowHistory={simState.shadow.history}
            />
          </div>
        )}
      </section>
    </div>
  );
};
