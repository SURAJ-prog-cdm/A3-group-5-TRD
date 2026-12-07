# MetroPulse SDG 11 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone, zero-backend interactive smart bus tracking and occupancy prototype web app (`MetroPulse SDG 11`) in `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit`, reusing Sreenidhi Express's Prismatic Daylight aesthetic to demonstrate how real-time tracking and occupancy visibility reduce passenger waiting time and overcrowding.

**Architecture:** Frontend-only React 19 + TypeScript + Vite + Tailwind CSS v4 app driven by a deterministic client-side transit simulation engine (`transitEngine.ts`) and commuter decision advisor (`commuterAdvisor.ts`). Every tick advances both the active smart fleet and a parallel unregulated shadow baseline twin fed by the same deterministic demand stream, powering three instant-access tabs (`Commuter Radar`, `Ops & What-If Simulator`, and `Decision & SDG 11 Reasoning`) with no login wall.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, Node 24 native test runner (`node --test`).

**Spec:** `C:\Users\Rajeshwari\.gemini\antigravity\brain\f90ae95b-e6a7-4ef8-a411-b34f1b33dc9c\2026-12-07-sdg11-smart-transit-design.md`

## Global Constraints

- Must live in a separate directory `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit`; never modify `sreenidhi-transitpulse`.
- Zero backend, database, authentication/login wall, or external paid API keys (`npm install && npm run dev` must work out of the box).
- Visual DNA from Sreenidhi Express: Prismatic Daylight architectural grid (`#F7F9FF` light / `#141821` dark), Electric Indigo (`#4F46E5`) to Cyan (`#06B6D4`) hero surfaces, frosted porcelain `.prismatic-card` panels, `Archivo` / `Inter` / `JetBrains Mono` typography, and `lucide-react` icons.
- Standard bus capacity = 50 (34 seated + 16 comfortable standing); soft cap 55 when Smart Nudges ON, crush cap 65 when OFF.
- No fake static charts: every KPI and trend sparkline must derive from live simulation state and the parallel unregulated shadow twin.
- Use `verbatimModuleSyntax` + `erasableSyntaxOnly` + `.ts` explicit extensions on non-React shared engine/data imports so both Vite and Node 24 `node --test` execute TypeScript directly.

## Review Focus

1. **Single-bus / missing trailing bus fallback:** If a corridor has only 1 active bus or no trailing bus within 6 minutes, `evaluateBoardingDecision` must gracefully recommend boarding the available bus without dividing by zero or referencing `undefined`.
2. **Express Skip-Stop safety & anti-starvation:** A bus on Express Skip-Stop must never skip a stop where any onboard passenger needs to alight, and no skipped stop may wait longer than 10 ticks without service.
3. **Relief bus idempotency & clean recall:** Repeated `dispatchReliefBus` calls must cap active relief buses at 1 (`R1`), and `recallReliefBus` must remove only `R1` while preserving scheduled fleet selection.
4. **Shadow twin parity across resets/switches/surges:** Switching corridors, triggering a rush-hour surge, or resetting scenarios must reset/update both the active fleet and the shadow baseline twin with identical demand seeds so Tab 3 metrics never mix corridors or stale history.
5. **Cohort diversion clamping:** `shiftWaitingCohort` at a stop with fewer than 8 waiting riders (including 0) must clamp to available riders and never produce negative stop queues or negative bus occupancy.

---

## File Structure

