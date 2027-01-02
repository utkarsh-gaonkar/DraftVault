# DraftVault — Master Handoff Brief

**Single source of truth for this repository.** Written for two readers at once: a human joining the project, and an AI
coding agent (GitHub Copilot, JetBrains Junie, Claude Code, Codex) that needs to understand the hackathon context, the
architecture, what already works, and exactly what to do next — without asking questions.

> **Agent, start here.** Read §1 (context), §3 (invariants), §5 (status), §6 (backlog). Then pick the highest-priority
> unfinished task in §6 and follow its steps + acceptance criteria. Never violate §7.

---

## 0. How to use this document

| You are… | Read this |
| --- | --- |
| A coding agent starting a task | §1 → §3 → §7 → §6 (pick a task) → §8 (verify) |
| A human reviewer / judge | §2 (what it is), §5 (what works), §9 (submission pack) |
| A teammate picking up work | §4 (file map) → §6 (backlog) |
| About to change the draft rules | §3.3 (invariants) → §3.4 (engine reference) → `src/lib/draftEngine.test.ts` |

Everything below reflects the code as of the current commit. If this file and the code disagree, **the code wins** — and
you should fix this file in the same pull request.

---

## 1. Hackathon context (get these facts right)

**Event:** Cloud9 × JetBrains: Sky's The Limit Hackathon 2026, hosted on Devpost (`cloud9.devpost.com`).
Sponsor Cloud9 Esports; administrator Devpost; data partner GRID; tooling partner JetBrains.

### 1.1 Dates

| Milestone | When (Pacific) |
| --- | --- |
| Registration & submission window opens | 17 Nov 2026, 11:00 |
| **Submission deadline** | **12 Jan 2027, 11:00** ← the only date that constrains our plan |
| Judging period | 27 Jan 2027, 15:00 – 3 Feb 2027, 15:00 |
| Winners announced | ~8 Feb 2027, 12:00 |

### 1.2 Categories (one category per submission; a project may win one category prize + up to one bonus prize)

1. **VAL/GC** — VALORANT tactical scouting, utility placement & operator profiler.
2. **LoL** — Macro scouting & draft management system. ← **OUR ENTRY**
3. **Event mini game** — booth-playable game (Rider recommended, original assets required).

**Bonus prize (optional, +$1,000):** best AI-powered workflow story — a URL to a write-up or video explaining how a
JetBrains tool actually accelerated the build. Personalize `docs/AI_SHOWCASE.md`; access codes and configuration files
alone do not establish tool usage.

Prize pool $25,000: $6,000 + $2,000 runner-up per category, plus $1,000 for the bonus prize. Category winners also get a
GDC Festival Pass, flights + hotel, a JetBrains All Products Pack, a GRID Premium Media Package and Cloud9 store credit.

### 1.3 Hard submission requirements (all are pass/fail)

- Working application, newly created or significantly updated during the window.
- Built using **at least one JetBrains tool** (IDE, Air, or Junie) — described in the text description.
- **Public** repo on GitHub/GitLab/Bitbucket with an **open-source license file at the root** (we ship `LICENSE.md`, MIT).
- Link to a working demo (we deploy this app).
- Text description of features + which JetBrains tool did what.
- **Methodology write-up** (→ `docs/METHODOLOGY.md`).
- **Demo video ≤ 3:00**, public on YouTube, showing the project actually running (→ shot list in §9.2).
- English, or English translations of all materials.

### 1.4 Judging criteria (five, **equally weighted**)

| Criterion | What judges ask | Our answer |
| --- | --- | --- |
| Technological Implementation | Skilled, non-trivial use of JetBrains tools; genuine effort | Pure rules engine + Postgres event sourcing + server-side enforcement (409 on illegal draft actions); 39-test Vitest suite; strict TypeScript. Name only JetBrains tools personally used. |
| Design | Complete, coherent product — not a proof of concept | Four-surface product: overview → dossier → live board → export; print stylesheet; no placeholder content |
| Potential Impact | Credible, specific problem for a real audience | LoL coaching staff; fearless series state + prep time; measurable: illegal states impossible, prep in minutes |
| Quality of the Idea | Novel vs existing concepts | Fearless-specific pool-collapse prediction, branch risk, and driver-explained recommendations; avoid claiming market-wide novelty without research. |
| Presentation | Video shows it working end-to-end | Scripted 3-minute walkthrough with a live rules-violation demo (§9.2) |

### 1.5 IP / data rules we must respect

