import React from 'react';
import { ArrowRight, BrainCircuit, Bus, Radar, SlidersHorizontal } from 'lucide-react';
import { type AppTab, useTransitSim } from '../../context/TransitSimContext.tsx';

export const InterfaceLauncher: React.FC = () => {
  const { corridor, simState, comparisonMetrics, setActiveTab } = useTransitSim();

  const cards: Array<{
    tab: Exclude<AppTab, 'LAUNCHER'>;
    priority: string;
    title: string;
    subtitle: string;
    liveStat: string;
    icon: React.ReactNode;
  }> = [
    {
      tab: 'COMMUTER',
      priority: 'Primary · Rider Interface',
      title: 'Commuter Radar',
      subtitle: 'Live arrival ETAs, smart "Board vs. Wait" decisions, and bus occupancy.',
      liveStat: `${simState.active.buses.length} live buses · ${comparisonMetrics.active.avgWaitMinutes} min avg wait`,
      icon: <Radar className="h-5 w-5" />,
    },
    {
      tab: 'OPS',
      priority: 'Control · Fleet Interface',
      title: 'Fleet Ops & Simulator',
      subtitle: 'Anti-bunching headway pacing, rush-hour surges, and relief dispatch.',
      liveStat: `${comparisonMetrics.active.overcrowdedRatePct}% overcrowded vs ${comparisonMetrics.shadow.overcrowdedRatePct}% unregulated`,
      icon: <SlidersHorizontal className="h-5 w-5" />,
    },
    {
      tab: 'REASONING',
      priority: 'Analysis · TRD & SDG 11',
      title: 'TRD Logic & Impact',
      subtitle: 'Conditional logic rules, MCDA weighted scoring, and Shadow Twin KPIs.',
      liveStat: `${comparisonMetrics.estimatedDailyCo2SavedKg} kg/day CO₂ avoided`,
      icon: <BrainCircuit className="h-5 w-5" />,
    },
  ];

  return (
    <div className="animate-panel-in mx-auto flex min-h-[calc(100vh-8rem)] max-w-4xl flex-col justify-center py-4">
      <div className="prismatic-card rounded-[2rem] p-6 sm:p-10">
        {/* Sreenidhi-Style Clean Centered Header */}
        <div className="flex flex-col items-center text-center">
          <div className="electric-hero flex h-14 w-14 items-center justify-center rounded-2xl text-white">
            <Bus className="h-7 w-7" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/80 px-3 py-0.5 font-mono-timer text-[11px] font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-cyan-300">
            SDG 11 · {corridor.routeNumber}
          </span>
          <h2 className="font-display mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            MetroPulse Smart Transit
          </h2>
          <p className="mt-1.5 max-w-lg text-sm text-slate-600 dark:text-slate-300">
            Select an interface by role and importance—zero sign-in required.
          </p>
        </div>

        {/* 3 Clean Sreenidhi-Style Role Tiles */}
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <button
              key={card.tab}
              type="button"
              onClick={() => setActiveTab(card.tab)}
              className="futuristic-tile group flex flex-col justify-between rounded-3xl border border-slate-200/85 bg-white/80 p-5 text-left hover:border-indigo-400 dark:border-[#2E3646] dark:bg-[#141821]/85 dark:hover:border-cyan-400 cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/12 to-cyan-500/15 text-indigo-600 ring-1 ring-indigo-500/15 transition group-hover:scale-105 dark:text-cyan-300">
                    {card.icon}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600 dark:group-hover:text-cyan-300" />
                </div>

                <p className="mt-4 font-mono-timer text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
                  {card.priority}
                </p>
                <h3 className="font-display mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {card.subtitle}
                </p>
              </div>

              <div className="mt-5 border-t border-slate-200/70 pt-3 font-mono-timer text-[11px] font-bold text-slate-700 dark:border-[#2E3646] dark:text-slate-300">
                {card.liveStat}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
