import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CORRIDORS, SCENARIO_PRESETS } from '../data/corridors.ts';
import { shiftWaitingCohort } from '../simulation/commuterAdvisor.ts';
import {
  applyScenarioPreset,
  computeComparisonMetrics,
  createSimulationState,
  dispatchReliefBus,
  recallReliefBus,
  setInterventions,
  stepSimulation,
  triggerDemandSurge,
} from '../simulation/transitEngine.ts';
import type {
  ComparisonMetrics,
  CorridorDefinition,
  CorridorId,
  DecisionRuleTestConfig,
  InterventionFlags,
  ScenarioPresetId,
  SimulationSpeed,
  SimulationState,
} from '../types/transit.ts';

export type AppTab = 'LAUNCHER' | 'COMMUTER' | 'OPS' | 'REASONING';

export interface ToastNotice {
  id: number;
  title: string;
  body: string;
  tone: 'info' | 'success' | 'warning';
}

interface TransitSimContextValue {
  simState: SimulationState;
  corridor: CorridorDefinition;
  comparisonMetrics: ComparisonMetrics;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  speed: SimulationSpeed;
  setSpeed: (speed: SimulationSpeed) => void;
  isDark: boolean;
  toggleDark: () => void;
  selectedStopId: string;
  setSelectedStopId: (stopId: string) => void;
  selectedBusId: string;
  setSelectedBusId: (busId: string) => void;
  highlightedRuleId: string | null;
  setHighlightedRuleId: (ruleId: string | null) => void;
  toast: ToastNotice | null;
  dismissToast: () => void;
  selectCorridor: (corridorId: CorridorId) => void;
  resetScenario: () => void;
  applyPreset: (presetId: ScenarioPresetId) => void;
  toggleIntervention: (key: keyof InterventionFlags) => void;
  triggerSurge: () => void;
  toggleReliefBus: () => void;
  performCohortShift: (stopId: string, fromBusId: string, toBusId: string) => void;
  runRuleSimulationTest: (ruleId: string, config: DecisionRuleTestConfig) => void;
}

const TransitSimContext = createContext<TransitSimContextValue | null>(null);

