import React from 'react';
import {
  BrainCircuit,
  Bus,
  LayoutGrid,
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

const INTERFACE_TABS: Array<{
  id: Exclude<AppTab, 'LAUNCHER'>;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'COMMUTER', label: 'Commuter', icon: <Radar className="h-3.5 w-3.5" /> },
  { id: 'OPS', label: 'Fleet Ops', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
  { id: 'REASONING', label: 'TRD Logic', icon: <BrainCircuit className="h-3.5 w-3.5" /> },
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
      <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/80 backdrop-blur-xl dark:border-[#2E3646] dark:bg-[#141821]/85">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
          {/* Compact Brand + Back to Launcher */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('LAUNCHER')}
              className="tactile-btn flex items-center gap-2.5 rounded-2xl pr-2 text-left hover:opacity-85"
              title="Back to Interface Selector"
            >
              <span className="electric-hero flex h-9 w-9 items-center justify-center rounded-xl text-white">
                <Bus className="h-4.5 w-4.5" />
              </span>
              <div>
                <h1 className="font-display text-sm font-extrabold tracking-tight sm:text-base">
                  MetroPulse
                </h1>
                <p className="font-mono-timer text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  SDG 11 · TICK {simState.active.tick}
                </p>
              </div>
            </button>

            {activeTab !== 'LAUNCHER' && (
              <div className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/70 p-0.5 sm:inline-flex dark:border-[#2E3646] dark:bg-[#1E2430]">
                {INTERFACE_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`tactile-btn inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        active
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Slim Essential Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {activeTab !== 'LAUNCHER' && (
              <button
                type="button"
                onClick={() => setActiveTab('LAUNCHER')}
                className="tactile-btn inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:hidden dark:border-[#2E3646] dark:bg-[#1E2430] dark:text-slate-200"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Switch
              </button>
            )}

            <label className="sr-only" htmlFor="corridor-select">
              Select Bus Corridor
            </label>
            <select
              id="corridor-select"
              value={simState.corridorId}
              onChange={(e) => selectCorridor(e.target.value as CorridorId)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 dark:border-[#2E3646] dark:bg-[#1E2430] dark:text-slate-100"
            >
              {CORRIDOR_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.routeNumber}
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
                    className={`tactile-btn inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono-timer text-[11px] font-bold ${
                      active
                        ? 'bg-indigo-600 text-white'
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
              aria-label="Reset Scenario"
              className="tactile-btn inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2E3646] dark:bg-[#1E2430] dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleDark}
              aria-label="Toggle color theme"
              className="tactile-btn inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2E3646] dark:bg-[#1E2430] dark:text-amber-300"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6">{children}</main>

      {toast && (
        <div
          role="status"
          className={`animate-panel-in fixed right-4 bottom-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border p-3.5 shadow-xl backdrop-blur-xl ${toastToneClass}`}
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
