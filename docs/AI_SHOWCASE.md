# AI-Powered Workflow Story (bonus prize submission)

> Public URL for the Devpost bonus field: `<repo>/blob/main/docs/AI_SHOWCASE.md` (or the deployed `/docs` route).

## Toolchain

| Tool | Where it pulled weight |
| --- | --- |
| **WebStorm** | Primary IDE. Strict TypeScript across the schema → engine → API → UI chain, so a change to `DraftEventRow` surfaced in nine call sites instantly. Local history + structured edits for the Tailwind v4 theme migration. |
| **JetBrains Air** | Spec-first loop: the fearless rules were written as an executable brief (turn order, lock semantics, validation contract) before code, then Air drove implementation tasks and I reviewed the diff set per task instead of per file. |
| **AI Coding Agent Junie** | Boilerplate with a high token cost and low design risk: Drizzle schema, route handlers, the deterministic fixture generator, and the CSV/print export. Also used to draft test cases for `validateAction()`. |
| **DataGrip** | Verifying that derived state matched the raw log: `draft_events` per game vs `buildSeriesState()` output, plus aggregate sanity checks (ban rate denominators, per-role distinct pick counts). |

## Three concrete saves

**1. Event-sourcing refactor in one afternoon.** The first version stored a `games` row with mutable arrays. Junie
converted it to the append-only `draft_events` model and rewrote the snapshot builder; DataGrip was used to diff old vs
new state for the seeded series. The risky part — fearless semantics — stayed hand-written.

**2. Rules correctness by adversarial prompting.** I asked the agent to produce *illegal* actions against the spec
(out-of-turn bans, double-fearless picks, pick after quota, swap-order mistakes) rather than happy paths. Two of them
actually broke the first engine, which is exactly what a pre-game bug should cost: a minute, not a series.

**3. UI density.** The pool board, ladder and dossier were generated as a component skeleton with real props and types,
then I cut what a coach would not look at first. Roughly a day of styling moved into rules-engine test coverage.

## Human-only decisions (what AI was not allowed to do)

- The tactical taxonomy and grading vocabulary: domain judgement from watching draft, not from a model.
- Refusing an LLM in the request path: every call-out must be traceable to a stored aggregate.
- Exposing model drivers instead of a single score: a coaching product lives or dies on trust.
- IP posture: original ratings and synthetic orgs only; no Riot assets bundled.

## Reproducible workflow

1. Write the rules brief in `docs/PLAN.md` (fearless semantics, turn sequences, validation contract).
2. Air: decompose into tasks; accept/reject per task diff.
3. Junie: scaffold schema, routes, fixtures, export; review every generated branch for rule compliance.
4. WebStorm: hand-write `draftEngine.ts` + tests, use rename/type-safety for the refactor sweep.
5. DataGrip: reconcile the event log against derived state.
6. Gate: `next typegen` → `tsc --noEmit` → `next build` → `/api/health`.

Net effect for a solo entrant on a 14-day clock: the scouting, planning and export surfaces exist alongside a correct
rules engine instead of *instead of* it — and the write-ups in this repo were produced from the same task trail.