- Projects using Riot-derived content must comply with Riot's developer policies; games must use original assets.
- **Our posture:** champion *names* come from public reference data (Riot Data Dragon naming). Tile art is fetched at
  runtime from the public Data Dragon CDN with an initials fallback — **no Riot artwork is bundled or committed**.
- Team names, rosters, player grades, tactical ratings and all match records are **original synthetic data** from a
  deterministic seeded PRNG, and are labelled as synthetic wherever shown.
- GRID is optional. `docs/GRID_IMPORT.md` specifies the mapping; nothing in the engine depends on it.

### 1.6 Decision record — why Category 2

- Fearless draft makes series state **cumulative on picks and non-cumulative on bans**: a concrete, checkable failure
  mode that spreadsheets demonstrably get wrong. Best possible 20-second demo.
- The category offers two blueprints (macro scouting tool **or** modular draft organizer with fearless rules). We
  implement **both**, joined by one data model, which reads as a platform rather than a form.
- The judging panel includes Cloud9's LoL Head Coach and Assistant GM — the exact audience.
- No game engine, no asset pipeline, no Riot-asset policy review, no API keys required for the demo.

---

## 2. Product definition

**Name:** DraftVault — Fearless Series Intelligence for League of Legends.

**One-liner:** a series board that tracks every champion consumed across a BO3/BO5, warns staff *before* a player runs
out of pool, scores the live board with explainable drivers, and exports the scouting sheet the booth prints.

**Users:** LoL head coach, assistant coach, analyst — preparing for and playing a best-of series under fearless rules.

**Problem (two failures, both real):**
1. Fearless state lives in spreadsheets/chat/memory. Bans reset each game; picks do not. The error is silent until a
   starter is asked to reply on a champion they have not practised in months.
2. Opponent prep (ban priority, comfort picks, per-role pool depth, game-length identity) lives in notebooks that expire
   every patch and is re-typed by hand.

**Solution surfaces**

| Route | Surface | Status |
| --- | --- | --- |
| `/` | Overview: series boards, data status, API surface, new-board form | ✅ working |
| `/draft/[id]` | **Live Draft Studio**: ladder, clock, pool board, role slots, assistants, model, dossier rail, plan cards, export | ✅ working |
| `/scouting` | Opponent index with playstyle axes and ban priority | ✅ working |
| `/scouting/[teamId]` | Full dossier: call-outs, counters, pool depth by role, sampled games, roster pools | ✅ working |
| `/docs` | Strategy, rubric mapping, 14-day plan, pros/cons, verdict | ✅ working |

**Non-goals (do not build these):** live in-client integration, per-player telemetry, VALORANT support, multi-tenant
auth, mobile app. A read-only booth mode is in scope (§6 P2); an account system is not.

---

## 3. Architecture

### 3.1 Request lifecycle

```
DraftStudio (client island)
   │  POST /api/series/:id/actions  { type: "ban"|"pick"|…, championId, role }
   ▼
Route handler  ──►  validateAction(cfg, events, …)  ──►  not ok ⇒ 409 + human reason (nothing written)
                        │ ok
                        ▼
              INSERT INTO draft_events          ← append-only log; the only write path
                        ▼
              seriesSnapshot(seriesId)          ← re-derives the entire board
                        ▼
              JSON snapshot ⇒ React re-render
```

`seriesSnapshot()` is the single payload that drives the whole Draft Studio. After **any** mutation the API returns a
fresh snapshot rather than a delta, so client state can never drift from the database.

### 3.2 Data model (Postgres via Drizzle — `src/db/schema.ts`)

| Table | Purpose | Notes |
| --- | --- | --- |
| `champions` | Reference catalogue, 100+ entries | Original tactical vector: `scale, engage, poke, teamfight, tempo, escape, utility, mechanicLoad` + `metaTier`, `winCon`, `roles[]`, `flex[]`, `damageType` |
| `teams` | Orgs, incl. our own (`isUs: true`) | `style`, `notes`, `color` |
| `players` | Roster, one row per role | `formIndex` (0–100) |
| `player_pools` | Per-player champion pool | Coach grade `S\|A\|B\|C`, `games`, `wins`, `lastPlayedDays`, `flex[]` |
| `matches` | One completed game from a team's perspective | Objective flags, `goldDiff15`, `minutes`, picks/bans JSON — the scouting corpus |
| `series` | A best-of being prepared/played | Config: `format`, `fearless`, `bansGame1`, `bansFearless`, `g1OurSide`, `swapJson` |
| `draft_events` | **Append-only log**: every ban, pick, result | `slot = -1` marks a series-result row (`WIN`/`LOSS`), never a draft action |
| `draft_plans` | Modular per-game plan card | Win condition, priority bans, protected picks, flex, branch, risk, confidence |

