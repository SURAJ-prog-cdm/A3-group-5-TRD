# Tiered Minimalistic Sreenidhi-Express UI Implementation Plan

> **For agentic workers:** Native execution in progress per user approval.

**Goal:** Refactor the UI into Sreenidhi Express's Prismatic Daylight aesthetic with 3 distinct, importance-tiered interfaces (`Commuter`, `Fleet Ops`, `TRD Logic & SDG 11`) launched from a password-free Sreenidhi-style role grid, fix SVG label/pin overlaps, add an interactive MCDA TRD calculator, and push to `SURAJ-prog-cdm/A3-group-5-TRD`.

**Spec:** `docs/superpowers/specs/2026-12-07-sreenidhi-minimal-ui-design.md`

## Tasks
1. **CSS & Interface Launcher + Slim TopNavShell:** Add `.futuristic-tile`, `.bg-futuristic-grid`, `.animate-electric-sheen` to `src/index.css`; add `InterfaceLauncher.tsx`; slim down `TopNavShell.tsx` and wire `'LAUNCHER'` / interface selection in `TransitSimContext.tsx` & `App.tsx`.
2. **SVG Corridor Map Overlap Fixes:** Update `MultiBusCorridorMap.tsx` to horizontally fan out bunched buses at identical coordinates and increase stop-label / floating-pill vertical clearance.
3. **Commuter Radar Tiered Redesign:** Simplify `BoardingDecisionHero.tsx` to match Sreenidhi Express's split-metric hero rhythm; add clean Tier-3 progressive disclosure (`Cabin & Interchange` expandable/sub-tab drawer) in `CommuterRadarTab.tsx`, plus true nearest-by-distance metro hub in `MetroInterchangeCard.tsx`.
4. **Fleet Ops Tiered Redesign:** Streamline `OpsSimulatorTab.tsx` with Tier 1 compact controls, Tier 2 map, and Tier 3 collapsible `Fleet Telemetry & Sparklines` drawer (including headway gap minutes and `maxVal={18}`).
5. **TRD Logic & SDG 11 Redesign (+ MCDA Calculator):** Add interactive **MCDA Decision Calculator** (`src/components/reasoning/McdaCalculatorCard.tsx` + `src/simulation/mcdaCalculator.ts` with unit tests!) alongside Conditional Logic rules and `aria-expanded` on the Assumptions accordion.
6. **Verify & Deploy to GitHub:** Run `npm test`, `npx tsc --noEmit`, `npm run build`, live browser verification in `http://localhost:5176/`, and push `main` to `SURAJ-prog-cdm/A3-group-5-TRD`.