export const TransitSimProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [simState, setSimState] = useState<SimulationState>(() =>
    createSimulationState('101', 'BALANCED_SMART')
  );
  const [activeTab, setActiveTab] = useState<AppTab>('LAUNCHER');
  const [speed, setSpeed] = useState<SimulationSpeed>(1);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [selectedStopId, setSelectedStopId] = useState<string>(() => CORRIDORS['101'].stops[5].id);
  const [selectedBusId, setSelectedBusId] = useState<string>(
    () => CORRIDORS['101'].initialBuses[0].id
  );
  const [highlightedRuleId, setHighlightedRuleId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const simStateRef = useRef<SimulationState>(simState);
  simStateRef.current = simState;

  const pushToast = useCallback(
    (title: string, body: string, tone: ToastNotice['tone'] = 'info') => {
      setToast({ id: Date.now(), title, body, tone });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    if (speed === 0) return;
    const intervalMs = Math.max(120, Math.round(650 / speed));
    const timer = window.setInterval(() => {
      setSimState((prev) => stepSimulation(prev));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [speed]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const corridor = CORRIDORS[simState.corridorId];
  const comparisonMetrics = useMemo(() => computeComparisonMetrics(simState), [simState]);

  const toggleDark = useCallback(() => setIsDark((d) => !d), []);

  const selectCorridor = useCallback(
    (corridorId: CorridorId) => {
      const target = CORRIDORS[corridorId];
      setSimState((prev) => createSimulationState(corridorId, prev.presetId));
      setSelectedStopId(target.stops[Math.min(5, target.stops.length - 1)].id);
      setSelectedBusId(target.initialBuses[0].id);
      pushToast(`Switched to ${target.routeNumber}`, target.name, 'info');
    },
    [pushToast]
  );

  const resetScenario = useCallback(() => {
    setSimState((prev) => createSimulationState(prev.corridorId, prev.presetId));
    setSelectedBusId(CORRIDORS[simState.corridorId].initialBuses[0].id);
    pushToast('Simulation Reset', 'Active fleet and shadow baseline re-warmed for 25 ticks.', 'info');
  }, [pushToast, simState.corridorId]);

  const applyPreset = useCallback(
    (presetId: ScenarioPresetId) => {
      const preset = SCENARIO_PRESETS[presetId];
      setSimState((prev) => applyScenarioPreset(prev, presetId));
      setSelectedBusId(CORRIDORS[simState.corridorId].initialBuses[0].id);
      pushToast(`Preset: ${preset.name}`, preset.description, 'info');
    },
    [pushToast, simState.corridorId]
  );

  const toggleIntervention = useCallback(
    (key: keyof InterventionFlags) => {
      setSimState((prev) =>
        setInterventions(prev, {
          [key]: !prev.active.interventions[key],
        })
      );
    },
    []
  );

  const triggerSurge = useCallback(() => {
    setSimState((prev) => triggerDemandSurge(prev));
    pushToast(
      'Rush-Hour Surge Active',
      'Stop inflows spiked across the corridor and shadow twin.',
      'warning'
    );
  }, [pushToast]);

  const toggleReliefBus = useCallback(() => {
    const hasRelief = simState.active.buses.some((b) => b.id === 'R1');
    if (hasRelief) {
      setSimState((prev) => {
        const next = recallReliefBus(prev);
        return next;
      });
      if (selectedBusId === 'R1') {
        setSelectedBusId(corridor.initialBuses[0].id);
      }
      pushToast('Relief Bus Recalled', 'Electric relief unit R1 removed from corridor.', 'info');
    } else {
      setSimState((prev) => dispatchReliefBus(prev));
      setSelectedBusId('R1');
      pushToast(
        'Relief Bus R1 Dispatched',
        'Spawned 2 stops upstream of highest passenger queue at 0% load.',
        'success'
      );
    }
  }, [corridor.initialBuses, pushToast, selectedBusId, simState.active.buses]);

  const performCohortShift = useCallback(
    (stopId: string, fromBusId: string, toBusId: string) => {
      const result = shiftWaitingCohort(simStateRef.current, stopId, fromBusId, toBusId, 8);
      setSimState(result.state);
      setSelectedBusId(toBusId);
      if (result.shiftedCount > 0) {
        pushToast(
          `Shifted ${result.shiftedCount} Waiting Riders → ${toBusId}`,
          'Voluntary boarding deferral flattened peak load on the lead bus.',
          'success'
        );
      } else {
        pushToast(
          'Stop Queue Already Clear',
          'No waiting riders left at this stop to defer right now.',
          'info'
        );
      }
    },
    [pushToast]
  );

  const runRuleSimulationTest = useCallback(
    (ruleId: string, config: DecisionRuleTestConfig) => {
      setHighlightedRuleId(ruleId);
      setSimState((prev) => {
        let next = applyScenarioPreset(prev, config.presetId);
        next = setInterventions(next, config.interventions);
        if (config.triggerSurge) {
          next = triggerDemandSurge(next);
        }
        if (config.dispatchRelief) {
          next = dispatchReliefBus(next);
        }
        return next;
      });
      if (config.dispatchRelief) {
        setSelectedBusId('R1');
      } else if (selectedBusId === 'R1') {
        setSelectedBusId(corridor.initialBuses[0].id);
      }
      setActiveTab('OPS');
      pushToast(
        'Decision Rule Loaded in Simulator',
        'Watch live fleet spacing, queues, and shadow twin deltas respond.',
        'success'
      );
    },
    [pushToast]
  );

  const value: TransitSimContextValue = {
    simState,
    corridor,
    comparisonMetrics,
    activeTab,
    setActiveTab,
    speed,
    setSpeed,
    isDark,
    toggleDark,
    selectedStopId,
    setSelectedStopId,
    selectedBusId,
    setSelectedBusId,
    highlightedRuleId,
    setHighlightedRuleId,
    toast,
    dismissToast,
    selectCorridor,
    resetScenario,
    applyPreset,
    toggleIntervention,
    triggerSurge,
    toggleReliefBus,
    performCohortShift,
    runRuleSimulationTest,
  };

  return <TransitSimContext.Provider value={value}>{children}</TransitSimContext.Provider>;
};

export function useTransitSim(): TransitSimContextValue {
  const ctx = useContext(TransitSimContext);
  if (!ctx) {
    throw new Error('useTransitSim must be used within TransitSimProvider');
  }
  return ctx;
}