### 3.3 The six invariants (an agent must never break these)

1. **`draft_events` is append-only.** Insert, or `DELETE` for undo/reset. Never `UPDATE` a logged event.
2. **Every write goes through `validateAction()`** before insert. No exceptions, including "internal" helpers.
3. **Fearless semantics:** bans do **not** carry across games; **picks do** (per team, for the whole series).
4. **`slot = -1` rows are result markers**, not draft actions. They must be excluded from every pick/ban tally.
5. **`fearless_us` ≠ `fearless_them`.** `fearless_us` = we played it → unusable by us. `fearless_them` = they played it →
   **still available to us**. Confusing these two is the most likely way to break the product.
6. **No LLM in the request path.** All call-outs are deterministic rules over stored aggregates, so they are auditable.

### 3.4 Engine reference (`src/lib/draftEngine.ts` — pure, no DB, fully tested)

| Export | Job |
| --- | --- |
| `buildTurns(cfg, gameNumber)` | Expands config → ordered turns. Snake bans, 1-2-2 pick ladder, side rotation, per-game swap of the 4th/5th block |
| `banCountFor(cfg, gameNumber)` | `bansGame1` in game 1, `bansFearless` afterwards (only when fearless is on) |
| `firstPickSideFor(cfg, n)` | Alternates every game from `cfg.firstGamePickSide` |
| `fearlessLocksFor(cfg, events, side, game)` | Champions that side played in **earlier** games |
| `buildSeriesState(cfg, events)` | Derives all games, locks, scores, `activeGame`, `nextTurn`, `complete` |
| `evaluateGame(cfg, events, game, side)` | Per-champion status: `eligible \| banned \| taken_us \| taken_them \| fearless_us \| fearless_them` + reason |
| `validateAction(cfg, events, args)` | The gate. Returns `{ ok, error?, slot? }` — phase, side, duplicates, ban quota, role collision, fearless |
| `poolReports(rows, evaluation)` | Per player/role: S/A count, depth `strong\|thin\|critical`, warning text |
| `profileOf(ids, comfort)` | Team vector; **neutral-fills undrafted slots with 50** so partial boards compare fairly |
| `scoreDraft({...})` | Win probability + signed **driver** list + verdict |
| `recommendations({...})` | Ranked best-available for the team on the clock, Δ win-prob vs base, comfort + meta tier weighted |

Analytics live in `src/lib/insights.ts`: `buildDossier(matches, meta)` → macro rates, comfort picks, ban priority,
per-role pool depth, flex threats, playstyle indices and generated `callouts[]` (`severity/title/detail/action`);
`countersOf(championId)` → counter suggestions from the tactical vector.

### 3.5 API surface

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | DB liveness, `{ ok: true }` |
| GET / POST | `/api/series` | list boards (derived state included) / create board |
| GET / POST / PATCH / DELETE | `/api/series/:id` | snapshot / update ruleset / update ruleset / delete |
| POST | `/api/series/:id/actions` | `ban`, `pick`, `them`, `undo`, `resetGame`, `result`, `clearResult`, `autoTurn` → 409 + reason if illegal |
| POST | `/api/series/:id/plans` | upsert a per-game plan card |
| POST | `/api/series/:id/simulate` | fill all remaining turns with legal, meta-weighted actions for both sides |
| GET | `/api/scouting/:teamId` | dossier JSON |
| GET | `/api/teams` | team list |
| GET | `/api/export/:seriesId?format=json\|csv` | audit log / draft log + plans |
| POST | `/api/system/seed` | rebuilds reference data; production requires the server-side `SEED_ADMIN_TOKEN` |

### 3.6 Stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Drizzle ORM + PostgreSQL · Tailwind CSS v4 (`@theme` tokens)
· Vitest. No user login or third-party API key is required; PostgreSQL needs `DATABASE_URL`, and production seed
operations require the server-side `SEED_ADMIN_TOKEN`.

---

## 4. File map (what to touch for what)

