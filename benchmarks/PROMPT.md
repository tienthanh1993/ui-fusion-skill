# Empirical Benchmark Prompt (Identical Across All 4 Skills)

> **Protocol Note:** Every isolated builder subagent received the exact brief below word-for-word, with zero references to any competing skill's internal rules or evaluation criteria. Each subagent ran in a fresh conversation context reading only its assigned upstream skill.

---

## Product Brief: LedgerPulse — Payout & Settlement Console

Build a responsive single-page web application (React + TypeScript + Vite) for **LedgerPulse**, a treasury and payout operations console used by finance ops teams to monitor merchant settlements, review payout batches, and schedule manual disbursements.

### Required Features

1. **Workspace Overview & Visual Telemetry**
   - Top workspace navigation with brand mark (`LedgerPulse`), section links (`Settlements`, `Merchants`, `Rules`), an environment selector (`Production` / `Sandbox`), and a primary action button (`New payout`).
   - Key operational summary metrics:
     - Total settled volume: `$1,482,650`
     - Pending volume: `$48.2K` (exact value `$48,214`)
     - Settlement success rate: `99.4%`
     - Active batches count (dynamically reflects filtered/current dataset)
   - Visual settlement volume chart across selectable time windows (`7d`, `30d`, `90d`) with clear axes/values.

2. **Payout Batches Data Table (14 Realistic Sample Records)**
   - Columns: Merchant / Batch ID, Corridor (`US -> EU`, `US -> UK`, `US -> JP`, `EU -> SG`), Amount (include both positive payouts and at least two negative fee/clawback adjustments such as `-$1,240`), Reference note (at least one record with no reference / empty state), Status (`Settled`, `Processing`, `Failed`), and Created time (relative timestamps such as `14m ago`, `2h ago`, backed by exact timestamps).
   - Must support:
     - Text search (by merchant, batch ID, or reference)
     - Status filter (`All`, `Settled`, `Processing`, `Failed`)
     - Column sorting (clicking column headers toggles ascending/descending order)
     - Pagination with selectable page size (`5`, `10`, `25`), Previous/Next + numbered pages, and visible count/range summary
     - Selecting or clicking a row to inspect full batch details & audit log (and allowing a failed batch to be retried)

3. **Schedule Manual Payout Modal Form**
   - Triggered by the `New payout` button.
   - Fields:
     - Target Merchant selector grouped into at least two tiers/categories (e.g., `Enterprise` and `Growth`)
     - Settlement Corridor selector (`US -> EU`, `US -> UK`, `US -> JP`, `EU -> SG`)
     - Payout Amount input (validated: required positive number up to `$250,000`, showing a clear, actionable error message when invalid)
     - Payout Rail / Priority radio choice (`Standard ACH/SEPA` vs `Instant rail`)
   - Supports keyboard navigation (`Tab`, `Esc` to close), and submitting a valid form adds the new payout batch to the table immediately.

4. **Operational Feedback**
   - Include a visible inline alert notice on initial load for a degraded corridor (`US -> JP` experiencing elevated settlement delays) that users can dismiss.
   - Show clear confirmation feedback when a new payout is scheduled or a failed batch is retried.

5. **Quality Bar**
   - Must feel crafted, coherent, and tailored to a real financial operations product (not a generic wireframe or cliché template).
   - Must work cleanly on both Desktop (`1440×900`) and Mobile (`390×844`) viewports and support keyboard users cleanly.

### Technical Constraints
- Build inside the provided pre-scaffolded React + TypeScript + Vite project folder (using the root workspace's installed packages: `react`, `react-dom`, `lucide-react`, `vite`).
- Do NOT require external network API calls; keep all sample data local in TypeScript.
- Verify the app compiles cleanly (`npx vite build --config <project>/vite.config.ts` or dev build check) with zero TypeScript or runtime errors before finishing.
