import React from 'react';
import {
  Activity,
  BrainCircuit,
  Bus,
  Moon,
  Pause,
  Play,
  Radar,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { CORRIDOR_LIST } from '../../data/corridors.ts';
import { type AppTab, useTransitSim } from '../../context/TransitSimContext.tsx';
import type { CorridorId, SimulationSpeed } from '../../types/transit.ts';

const TABS: Array<{ id: AppTab; label: string; shortLabel: string; icon: React.ReactNode }> = [
  {
    id: 'COMMUTER',
    label: 'Commuter Radar',
    shortLabel: 'Commuter',
    icon: <Radar className="h-4 w-4" />,
  },
  {
    id: 'OPS',
    label: 'Ops & What-If Simulator',
    shortLabel: 'Simulator',
    icon: <SlidersHorizontal className="h-4 w-4" />,
  },
  {
    id: 'REASONING',
    label: 'Decision & SDG 11 Reasoning',
    shortLabel: 'SDG 11 Logic',
    icon: <BrainCircuit className="h-4 w-4" />,
  },
];

const SPEEDS: Array<{ value: SimulationSpeed; label: string }> = [
  { value: 0, label: 'Pause' },
  { value: 1, label: '1×' },
  { value: 2, label: '2×' },
  { value: 5, label: '5×' },
];

export const TopNavShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    simState,
    corridor,
    activeTab,
    setActiveTab,
    speed,
    setSpeed,
    isDark,
    toggleDark,
    selectCorridor,
    resetScenario,
    toast,
    dismissToast,
  } = useTransitSim();

  const toastToneClass =
    toast?.tone === 'success'
      ? 'border-emerald-300/80 bg-emerald-50/95 text-emerald-950 dark:border-emerald-700/80 dark:bg-emerald-950/90 dark:text-emerald-100'
      : toast?.tone === 'warning'
        ? 'border-amber-300/80 bg-amber-50/95 text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/90 dark:text-amber-100'
        : 'border-indigo-200 bg-white/95 text-slate-900 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100';

  return (
    <div className="bg-prismatic-canvas min-h-screen text-slate-900 transition-colors dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-[#2E3646] dark:bg-[#141821]/85">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6">
          {/* Top Brand + Global Simulation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="electric-hero flex h-10 w-10 items-center justify-center rounded-2xl text-white">
                <Bus className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-base font-extrabold tracking-tight sm:text-lg">
                    MetroPulse · SDG 11
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/70 bg-emerald-50 px-2 py-0.5 font-mono-timer text-[10px] font-bold text-emerald-700 dark:border-emerald-700/70 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <Activity className="h-3 w-3" />
                    TICK {simState.active.tick}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Smart Transit Tracking &amp; Crowd-Balancing Prototype · {corridor.summary}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="corridor-select">
                Select Bus Corridor
              </label>
              <select
                id="corridor-select"
                value={simState.corridorId}
                onChange={(e) => selectCorridor(e.target.value as CorridorId)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-xs outline-none focus:border-indigo-500 dark:border-[#2E3646] dark:bg-[#1E2430] dark:text-slate-100"
              >
                {CORRIDOR_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.routeNumber}: {c.name}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-[#2E3646] dark:bg-[#1E2430]">
                {SPEEDS.map((item) => {
                  const active = speed === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setSpeed(item.value)}
                      className={`tactile-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono-timer text-[11px] font-bold ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {item.value === 0 ? (
                        <Pause className="h-3 w-3" />
                      ) : item.value === 1 ? (
                        <Play className="h-3 w-3" />
                      ) : null}
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={resetScenario}
                title="Reset Scenario"
                className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-[#2E3646] dark:bg-[#1E2430] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>

              <button
                type="button"
                onClick={toggleDark}
                aria-label="Toggle color theme"
                className="tactile-btn inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2E3646] dark:bg-[#1E2430] dark:text-amber-300 dark:hover:bg-slate-800"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 3-Tab Mode Switcher */}
          <nav aria-label="Prototype Views" className="flex flex-wrap items-center gap-2">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`tactile-btn inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold tracking-tight transition-all sm:text-sm ${
                    active
                      ? 'electric-cta text-white'
                      : 'border border-slate-200/90 bg-white/80 text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-[#2E3646] dark:bg-[#1E2430]/80 dark:text-slate-300 dark:hover:text-cyan-300'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>

      {toast && (
        <div
          role="status"
          className={`animate-panel-in fixed right-4 bottom-4 z-50 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border p-3.5 shadow-xl backdrop-blur-xl ${toastToneClass}`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div>
              <p className="text-xs font-extrabold">{toast.title}</p>
              <p className="mt-0.5 text-[11px] opacity-90">{toast.body}</p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              className="rounded-lg p-1 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