```
src/
  app/
    page.tsx                     overview dashboard
    draft/[id]/page.tsx          server shell → DraftStudio
    scouting/page.tsx            opponent index
    scouting/[teamId]/page.tsx   full dossier
    docs/page.tsx                in-app strategy/rubric page   ← keep in sync with docs/*.md
    api/…                        route handlers (see §3.5)
  components/
    DraftStudio.tsx              the live board (largest file) ← UI for drafting
    PlanBoard.tsx                plan cards + series sheet/export
    NewSeries.tsx                create-board form + quick-prep button
    ui.tsx                       primitives: Panel, Chip, ChampTile, Meter, RoleBadge, GradeBadge, KV, Tab
  db/
    schema.ts                    Drizzle tables + Role/Grade types
    seed.ts                      deterministic seed; force reseed resets sequences
    index.ts                     pg Pool + drizzle client (reads DATABASE_URL)
  lib/
    draftEngine.ts               PURE rules + model            ← change rules here only
    draftEngine.test.ts          26 Vitest tests for the engine
    insights.ts                  dossier + call-outs + counters
    repo.ts                      DB queries; seriesSnapshot()/dossierFor() aggregators
    util.ts                      seeded PRNG, champion-name resolution, math helpers
  data/
    catalog.ts                   100+ champion rows (original ratings) + 5 team seeds
docs/    PLAN.md  CHECKLIST.md  METHODOLOGY.md  AI_SHOWCASE.md  GRID_IMPORT.md  SUBMISSION_COPY.md
.junie/AGENTS.md  .air/plan.md  .idea/runConfigurations/      ← JetBrains evidence, committed deliberately
```

**Rule of thumb:** rules → `draftEngine.ts` (+ tests). Text/statistics → `insights.ts`. Queries/aggregation → `repo.ts`.
Screen layout → `components/*`. Nothing else should contain draft logic.

---

## 5. Current status

### 5.1 Verified working (evidence from a live run)

- `npx next typegen`, `npx tsc --noEmit`, `npm run build` — all clean.
- `npx vitest run` — **39 tests passing** across the engine and mocked route handlers (2 Jan 2027).
- Illegal actions rejected with `409` and a human reason:
  - fearless-locked pick → `FEARLESS VIOLATION: <champion> was already played this series.`
  - wrong phase → `It is pick time, not ban time.`
- Full BO5 simulation (`POST /api/series/2/simulate`): 74 actions written, **0 fearless violations**, **0 same-game
  duplicates**, correct `1-2-2` ladder (`t u u t t u u t t u`), 4 bans/team in game 1 and 2/team in fearless games,
  final score 4–1, 25 distinct champions locked per side.
- `undo` correctly rewinds a draft action and skips result markers; `activeGame` advances only when a draft completes.
- CSV and JSON export download correctly; all pages return 200 with data.
- The overview now prioritizes the live board and prep flow, groups identical seeded board copies without deleting
  records, and deduplicates opponent choices and scouting profiles by team tag. Seed initialization is single-flight
  within a server process.
- The shared champion tile renders as a button only when interactive, avoiding invalid nested buttons in recommendation
  rows and preventing a draft-screen hydration error.

### 5.2 Known issues / tech debt (safe to fix, low risk)

1. The seed endpoint now requires `SEED_ADMIN_TOKEN` in production and fails closed if it is missing; the fix still
   needs to be pushed and deployed before the public instance is protected.
2. No live GRID API integration; the JSON adapter imports match aggregates only, does not verify provenance, and does
   not import draft events. The `--series` option is rejected.
3. Route tests are mocked; a production-like disposable-database smoke test is still needed.
4. The full accessibility, contrast, keyboard-only, and responsive audits are still manual work.
5. Champion art needs network access; the initials fallback works but is visually plain.

---

## 6. Remaining work — prioritised backlog

Implementation status update (2 Jan 2027): P1-2, P1-3, P1-4, P2-1 and P2-6 are implemented in this working copy;
Vitest reports 39 passing tests. P2-2/P2-3/P2-5 have code in place but still need manual accessibility/responsive/empty
state verification; P2-4 needs a verified patch data source. The seed-route protection is implemented locally but must
be deployed. The public demo responds, but full flows, repository publication, video, and submission require
verification. A live GRID endpoint remains optional and requires authorized access.

Each task lists goal, files, steps and acceptance criteria. Work top-down; P0 blocks submission.

### P0 — required to submit (do these first)

#### P0-1 · Deploy a public demo
- **Goal:** a URL judges can open, with a seeded database.
- **Status:** `https://draftvault-two.vercel.app/` home, scouting, and `/api/health` responded on 2 Jan 2027.
- **Steps remaining:** configure server-side `SEED_ADMIN_TOKEN`, push/redeploy the protected handler, then verify the
  actual seeded board ID and smoke-test `/`, the draft, scouting/dossier, illegal action rejection, and CSV export in a
  private browser.