- `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `index.html`, `src/index.css` — Project scaffold & Prismatic Daylight theme tokens.
- `src/types/transit.ts` — Shared TypeScript interfaces for corridors, stops, buses, simulation state, shadow twin, and metrics.
- `src/data/corridors.ts` — 3 Hyderabad public transit corridors (`101`, `204`, `308`) and 3 scenario presets (`BALANCED_SMART`, `UNREGULATED_RUSH`, `METRO_FEEDER_SURGE`).
- `src/simulation/transitEngine.ts` — Deterministic tick engine, parallel shadow baseline twin, intervention physics, relief bus lifecycle, and KPI aggregator.
- `src/simulation/commuterAdvisor.ts` — Stop arrival ETAs, "Board vs. Wait" decision evaluator, cohort diversion helper, and next-3-stops load predictor.
- `src/context/TransitSimContext.tsx` — React context managing simulation timer (`Pause`/`1×`/`2×`/`5×`), theme (`light`/`dark`), active tab, selected corridor/stop/bus, and action dispatchers.
- `src/components/layout/TopNavShell.tsx` — Header, 3-tab switcher, corridor dropdown, speed/reset controls, theme toggle, and toast banner.
- `src/components/map/MultiBusCorridorMap.tsx` — Upgraded cubic-Bézier SVG schematic map showing all corridor buses, radar rings, status badges, queue pills, and metro interchange markers.
- `src/components/commuter/BoardingDecisionHero.tsx` — Electric gradient hero card with live arrivals and one-click `"Choose Bus ... (+Shift Waiting Cohort)"`.
- `src/components/commuter/BusCabinVisualizer.tsx` — Interactive 2D top-down 34-seat + 16-standing + crush-overflow cabin layout and next-3-stops bars.
- `src/components/commuter/MetroInterchangeCard.tsx` — Conditional metro interchange/feeder trade-off card for stops with rail links.
- `src/components/portals/CommuterRadarTab.tsx` — Tab 1 layout assembling Hero, Corridor Map, 2D Cabin Visualizer, and Interchange Helper.
- `src/components/ops/CorridorSparklines.tsx` — Lightweight SVG trend sparklines for avg wait time & peak occupancy %.
- `src/components/ops/OpsSimulatorTab.tsx` — Tab 2 layout with scenario presets, intervention toggles, surge/relief buttons, fleet telemetry cards, and sparklines.
- `src/data/decisionMatrix.ts` — Structured Problem → Signal → Reasoning → Action definitions and simulator test configs.
- `src/components/reasoning/DecisionMatrixCard.tsx` — Interactive expandable decision rule card with `"Test This in Simulator"`.
- `src/components/reasoning/ReasoningStudioTab.tsx` — Tab 3 layout with live Shadow Twin Scorecard, expandable Assumptions & Formulas drawer, Decision Matrix, and SDG 11.2 summary.
- `src/App.tsx`, `src/main.tsx` — Root composition and entry point.
- `tests/corridors.test.ts`, `tests/transitEngine.test.ts`, `tests/commuterAdvisor.test.ts` — Node 24 native unit tests.

---

### Task 1: Project Scaffold, Prismatic Daylight Theme, & Corridor Data Model

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\package.json`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\vite.config.ts`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\tsconfig.json`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\tsconfig.app.json`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\index.html`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\index.css`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\types\transit.ts`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\data\corridors.ts`
- Test: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\tests\corridors.test.ts`

**Interfaces:**
- Produces in `src/types/transit.ts`: `CorridorId`, `ScenarioPresetId`, `SimulationSpeed` (`0 | 1 | 2 | 5`), `BusStatus` (`'MOVING' | 'BOARDING' | 'HEADWAY_HOLD' | 'EXPRESS_SKIP' | 'RELIEF_ACTIVE'`), `StopDefinition`, `StopState`, `BusUnit`, `InterventionFlags` (`nudgesEnabled`, `antiBunchingEnabled`, `skipStopEnabled`), `CorridorDefinition`, `ScenarioPreset`, `TickSnapshot`, `FleetWorldState`, `SimulationState`, `ComparisonMetrics`, `ModelAssumptions`.
- Produces in `src/data/corridors.ts`: `CORRIDORS: Record<CorridorId, CorridorDefinition>` (`'101'`, `'204'`, `'308'`), `CORRIDOR_LIST: CorridorDefinition[]`, `SCENARIO_PRESETS: Record<ScenarioPresetId, ScenarioPreset>`.

- [ ] **Step 1: Initialize project config, dependencies, and Prismatic Daylight styling**

