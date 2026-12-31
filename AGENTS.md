# AGENTS.md

Instructions for AI coding agents working in this repository (GitHub Copilot, JetBrains Junie, Claude Code, Codex).

**Start with [`HACKATHON_BRIEF.md`](./HACKATHON_BRIEF.md)** — it holds the hackathon rules, architecture, invariants,
current status, and the prioritised backlog with acceptance criteria. Short version below.

## Project
DraftVault: a League of Legends **fearless-draft series board** for the Cloud9 × JetBrains 2026 hackathon (Devpost
**Category 2** — Macro Scouting & Draft Management System). Deadline 12 Jan 2027, 11:00 PT.

- Stack: Next.js 16 App Router · React 19 · TypeScript strict · Drizzle ORM + PostgreSQL · Tailwind v4 · Vitest.
- No auth, no external API keys required, no bundled Riot assets.

## Rules you must not break
1. `draft_events` is **append-only**. Insert, or delete for undo/reset. Never `UPDATE` a logged event.
2. Every series write passes `validateAction()` (`src/lib/draftEngine.ts`) first; illegal → `409` + reason.
3. Fearless: bans reset each game, **picks are locked for the whole series per team**.
4. `slot = -1` rows are series-result markers (`WIN`/`LOSS`), not draft actions — exclude from tallies.
5. `fearless_us` = unusable by us; `fearless_them` = consumed by them, **still available to us**.
6. No LLM/external API in the request path; call-outs are deterministic rules over stored aggregates.
7. Never bundle Riot artwork or audio. Champion art loads from the public Data Dragon CDN with an initials fallback.
8. Scouting fixtures are synthetic and stay labelled as synthetic.

## Where to put changes
| Change | File |
| --- | --- |
| Draft rules, model, scoring | `src/lib/draftEngine.ts` **+** `src/lib/draftEngine.test.ts` |
| Statistics, call-outs, counters | `src/lib/insights.ts` |
| DB queries / snapshot aggregation | `src/lib/repo.ts` |
| Screens | `src/app/**/page.tsx`, `src/components/*` |
| Route handlers | `src/app/api/**/route.ts` |

## Definition of done
```bash
npx vitest run
npx next typegen
npx tsc --noEmit --pretty false
npm run build
```
All four exit 0, then update `HACKATHON_BRIEF.md` §5 (status) / §6 (backlog) in the same PR.
