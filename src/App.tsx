import React from 'react';
import { InterfaceLauncher } from './components/layout/InterfaceLauncher.tsx';
import { TopNavShell } from './components/layout/TopNavShell.tsx';
import { OpsSimulatorTab } from './components/ops/OpsSimulatorTab.tsx';
import { CommuterRadarTab } from './components/portals/CommuterRadarTab.tsx';
import { ReasoningStudioTab } from './components/reasoning/ReasoningStudioTab.tsx';
import { TransitSimProvider, useTransitSim } from './context/TransitSimContext.tsx';

const ActiveTabRouter: React.FC = () => {
  const { activeTab } = useTransitSim();

  if (activeTab === 'LAUNCHER') {
    return <InterfaceLauncher />;
  }

  if (activeTab === 'COMMUTER') {
    return <CommuterRadarTab />;
  }

  if (activeTab === 'OPS') {
    return <OpsSimulatorTab />;
  }

  return <ReasoningStudioTab />;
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