- **Accept:** those flows work on the deployed version; verify the active series ID rather than assuming it is `1`.

#### P0-2 · Publish the repository
- **Goal:** public repo, license detectable in the GitHub About panel.
- **Steps:** commit everything **except** `.env` (already ignored), push to GitHub, set visibility public, add a
  description/topics, confirm `LICENSE.md` shows under About → License.
- **Accept:** fresh `git clone` + `npm install` + `npx drizzle-kit push` + `npm run dev` runs the app.

#### P0-3 · Record the demo video (≤ 3:00)
- **Goal:** Presentation is 20% of the score and the easiest criterion to lose.
- **Steps:** follow the shot list in §9.2; screen-record at 1080p; upload to YouTube; paste the URL into Devpost.
- **Accept:** video shows the project running (not slides), is under 3:00, plays in an incognito window.

#### P0-4 · Submit with buffer
- **Goal:** every Devpost field complete ≥ 48 h before 12 Jan 2027, 11:00 PT.
- **Steps:** use `docs/SUBMISSION_COPY.md` for the description; link `docs/METHODOLOGY.md` as methodology and
  `docs/AI_SHOWCASE.md` as the bonus entry; select **Category 2**.
- **Accept:** all links resolve incognito; submission shows "Submitted".

### P1 — high value, clearly differentiated

#### P1-1 · GRID import (official data; ticks the "official esports data" box)
- **Goal:** replace synthetic fixtures with official LoL esports data without touching the engine.
- **Files:** new `scripts/grid-import.ts`, `src/db/schema.ts` (add `source`/`payloadHash` to `matches`), `.env.example`.
- **Steps:** read `GRID_API_KEY` **server-side only**; normalise games into the `matches` row shape; emit `draft_events`
  preserving turn order; upsert idempotently on `(teamId, event, gameUid)`; record the payload hash.
- **Accept:** importing twice changes no row counts; `/scouting/:id` shows the imported game count; synthetic data stays
  the default when no key is present.

#### P1-2 · Route-handler integration tests
- **Goal:** cover the HTTP layer the way the engine is covered.
- **Files:** new test beside `src/app/api/series/[id]/actions/route.ts`, `vitest.config.ts`.
- **Steps:** use a test DB (or mock `repo.ts`); assert 409 for the four rejection classes, 200 + snapshot shape for a
  legal pick, and that `result` is rejected before the draft is complete.
- **Status:** implemented with mocked action and seed route tests; 39 total tests passed on 2 Jan 2027. A real
  disposable-database integration run remains desirable.

#### P1-3 · Calibration honesty
- **Goal:** make the model defensible in front of a coach.
- **Files:** `src/lib/draftEngine.ts`, `src/components/DraftStudio.tsx`.
- **Steps:** fit coefficients against the stored game log; compute a Brier score; render it under the win-probability
  number, labelled "heuristic model, uncalibrated on <n> games" until it is fit.
- **Accept:** the UI states the model's provenance; no accuracy claims beyond what is measured.

#### P1-4 · Post-series review — "what the lock cost us"
- **Goal:** close the loop and prove the tool's core thesis.
- **Files:** `src/lib/repo.ts`, new `src/app/draft/[id]/review/page.tsx`.
- **Steps:** for each completed game, list champions that became unavailable, which starter lost their last S/A option,
  and which pick the engine would have recommended instead.
- **Accept:** the review page renders from existing events with no new writes.

### P2 — polish if time remains

- **P2-1 Booth/present mode:** `?mode=present` → larger tiles, editing disabled, no keyboard shortcuts.
- **P2-2 Accessibility:** visible focus ring on `.tile`, `aria-label` on icon-only buttons, keyboard-only drafting path,
  verify 4.5:1 text contrast for `--color-mute` text.
- **P2-3 Responsive coach view:** single column under 1024px; ladder and pool board both stay usable.
- **P2-4 Patch refresh script:** update `champions.metaTier` and pool grades for the current patch.
- **P2-5 Empty/loading states:** skeleton for the snapshot fetch; friendly message when a series has no plans.
- **P2-6 Cleanup:** delete `catalogStats()`, sweep unused imports.

---

## 7. Agent guardrails

