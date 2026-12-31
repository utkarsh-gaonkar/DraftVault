# Copilot / agent instructions for this repository

**Read `HACKATHON_BRIEF.md` first.** It contains the hackathon rules, architecture, invariants, current status and the
prioritised backlog with acceptance criteria. This file is only the short version Copilot loads automatically.

## What this project is
DraftVault — a League of Legends **fearless-draft series board** for Cloud9 × JetBrains 2026 (Devpost **Category 2**).
Next.js 16 App Router + TypeScript strict + Drizzle/PostgreSQL + Tailwind v4 + Vitest.

## Non-negotiable rules
1. `draft_events` is **append-only** — insert, or delete for undo/reset. Never update a logged event.
2. Every write to a series goes through `validateAction()` in `src/lib/draftEngine.ts` first; illegal actions return
   **409** with a human-readable reason.
3. Fearless: bans do **not** carry across games; picks **do** (per team, per series).
4. Rows with `slot = -1` are series-result markers (`WIN`/`LOSS`), not draft actions — exclude them from all tallies.
5. `fearless_us` = we played it (unusable by us). `fearless_them` = they played it (**still available to us**).
6. No LLM or external API call in the request path. Call-outs are deterministic rules over stored aggregates.
7. Never commit Riot artwork/assets; champion art loads from the public Data Dragon CDN at runtime.
8. Scouting fixtures are synthetic and must stay labelled as synthetic in the UI.

## Where things go
- Rules/model changes → `src/lib/draftEngine.ts` **plus** `src/lib/draftEngine.test.ts`.
- Statistics/call-outs → `src/lib/insights.ts`. Queries/aggregation → `src/lib/repo.ts`.
- UI → `src/components/*`. Route handlers → `src/app/api/**/route.ts`.

## Before you say you're done
```bash
npx vitest run
npx next typegen
npx tsc --noEmit --pretty false
npm run build
```
All four must exit 0. Then update `HACKATHON_BRIEF.md` §5/§6 if status or scope changed.