Create `package.json` (`react`, `react-dom`, `lucide-react`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `tailwindcss`, `typescript`, scripts `dev`, `build`, `preview`, `test: node --test tests/*.test.ts`), `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json` (`allowImportingTsExtensions`, `verbatimModuleSyntax`, `erasableSyntaxOnly`), `index.html` (Google Fonts `Archivo`, `Inter`, `JetBrains Mono` + title `MetroPulse SDG 11 — Smart Transit & Crowd-Balancing Prototype`), and `src/index.css` (Prismatic Daylight `.bg-prismatic-canvas`, `.prismatic-card`, `.prismatic-subcard`, `.electric-hero`, `.electric-cta`, `.animate-bus-pulse`, `.font-mono-timer`, dark mode variant). Run `git init` and `npm install`.

- [ ] **Step 2: Write the failing corridor data test**

Create `tests/corridors.test.ts`:
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { CORRIDORS, CORRIDOR_LIST, SCENARIO_PRESETS } from '../src/data/corridors.ts';

test('defines 3 Hyderabad corridors with 10 stops each and 3-4 initial buses', () => {
  assert.equal(CORRIDOR_LIST.length, 3);
  for (const c of CORRIDOR_LIST) {
    assert.equal(c.stops.length, 10, `${c.id} should have 10 stops`);
    assert.ok(c.initialBuses.length >= 3 && c.initialBuses.length <= 4);
    assert.ok(c.stops.some((s) => Boolean(s.metroInterchange)), `${c.id} needs metro interchange`);
  }
  assert.ok(CORRIDORS['101'] && CORRIDORS['204'] && CORRIDORS['308']);
  assert.ok(SCENARIO_PRESETS.BALANCED_SMART && SCENARIO_PRESETS.UNREGULATED_RUSH && SCENARIO_PRESETS.METRO_FEEDER_SURGE);
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test tests/corridors.test.ts`
Expected: FAIL with module not found (`src/data/corridors.ts`).

- [ ] **Step 4: Implement `src/types/transit.ts` and `src/data/corridors.ts`**

Define all shared interfaces in `src/types/transit.ts` (`standardCapacity: 50`, `seatedCapacity: 34`, `comfortableStanding: 16`) and populate `101` (Miyapur – Uppal), `204` (Gachibowli – Secunderabad), and `308` (LB Nagar – Nampally) with realistic stop names, demand weights, interchange flags, and `SCENARIO_PRESETS`.

- [ ] **Step 5: Run test to verify it passes and commit**

Run: `node --test tests/corridors.test.ts`
Expected: PASS (1/1).
```bash
git add package.json vite.config.ts tsconfig.json tsconfig.app.json index.html src/index.css src/types/transit.ts src/data/corridors.ts tests/corridors.test.ts
git commit -m "chore: scaffold MetroPulse SDG 11 app, theme, and corridor data"
```

---

### Task 2: Deterministic Transit Simulation Engine & Parallel Shadow Baseline Twin

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\simulation\transitEngine.ts`
- Test: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\tests\transitEngine.test.ts`

**Interfaces:**
- Consumes: `src/types/transit.ts`, `CORRIDORS`, `SCENARIO_PRESETS` from `src/data/corridors.ts`.
- Produces in `src/simulation/transitEngine.ts`:
  - `DEFAULT_MODEL_ASSUMPTIONS: ModelAssumptions`
  - `createSimulationState(corridorId: CorridorId, presetId?: ScenarioPresetId): SimulationState` (defaults `presetId` to `'BALANCED_SMART'` with morning-rush demand `1.3` and smart interventions ON, pre-warmed 25 ticks)
  - `stepSimulation(state: SimulationState): SimulationState`
  - `setInterventions(state: SimulationState, patch: Partial<InterventionFlags>): SimulationState`
  - `applyScenarioPreset(state: SimulationState, presetId: ScenarioPresetId): SimulationState`
  - `triggerDemandSurge(state: SimulationState): SimulationState`
  - `dispatchReliefBus(state: SimulationState): SimulationState`
  - `recallReliefBus(state: SimulationState): SimulationState`
  - `computeComparisonMetrics(state: SimulationState): ComparisonMetrics`

- [ ] **Step 1: Write the failing unit tests covering engine physics & Review Focus items 2, 3, 4**

Create `tests/transitEngine.test.ts` with tests for:
1. `initializes pre-warmed 25 ticks with parallel shadow twin on the same corridor` (`state.tick === 25`, `state.shadow.tick === 25`, buses distributed across stops > 0, no NaN values).
2. `keeps shadow twin interventions disabled and isolates KPIs when interventions improve active fleet` (after 40 ticks under rush demand, `metrics.active.overcrowdedRatePct <= metrics.shadow.overcrowdedRatePct`).
3. `express skip-stop never traps onboard passengers destined for a skipped stop and enforces 10-tick anti-starvation ceiling` (with `skipStopEnabled: true`, bus stops if `alightingByStop[stopIndex] > 0` or `stop.ticksSinceLastService >= 10`).
4. `dispatchReliefBus spawns at most one R1 upstream of worst queue and recallReliefBus removes only R1` (calling `dispatchReliefBus` twice yields 1 relief bus with `id === 'R1'`; `recallReliefBus` restores original fleet count).
5. `switching presets or triggering surge keeps active and shadow twin aligned on corridor and demand multiplier`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/transitEngine.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/simulation/transitEngine.ts`**

Implement deterministic PRNG/demand curve (`deterministicStopInflow(corridorId, stopIdx, tick, demandMultiplier, isInterchange)`), unidirectional loop movement (`(currentStopIndex + 1) % stops.length`), dwell-time penalty proportional to boarding/occupancy (`dwellTicks = 1 + Math.floor(occupancyPct / 45)`), per-bus `alightingByStop` tracking so onboard riders always alight at their destination stop, Smart Nudges (`>80%` lead + `<65%` trailing within 6 min → 45% voluntary deferral, soft 55 cap vs. 65 crush cap), Anti-Bunching (`<40%` target headway → 1–2 tick `HEADWAY_HOLD`), Express Skip-Stop (`<45%` trailing + `≥12` bottleneck + `<4` low-demand stop with `0` alighting + `10-tick` ceiling), Relief Bus `R1`, rolling 40-tick history snapshots, and `computeComparisonMetrics`.

- [ ] **Step 4: Run tests to verify they pass and commit**

Run: `node --test tests/transitEngine.test.ts`
Expected: PASS (5/5).
```bash
git add src/simulation/transitEngine.ts tests/transitEngine.test.ts
git commit -m "feat: add deterministic transit simulation engine and parallel shadow twin"
```

---

### Task 3: Commuter Decision Advisor & Cohort-Shift Helper

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\simulation\commuterAdvisor.ts`
- Test: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\tests\commuterAdvisor.test.ts`

**Interfaces:**
- Consumes: `BusUnit`, `StopState`, `SimulationState` from `src/types/transit.ts`.
- Produces in `src/simulation/commuterAdvisor.ts`:
  - `StopArrivalOption` (`bus`, `etaMinutes`, `occupancyPct`, `seatsRemaining`, `loadBand`: `'COMFORTABLE' | 'STANDING' | 'PACKED'`)
  - `BoardingRecommendation` (`action`: `'BOARD_NOW' | 'WAIT_FOR_TRAILING'`, `headline`, `rationale`, `primaryArrival: StopArrivalOption`, `recommendedArrival: StopArrivalOption`, `extraWaitMinutes`, `comfortGainPct`)
  - `getArrivalsForStop(buses: BusUnit[], stopsCount: number, stopIndex: number): StopArrivalOption[]`
  - `evaluateBoardingDecision(buses: BusUnit[], stopsCount: number, stopIndex: number): BoardingRecommendation | null`
  - `shiftWaitingCohort(state: SimulationState, stopId: string, fromBusId: string, toBusId: string, maxShift?: number): { state: SimulationState; shiftedCount: number }`
  - `predictNextStopsLoad(bus: BusUnit, stops: StopState[], count?: number): Array<{ stopName: string; projectedPct: number }>`

- [ ] **Step 1: Write the failing unit tests covering decision logic & Review Focus items 1, 5**

Create `tests/commuterAdvisor.test.ts` with tests for:
1. `recommends WAIT_FOR_TRAILING when lead bus is >80% full and trailing bus <=65% arrives within +6 min`.
2. `falls back gracefully to BOARD_NOW when only 1 bus exists or trailing bus is >6 min behind` (verifies no crash / NaN).
3. `shiftWaitingCohort clamps shifted riders to available waiting queue and bus passengers without negative values` (tests both 8-rider normal shift and 2-rider / 0-rider clamp).
4. `predictNextStopsLoad returns clamped 0-130% projections for next 3 stops`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/commuterAdvisor.test.ts`
Expected: FAIL with module not found.

- [ ] **Step 3: Implement `src/simulation/commuterAdvisor.ts`**

Implement loop-aware stop distance & ETA estimation, `BOARD_NOW` vs `WAIT_FOR_TRAILING` decision evaluator, cohort diversion across `waitingByStop` / `deferredAllocations` (recording `commuterSmartShiftsCount` + shifting up to `maxShift = 8` riders away from crowded lead bus toward `toBusId`), and next-3-stops projection.

- [ ] **Step 4: Run tests to verify they pass and commit**

Run: `node --test tests/*.test.ts`
Expected: PASS (all tests across corridors, transitEngine, commuterAdvisor).
```bash
git add src/simulation/commuterAdvisor.ts tests/commuterAdvisor.test.ts
git commit -m "feat: add commuter boarding decision engine and cohort shift helper"
```

---

### Task 4: Simulation React Context, Top Navigation Shell, & App Entry

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\context\TransitSimContext.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\layout\TopNavShell.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\App.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\main.tsx`

**Interfaces:**
- Consumes: `CORRIDOR_LIST`, `SCENARIO_PRESETS`, `transitEngine.ts`, `commuterAdvisor.ts`.
- Produces in `src/context/TransitSimContext.tsx`: `AppTab` (`'COMMUTER' | 'OPS' | 'REASONING'`), `TransitSimProvider`, `useTransitSim()` exposing `simState`, `comparisonMetrics`, `activeTab`, `setActiveTab`, `speed`, `setSpeed`, `isDark`, `toggleDark`, `selectedStopId`, `setSelectedStopId`, `selectedBusId`, `setSelectedBusId`, `highlightedRuleId`, `setHighlightedRuleId`, `toast`, `dismissToast`, `selectCorridor`, `resetScenario`, `applyPreset`, `toggleIntervention`, `triggerSurge`, `toggleReliefBus`, `performCohortShift`, `runRuleSimulationTest`.

- [ ] **Step 1: Implement `src/context/TransitSimContext.tsx`**

Manage tick interval (`500ms / speed`, paused when `speed === 0`), `light`/`dark` class toggling on `document.documentElement`, corridor switching (resetting selected stop/bus cleanly), cohort shift feedback toast, and `runRuleSimulationTest(ruleId)` which configures the matching scenario/interventions and switches to `'OPS'`.

- [ ] **Step 2: Implement `src/components/layout/TopNavShell.tsx`, `src/App.tsx`, and `src/main.tsx`**

Build the Prismatic Daylight header (`MetroPulse · SDG 11` brand badge, 3-tab switcher `Commuter Radar` / `Ops & What-If Simulator` / `Decision & SDG 11 Reasoning`, corridor selector, `Pause / 1× / 2× / 5×` segmented pills, `Reset`, Dark/Light toggle, and animated toast notification). Mount placeholder tab containers in `App.tsx` so build verification works immediately.

- [ ] **Step 3: Verify TypeScript compilation and Vite production build**

Run: `npx tsc --noEmit; npm run build`
Expected: Zero TypeScript errors and clean `dist/` bundle.

- [ ] **Step 4: Commit**

```bash
git add src/context/TransitSimContext.tsx src/components/layout/TopNavShell.tsx src/App.tsx src/main.tsx
git commit -m "feat: add simulation context, top navigation shell, and theme toggle"
```

---

### Task 5: Interactive Multi-Bus SVG Corridor Schematic Map

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\map\MultiBusCorridorMap.tsx`

**Interfaces:**
- Consumes: `CorridorDefinition`, `BusUnit[]`, `StopState[]`, `selectedStopId: string`, `selectedBusId: string`, `onSelectStop: (stopId: string) => void`, `onSelectBus: (busId: string) => void`.
- Produces: `MultiBusCorridorMap: React.FC<MultiBusCorridorMapProps>`.

- [ ] **Step 1: Implement `src/components/map/MultiBusCorridorMap.tsx`**

Upgrade Sreenidhi Express's `MetroSchematicMap` curved cubic-Bézier SVG geometry to render **all active buses simultaneously** along the corridor (with distinct bus colors/pills, pulsing radar rings on the selected bus, status tags `HOLD` / `EXP` / `R1` when active, and occupancy % pill above each bus). Make every stop node clickable (`onSelectStop`) with live waiting-queue badge (`N waiting` colored emerald/amber/rose) and metro interchange badges, and every bus clickable (`onSelectBus`), with responsive horizontal scrolling and dark/light theme compatibility.

- [ ] **Step 2: Verify build**

Run: `npx tsc --noEmit; npm run build`
Expected: PASS with zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/map/MultiBusCorridorMap.tsx
git commit -m "feat: add multi-bus interactive SVG corridor schematic map"
```

---

### Task 6: Tab 1 (`Commuter Radar`) — Decision Hero, 2D Cabin Visualizer, & Interchange Helper

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\commuter\BoardingDecisionHero.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\commuter\BusCabinVisualizer.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\commuter\MetroInterchangeCard.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\portals\CommuterRadarTab.tsx`
- Modify: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\App.tsx` (wire `CommuterRadarTab`)

**Interfaces:**
- Consumes: `useTransitSim()`, `getArrivalsForStop`, `evaluateBoardingDecision`, `predictNextStopsLoad`, `MultiBusCorridorMap`.
- Produces: `CommuterRadarTab: React.FC`.

- [ ] **Step 1: Implement `BoardingDecisionHero.tsx`**

Electric Indigo → Cyan `.electric-hero` card with interactive stop selector dropdown (synced with map clicks), Next 2 Arriving Buses comparison cards (ETA countdown + occupancy badge + seats remaining), and the smart recommendation banner with the interactive `"Choose Bus <id> (+Shift Waiting Cohort)"` button wired to `performCohortShift`.

- [ ] **Step 2: Implement `BusCabinVisualizer.tsx` and `MetroInterchangeCard.tsx`**

In `BusCabinVisualizer.tsx`, render a crisp 2D top-down bus cabin SVG/grid: driver cab, 34 individual seat tiles (2+2 layout across rows) dynamically filled in indigo/emerald/amber/rose based on `Math.min(bus.passengers, 34)`, 16 standing aisle markers (`Math.max(0, Math.min(bus.passengers - 34, 16))`), and a crush-overflow warning zone (`>50` riders), plus the Next-3-Stops projected load bars using `predictNextStopsLoad`. In `MetroInterchangeCard.tsx`, show the metro line badge, walk minutes, and congestion-avoidance time saved when the selected stop has `metroInterchange` (or nearest interchange hint when it does not).

- [ ] **Step 3: Assemble `CommuterRadarTab.tsx`, wire into `src/App.tsx`, and verify build**

Run: `npx tsc --noEmit; npm run build`
Expected: PASS with zero errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/commuter src/components/portals/CommuterRadarTab.tsx src/App.tsx
git commit -m "feat: add Commuter Radar tab with smart decision hero and 2D cabin visualizer"
```

---

### Task 7: Tab 2 (`Ops & What-If Simulator`) — Presets, Interventions, & Live Trend Sparklines

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\ops\CorridorSparklines.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\ops\OpsSimulatorTab.tsx`
- Modify: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\App.tsx` (wire `OpsSimulatorTab`)

**Interfaces:**
- Consumes: `useTransitSim()`, `SCENARIO_PRESETS`, `MultiBusCorridorMap`.
- Produces: `OpsSimulatorTab: React.FC`, `CorridorSparklines: React.FC`.

- [ ] **Step 1: Implement `CorridorSparklines.tsx`**

Render dual-series SVG sparkline charts comparing **Active Fleet** vs. **Shadow Unregulated Baseline** over the rolling `history` window for (a) Average Passenger Wait Time (min) and (b) Peak Corridor Occupancy (%).

- [ ] **Step 2: Implement `OpsSimulatorTab.tsx` and wire into `src/App.tsx`**

Include:
1. **Scenario Preset Selector** (`Balanced Smart Fleet`, `Unregulated Rush Hour`, `Metro Feeder Surge`).
2. **Intervention Control Panel** (interactive switches for `Commuter Occupancy Visibility & Nudges`, `Anti-Bunching Headway Control`, `Express Skip-Stop`, plus action buttons `Trigger Rush-Hour Surge (+60% Demand)` and `Dispatch / Recall Relief Bus`).
3. **Embedded `MultiBusCorridorMap`** + **Live Fleet Telemetry Cards** (headway gap in min, occupancy bar, speed, current stop, hold/express status badge) + `CorridorSparklines`.

- [ ] **Step 3: Verify build and commit**

Run: `npx tsc --noEmit; npm run build`
Expected: PASS with zero errors.
```bash
git add src/components/ops src/App.tsx
git commit -m "feat: add Ops & What-If Simulator tab with live interventions and sparklines"
```

---

### Task 8: Tab 3 (`Decision & SDG 11 Reasoning`) — Shadow Twin Scorecard, Assumptions Inspector, & Decision Matrix

**Files:**
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\data\decisionMatrix.ts`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\reasoning\DecisionMatrixCard.tsx`
- Create: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\components\reasoning\ReasoningStudioTab.tsx`
- Modify: `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit\src\App.tsx` (wire `ReasoningStudioTab`)

**Interfaces:**
- Consumes: `useTransitSim()`, `DEFAULT_MODEL_ASSUMPTIONS`, `ComparisonMetrics`.
- Produces: `ReasoningStudioTab: React.FC`.

- [ ] **Step 1: Create `src/data/decisionMatrix.ts` and `DecisionMatrixCard.tsx`**

Define the 4 structured decision rules (`BUS_BUNCHING`, `CROWD_REDISTRIBUTION`, `RELIEF_DISPATCH`, `EXPRESS_LEAPFROG`), each with `problem`, `signal`, `ifThenRule`, `tradeOff`, and `testConfig` (preset + intervention flags + optional surge/relief trigger). `DecisionMatrixCard` expands/highlights cleanly and triggers `runRuleSimulationTest(rule)` on click.

- [ ] **Step 2: Implement `ReasoningStudioTab.tsx` and wire into `src/App.tsx`**

Render:
1. **Before vs. After Live Shadow Twin Scorecard** (4 KPI comparison cards: Avg Wait Time, Peak Overcrowding Rate, Comfort-Weighted Rides %, Estimated CO₂ Avoided kg/day — showing Active Smart Fleet vs. Shadow Unregulated Twin + % delta).
2. **Expandable "Model Assumptions & Formulas" Drawer** displaying `DEFAULT_MODEL_ASSUMPTIONS` and exact equations used for wait time, overcrowding %, and CO₂ retention.
3. **Interactive 4-Rule Decision-Making Matrix** (`DecisionMatrixCard` grid) + **SDG 11 Target 11.2 Impact Summary** banner.

- [ ] **Step 3: Run full test suite, typecheck, and production build**

Run: `node --test tests/*.test.ts; npx tsc --noEmit; npm run build`
Expected: All tests pass, zero TS errors, clean Vite production build.

- [ ] **Step 4: Commit and run live browser verification**

Start `npm run dev` (or `npm run preview`) and verify in a live browser across all 3 tabs (`Commuter Radar`, `Ops & What-If Simulator`, `Decision & SDG 11 Reasoning`), Light/Dark toggle, corridor switch, cohort shift, and relief bus dispatch—confirming zero console errors and responsive layout.
```bash
git add src/data/decisionMatrix.ts src/components/reasoning src/App.tsx
git commit -m "feat: add Decision & SDG 11 Reasoning Studio tab"
```
