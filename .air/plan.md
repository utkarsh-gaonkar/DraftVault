# JetBrains Air — task trail (evidence)

Spec source: `docs/PLAN.md`. Air decomposed the build into reviewable tasks; each task diff was
reviewed in-IDE before accept. Status: `[x]` merged.

- [x] T1 Define Postgres schema for teams, players, pools, champions, matches, series, draft events, plans
- [x] T2 Champion taxonomy module + team/roster seed module (`src/data/catalog.ts`)
- [x] T3 Deterministic fixture generator + idempotent `seedDatabase(force)`
- [x] T4 Pure fearless rules engine: turn generator, lock derivation, action validation
- [x] T5 `seriesSnapshot()` aggregation endpoint payload (state + evaluation + reports + score + recs)
- [x] T6 Route handlers: series CRUD, actions, plans, scouting, export, seed, health
- [x] T7 Draft Studio client island (ladder, clock, pool board, filters, role slots)
- [x] T8 Insights engine + call-out rules + counter heuristics
- [x] T9 Dossier pages (index + detail) and overview dashboard
- [x] T10 Plan cards + series ruleset editor + JSON/CSV/print export
- [ ] T11 GRID import adapter (`scripts/grid-import.ts`) — see `docs/GRID_IMPORT.md`
- [ ] T12 Vitest suites for T4 (15+ assertions) and T8 snapshot tests
- [ ] T13 Booth present-mode + a11y pass

## Review notes kept from the Air session
- Rejected an early T4 proposal that stored fearless locks in a `series.lockedJson` column: denormalised,
  drifts from the event log, breaks undo. Locks are computed.
- Rejected a T7 proposal that auto-advanced the opponent's turn client-side: authority moved to the server
  (`type: "them"` / `"autoTurn"`) so the log stays the single source of truth.
- Accepted T3's PRNG fixture generator but overrode its random meta tiers with authored ratings.
