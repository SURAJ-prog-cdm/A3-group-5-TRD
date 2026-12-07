# Short Design: Tiered Minimalistic Sreenidhi-Express UI (`MetroPulse · SDG 11`)

**Approved:** 2026-12-07  
**Target Repo:** `C:\Users\Rajeshwari\.gemini\antigravity\scratch\sdg11-smart-transit` (`SURAJ-prog-cdm/A3-group-5-TRD`)

## Approach
Keep Sreenidhi Express's **Prismatic Daylight** visual identity (`#F7F9FF` / `#141821`, `.electric-hero` Indigo → Cyan gradient, `.prismatic-card` frosted surfaces, `.futuristic-tile` interactive cards, `Archivo` / `Inter` / `JetBrains Mono`) while enforcing **minimalistic progressive disclosure by importance** across separate interfaces.

## Tiered Interfaces
1. **1-Click Interface Launcher (`InterfaceLauncher.tsx`) + Slim Header (`TopNavShell.tsx`):**
   - Landing screen inspired by Sreenidhi Express's `StudentLoginPage` role tiles, with **zero passwords**: 3 crisp `.futuristic-tile` cards (*Commuter*, *Fleet Ops*, *TRD Logic & SDG 11*).
   - Clicking any card enters that interface immediately; a slim top bar offers `Switch Interface`, compact corridor selector, speed pill (`Pause / 1× / 2× / 5×`), `Reset`, and Light/Dark toggle.
2. **Commuter Interface (`CommuterRadarTab.tsx` — Tiered by Importance):**
   - **Tier 1 (Hero):** Clean Sreenidhi-style `.electric-hero` card showing ONLY next bus ETA, occupancy %, boarding stop selector, and *"Board Now vs. Skip & Wait"* action.
   - **Tier 2 (Map):** Clean `MultiBusCorridorMap` with staggered labels and bunched-bus horizontal offset so pins and stop labels never overlap.
   - **Tier 3 (Progressive Disclosure):** Clean `Cabin & Interchange` collapsible/sub-tab drawer (tucked cleanly underneath so the 2D 34-seat visualizer and Metro Interchange card don't clutter the primary view).
3. **Fleet Ops Interface (`OpsSimulatorTab.tsx` — Tiered by Importance):**
   - **Tier 1:** Compact 3-toggle smart control strip + `Rush Surge` / `Relief Bus R1` actions (and 1-click preset pills).
   - **Tier 2:** Live `MultiBusCorridorMap`.
   - **Tier 3:** Collapsible `Fleet Telemetry & Trend Sparklines` drawer (with headway gap badge per bus and `maxVal={18}` wait chart).
4. **TRD Logic & SDG 11 Interface (`ReasoningStudioTab.tsx` — Tiered by Importance):**
   - **Tier 1:** Clean Shadow Twin Scorecard (4 calm KPI cards comparing active smart fleet vs. unregulated baseline).
   - **Tier 2:** Dedicated TRD Showcase highlighting **Topic 6 (Conditional Logic & Edge Cases)** and an interactive **Topic 10 (MCDA Weighted Decision Calculator)** where users adjust weights/see live score comparison, plus expandable **Model Assumptions** (`aria-expanded`).
