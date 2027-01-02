# DraftVault — Fearless Series Intelligence

**Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — Category 2 (League of Legends): Macro Scouting & Draft Management System.**

> **AI coding agents / new contributors:** read [`HACKATHON_BRIEF.md`](./HACKATHON_BRIEF.md) first — hackathon rules,
> architecture, the six invariants, current status, and the prioritised backlog with acceptance criteria. Agent-specific
> instructions live in [`AGENTS.md`](./AGENTS.md) and [`.github/copilot-instructions.md`](./.github/copilot-instructions.md).
> New to deployment or hackathon submissions? Follow the [beginner completion guide](./docs/BEGINNER_COMPLETION_GUIDE.md)
> for step-by-step Windows, database, GitHub, deployment, video, and Devpost instructions.

> Blueprints covered: **Modular Draft Organizer supporting Fearless Draft rules** *and* **Automated Macro Scouting Tool**,
> joined by a single Postgres data model.

## The problem

Fearless draft changed what a series *is*. In a BO3, every champion played in Game 1 is permanently removed from that
team's options in Games 2 and 3 — while bans reset, picks do not. Coaching staff currently track this in
spreadsheets, chat messages and memory, and the failure is silent: the mistake is discovered when a player is asked to
reply on a champion they have not practised since scrims in November.

The second failure is prep time. Opponent tendencies (ban priority, comfort picks, pool depth per role, game-length
identity) live in analyst notebooks that expire every patch.

## The product

DraftVault is one system with three surfaces:

1. **Live Draft Studio** (`/draft/:id`) — the fearless-aware ladder. Turn order, ban counts, pick-block swap and
   side rotation are derived from a configurable ruleset. Illegal actions are impossible: the same pure engine that
   drives the UI validates every write server-side and returns `409` with a human reason.
2. **Scouting dossiers** (`/scouting/:teamId`) — aggregate tendencies, priority bans, per-role pool depth (the
   fearless attack surface), playstyle axes, generated coaching call-outs and counter suggestions.
3. **Series plan + export** (`/draft/:id` → Series Plan / Export) — one modular plan card per game, plus JSON, CSV and
   a print-ready series sheet.

### Fearless-specific differentiators

- **Pool-collapse prediction.** Every candidate action is evaluated against coach-graded player pools. When a fearless
  lock would leave a starter with zero S/A champions at their role, the board flags it *on that turn*.
- **Fearless branch risk.** Projects how the open board shrinks game by game so staff decide in the meeting — not in
  Game 3 — which comfort champions get spent in Game 1.
- **Transparent draft model.** Win probability is a linear model over engage-vs-escape, scaling-vs-observed-opponent
  game length, damage balance, utility, comfort and draft sequence. Each term is rendered as a signed driver so a coach
  can disagree with the model instead of guessing what it thinks.
- **Append-only draft log.** Bans/picks/results are events; all series state is derived. Undo, reset and post-series
  review come free, and a mis-click cannot corrupt a series.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript strict |
| Data | PostgreSQL + Drizzle ORM (8 tables) |
| Domain logic | `src/lib/draftEngine.ts`, `src/lib/insights.ts` — pure, framework-free, unit-testable |
| Styling | Tailwind CSS v4 (`@theme` tokens), print stylesheet for the series sheet |
| Tooling | Document only JetBrains products personally used; see the submission template in `docs/AI_SHOWCASE.md` |

No third-party API keys are required to run the demo. Champion tile art is fetched client-side from Riot's public Data
Dragon CDN with a graceful initials fallback, so the UI degrades cleanly offline.

## Getting started

```bash
npm install
cp .env.example .env            # DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
npx drizzle-kit push            # create tables
npm run dev                     # http://localhost:3000
```

The database self-seeds on first request (champion catalogue, rosters, graded pools, synthetic scouted games and a
BO3 series already in Game 3). Rebuild the reference dataset at any time:

```bash
curl -X POST localhost:3000/api/system/seed -H 'content-type: application/json' -d '{"force":true}'
```

The unauthenticated reset is available only in local development. In production, configure `SEED_ADMIN_TOKEN` as a
server-side environment variable and send it as `Authorization: Bearer <token>` for seed requests; production requests
are disabled if the token is not configured. Never expose the token through a `NEXT_PUBLIC_` variable.

## Repository layout

```
src/
  app/
    page.tsx                    overview: series boards, data status, API surface
    draft/[id]/page.tsx         Draft Studio (client, server-hydrated snapshot)
    scouting/page.tsx           opponent index
    scouting/[teamId]/page.tsx  full dossier
    docs/page.tsx               strategy, rubric map, checklist, pros/cons, verdict
    api/                        series, actions, plans, scouting, export, seed, health
  components/                   DraftStudio, PlanBoard, NewSeries, ui primitives
  db/                           schema.ts, seed.ts (deterministic fixtures)
  lib/                          draftEngine (rules), insights (analytics), repo (queries), util
  data/                         catalog.ts (champion taxonomy + team/roster seeds)
docs/                           PLAN.md, CHECKLIST.md, METHODOLOGY.md, AI_SHOWCASE.md, GRID_IMPORT.md
.junie/ .air/                   project workflow/configuration files; not proof of product usage by themselves
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | DB liveness |
| GET/POST | `/api/series` | list boards (with derived state) / create board |
| GET/PATCH/DELETE | `/api/series/:id` | full snapshot / ruleset + notes / delete |
| POST | `/api/series/:id/actions` | `ban`, `pick`, `them`, `undo`, `resetGame`, `result`, `clearResult`, `autoTurn` |
| POST | `/api/series/:id/plans` | upsert a per-game plan card |
| POST | `/api/series/:id/simulate` | fill all remaining turns with legal, meta-weighted actions |
| GET | `/api/scouting/:teamId` | dossier JSON |
| GET | `/api/export/:seriesId?format=json\|csv` | export artefacts |
| POST | `/api/system/seed` | rebuild reference dataset; production requires `SEED_ADMIN_TOKEN` |

## Data provenance & IP

- **Champion names/tiles**: public game reference data (Riot Data Dragon naming convention); no Riot artwork, sounds or
  client assets are bundled or redistributed.
- **Tactical taxonomy, team names, rosters, player grades, scouted games**: original synthetic content generated by a
  deterministic seeded PRNG (`src/db/seed.ts`) so the demo is reproducible. Nothing here is scraped from Riot or GRID.
- **GRID**: optional. `docs/GRID_IMPORT.md` defines the mapping from official feeds into `matches` / `draft_events`;
  the current script only imports an operator-supplied local JSON file into `matches`; it does not call GRID or write
  draft events.
- Prototype for a hackathon; not affiliated with or endorsed by Riot Games or Cloud9 Esports.

## Verification

```bash
npx vitest run                 # 32 engine and route-handler tests
npx next typegen
npx tsc --noEmit --pretty false
npm run build
```

The suite (`src/lib/draftEngine.test.ts`) pins the behaviour that matters: snake ban order, fearless game ban shrink,
side rotation, the 1-2-2 ladder and its swap variant, per-team lock accumulation, out-of-turn / out-of-phase /
duplicate / quota rejections, a `FEARLESS VIOLATION` pick, result-marker rows not being counted as picks, and the
distinction between `fearless_us` (unusable by us) and `fearless_them` (consumed by them, still ours to take).

## License

MIT — see `LICENSE.md`.