**Do**
- Keep domain logic pure and in `src/lib/draftEngine.ts`; add tests for any behaviour change there.
- Return a fresh `seriesSnapshot()` after every mutation; never return deltas.
- Preserve the `slot = -1` result-marker convention and exclude it from tallies.
- Keep champion art remote (Data Dragon CDN) with the initials fallback — never commit art files.
- Keep synthetic data labelled as synthetic in the UI.
- Update `HACKATHON_BRIEF.md` and `docs/CHECKLIST.md` in the same PR when scope changes or a task finishes.

**Don't**
- Don't `UPDATE` a `draft_events` row.
- Don't add an LLM/API call to the request path, or a client-side GRID key.
- Don't add Riot artwork, audio or client assets to the repo.
- Don't hardcode ban counts or turn order in components — read them from the series config.
- Don't introduce a new state store for series state; it is derived, by design.
- Don't add user login, payments, analytics or a design system; this is a scoped hackathon prototype. The seed endpoint's
  server-side admin token is an operational safeguard, not user authentication.

---

## 8. Verification — definition of done

Run all four from the project root; every one must exit 0.

```bash
npx vitest run                    # engine and mocked route suite (39 tests at last verification)
npx next typegen
npx tsc --noEmit --pretty false
npm run build
```

Then start the app and confirm:

```bash
npm run start                     # or the platform preview
curl -s localhost:3000/api/health # {"ok":true}
```

Manual smoke list: `/`, the current draft series, `/scouting`, a dossier, and `/docs` load · an illegal pick shows the
rejection banner · `undo` rewinds one action · CSV export opens in a spreadsheet. The local development seed reset
works without a token; production seed requests require a configured token. Verify actual series IDs rather than
assuming they remain stable on the shared deployment.

---

## 9. Submission packaging

### 9.1 Devpost fields → where the content lives

| Field | Source |
| --- | --- |
| Category | **Category 2 (LoL): Macro Scouting & Draft Management System** |
| Code repository URL | public GitHub repo (P0-2) |
| Working demo URL | deployed app (P0-1) |
| Text description | `docs/SUBMISSION_COPY.md` (~280 words, personalise before pasting) |
| Methodology write-up | `docs/METHODOLOGY.md` |
| Demo video | YouTube ≤ 3:00 (P0-3) |
| Bonus: AI workflow story | `docs/AI_SHOWCASE.md` (or the deployed `/docs` section) |
| JetBrains tools used | Complete from personally verified tool use; configuration files are not proof of usage. |
| Testing instructions | README §Getting started + `docs/SUBMISSION_COPY.md` |

### 9.2 Video shot list (3:00 max)

| Time | Shot |
| --- | --- |
| 0:00–0:20 | Problem: "fearless means Game 3 is a different game" + a spreadsheet screenshot |
| 0:20–0:55 | Create a BO3 vs an opponent; open the live board already in Game 3 |
| 0:55–1:35 | Try a locked champion → engine rejects with the reason; then draft legal picks; show the pool-collapse flag |
| 1:35–2:10 | Draft-strength drivers, ban/pick assistant, auto-turn, simulate series |
| 2:10–2:40 | Dossier: ban priority, shallow pool, generated call-outs, counter suggestions |
| 2:40–3:00 | Export CSV/print sheet, one line on JetBrains tooling, repo URL on screen |

### 9.3 Final pre-submit gate

- [ ] All four verification commands exit 0
- [ ] Demo deployed and reachable incognito
- [ ] Repo public with license detected
- [ ] Video ≤ 3:00, public, shows the app working
- [ ] Methodology + bonus story URLs live
- [ ] Submitted ≥ 48 h before the deadline

---

## 10. Glossary (for agents that don't know LoL)

- **BO3 / BO5** — best of 3 / best of 5; first to 2 or 3 game wins takes the series.
- **Ban / pick** — champions removed from the pool before the game; champions chosen for the game.
- **Fearless draft** — a champion a team **picked** in an earlier game of the series cannot be picked by that team again.
  Bans do not carry over. This is the entire reason the product exists.
- **Side / first pick** — teams alternate who picks first each game; first pick is an advantage.
- **Pick-block swap** — the 4th/5th pick pair can change hands between teams by rule.
- **Role** — TOP, JGL (jungle), MID, BOT (bot lane carry), SUP (support); exactly one player per role.
- **Pool** — the champions a given player can actually play well; graded S/A/B/C by the coach.
- **Pool collapse** — when locks and bans leave a starter with no S/A champion at their role. Our flagship alert.
- **Win condition** — how a composition is meant to win (early tempo, scaling, teamfight, pick, split push).
- **GRID** — official esports data provider; optional here, mapping documented in `docs/GRID_IMPORT.md`.
