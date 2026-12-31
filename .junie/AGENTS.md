# Junie agent guidance (committed as hackathon tooling evidence)

## Project shape
- Next.js 16 App Router + TypeScript strict. Server components in `src/app/**/page.tsx`,
  client islands in `src/components/**`.
- Domain logic MUST live in `src/lib/draftEngine.ts` (pure, no React, no DB imports).
- Persistence is Drizzle + Postgres: `src/db/schema.ts`, seed in `src/db/seed.ts`.

## Non-negotiable rules for generated changes
1. Never mutate `draft_events` rows except `DELETE` for undo/reset. All series state is derived.
2. Every write path through `/api/series/[id]/actions` must call `validateAction()` first.
3. Fearless semantics: bans do NOT carry between games; picks DO (per team, per series).
4. Do not introduce an LLM call into the request path. Call-outs are rules over aggregates.
5. No bundled Riot assets. Champion tiles load from the public Data Dragon CDN with initials fallback.
6. Synthetic scouting data must stay labelled as synthetic.

## Before claiming success
```bash
npx next typegen
npx tsc --noEmit --pretty false
npm run build
```
Plus manual: illegal fearless pick -> 409 with reason; CSV export downloads; `/docs` renders.

## Preferred PR size
One layer per change: schema -> engine -> repo -> route -> component. Show the diff for `src/lib`
separately so rule logic is reviewed by a human, not bundled with UI churn.
