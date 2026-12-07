import React from 'react';
import { TopNavShell } from './components/layout/TopNavShell.tsx';
import { CommuterRadarTab } from './components/portals/CommuterRadarTab.tsx';
import { TransitSimProvider, useTransitSim } from './context/TransitSimContext.tsx';

const ActiveTabRouter: React.FC = () => {
  const { activeTab, corridor } = useTransitSim();

  if (activeTab === 'COMMUTER') {
    return <CommuterRadarTab />;
  }

  return (
    <div className="prismatic-card animate-panel-in rounded-3xl p-6">
      <p className="font-mono-timer text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
        {activeTab} · {corridor.routeNumber}
      </p>
      <h2 className="font-display mt-1 text-xl font-extrabold">{corridor.name}</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Tab panel coming in Tasks 7–8.
      </p>
    </div>
  );
};

export function App() {
  return (
    <TransitSimProvider>
      <TopNavShell>
        <ActiveTabRouter />
      </TopNavShell>
    </TransitSimProvider>
  );
}

export default App;
