import React from 'react';
import {
  AlertTriangle,
  Bus,
  Flame,
  Gauge,
  GitCommitHorizontal,
  PlusCircle,
  SkipForward,
  Sliders,
  Sparkles,
  ZapOff,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '../../data/corridors.ts';
import { useTransitSim } from '../../context/TransitSimContext.tsx';
import type { InterventionFlags, ScenarioPresetId } from '../../types/transit.ts';
import { MultiBusCorridorMap } from '../map/MultiBusCorridorMap.tsx';
import { CorridorSparklines } from './CorridorSparklines.tsx';

const INTERVENTION_ITEMS: Array<{
  key: keyof InterventionFlags;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'nudgesEnabled',
    title: 'Occupancy Visibility & Nudges',
    subtitle: '45–50% of riders defer from >72% crowded buses to quieter trailing units.',
    icon: <Sparkles className="h-4 w-4 text-indigo-500" />,
  },
  {
    key: 'antiBunchingEnabled',
    title: 'Anti-Bunching Headway Control',
    subtitle: 'Holds trailing buses 1–2 ticks when gap drops below 55% of target headway.',
    icon: <GitCommitHorizontal className="h-4 w-4 text-cyan-500" />,
  },
  {
    key: 'skipStopEnabled',
    title: 'Express Skip-Stop (Leapfrog)',
    subtitle: 'Routes <45% full trailing buses past low-demand stops to bottleneck hubs.',
    icon: <SkipForward className="h-4 w-4 text-emerald-500" />,
  },
];

export const OpsSimulatorTab: React.FC = () => {
  const {
    simState,
    corridor,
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

  const hasReliefBus = simState.active.buses.some((b) => b.id === 'R1');
  const stopsCount = simState.active.stops.length;

  return (
    <div className="animate-panel-in space-y-5">
      {/* Presets + Live Interventions Control Deck */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Scenario Presets */}
        <section className="prismatic-card rounded-3xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
              <Sliders className="h-3.5 w-3.5" />
              1-Click Scenario Presets
            </span>
            {highlightedRuleId && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono-timer text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-cyan-300">
                Testing: {highlightedRuleId}
              </span>
            )}
          </div>

          <div className="mt-3 space-y-2.5">
            {(Object.keys(SCENARIO_PRESETS) as ScenarioPresetId[]).map((presetId) => {
              const preset = SCENARIO_PRESETS[presetId];
              const isSelected = simState.presetId === presetId;
              return (
                <button
                  key={presetId}
                  type="button"
                  onClick={() => applyPreset(presetId)}
                  className={`tactile-btn w-full rounded-2xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/80 shadow-xs dark:border-cyan-500 dark:bg-indigo-950/45'
                      : 'border-slate-200/80 bg-white/70 hover:border-indigo-300 dark:border-[#2E3646] dark:bg-[#141821]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-extrabold">{preset.name}</span>
                    <span className="rounded-full bg-slate-900/5 px-2 py-0.5 text-[10px] font-extrabold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Toggles & Action Triggers */}
        <section className="prismatic-card flex flex-col justify-between rounded-3xl p-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                Active System Interventions
              </span>
              <span className="font-mono-timer text-xs font-bold text-slate-500 dark:text-slate-400">
                Demand ×{simState.demandMultiplier}
                {simState.surgeActive ? ' (SURGE)' : ''}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {INTERVENTION_ITEMS.map((item) => {
                const enabled = simState.active.interventions[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleIntervention(item.key)}
                    className={`tactile-btn flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left ${
                      enabled
                        ? 'border-emerald-300/80 bg-emerald-50/55 dark:border-emerald-800/80 dark:bg-emerald-950/30'
                        : 'border-slate-200/80 bg-slate-50/60 dark:border-[#2E3646] dark:bg-[#141821]/60'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">{item.icon}</div>
                      <div>
                        <p className="text-xs font-extrabold sm:text-sm">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 font-mono-timer text-[11px] font-extrabold ${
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
          </div>

          {/* Disruption & Relief Triggers */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={triggerSurge}
              disabled={simState.surgeActive}
              className="tactile-btn inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-extrabold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200"
            >
              <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              {simState.surgeActive
                ? 'Rush-Hour Surge Active'
                : 'Trigger Rush-Hour Surge (+45% Demand)'}
            </button>

            <button
              type="button"
              onClick={toggleReliefBus}
              className={`tactile-btn inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-extrabold text-white ${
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
      </div>

      {/* Live Multi-Bus Schematic */}
      <MultiBusCorridorMap
        corridor={corridor}
        buses={simState.active.buses}
        stops={simState.active.stops}
        selectedStopId={selectedStopId}
        selectedBusId={selectedBusId}
        onSelectStop={setSelectedStopId}
        onSelectBus={setSelectedBusId}
      />

      {/* Fleet Telemetry Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {simState.active.buses.map((bus) => {
          const occPct = Math.round((bus.passengers / bus.standardCapacity) * 100);
          const stop = simState.active.stops[bus.currentStopIndex];
          const isSelected = bus.id === selectedBusId;
          const barColor =
            occPct <= 60 ? 'bg-emerald-500' : occPct <= 85 ? 'bg-amber-500' : 'bg-rose-500';
          return (
            <button
              key={bus.id}
              type="button"
              onClick={() => setSelectedBusId(bus.id)}
              className={`prismatic-card tactile-btn rounded-2xl p-4 text-left ${
                isSelected ? 'ring-2 ring-indigo-500 dark:ring-cyan-400' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold">
                  <Bus className="h-4 w-4 text-indigo-500" />
                  {bus.label}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono-timer text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {bus.status}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="font-mono-timer text-lg font-extrabold">{occPct}%</span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {bus.passengers}/{bus.standardCapacity} pax
                </span>
              </div>

              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${barColor}`}
                  style={{ width: `${Math.min(100, occPct)}%` }}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span className="truncate">Near: {stop?.shortName}</span>
                <span className="inline-flex items-center gap-1 font-mono-timer font-bold">
                  <Gauge className="h-3 w-3 text-cyan-500" />
                  {bus.speedKmh} km/h
                </span>
              </div>

              {occPct > 85 && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-3 w-3" />
                  Crush-load risk ({bus.currentStopIndex + 1}/{stopsCount})
                </p>
              )}
            </button>
          );
        })}
      </section>

      {/* Live Trend Sparklines */}
      <CorridorSparklines
        activeHistory={simState.active.history}
        shadowHistory={simState.shadow.history}
      />
    </div>
  );
};
