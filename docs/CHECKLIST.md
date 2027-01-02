# Submission Checklist

Status legend: `[x]` done in this repo · `[~]` partially done · `[ ]` remaining, with the exact step.

New to these steps? Follow [`BEGINNER_COMPLETION_GUIDE.md`](./BEGINNER_COMPLETION_GUIDE.md) for the beginner-oriented
walkthrough, including local PostgreSQL setup, safe GitHub publishing, deployment, testing, video, and Devpost.

## A. Product / engineering

- [x] Postgres schema (teams, players, player_pools, champions, matches, series, draft_events, draft_plans)
- [x] Deterministic seed (`src/db/seed.ts`) — idempotent; production `POST /api/system/seed` requires the server-side `SEED_ADMIN_TOKEN` and fails closed if it is missing
- [x] Fearless turn generator (snake bans, 1-2-2 pick ladder, per-game swap, side rotation)
- [x] Server-side validation of every draft action (409 + reason on illegal state)
- [x] Derived series state from the append-only event log (undo / reset / result)
- [x] Live ladder, per-turn clock, role slots, opponent-side auto-fill
- [x] Champion pool board: search, role filter, hide-locked, eligibility reason tooltips
- [x] Pool-collapse detection + warnings per player/role
- [x] Draft-strength model with signed drivers + verdict
- [x] Ranked pick and ban suggestions; single-click `auto-turn`
- [x] Scouting dossier: tendencies, ban priority, per-role pool depth, flex threats, counters, call-outs
- [x] Modular per-game plan cards (win condition, priority bans, protected, flex, branch, risk, confidence)
- [x] Series simulator (`POST /api/series/:id/simulate`) — fills remaining turns with legal meta-weighted actions,
      every write still passing `validateAction()`
- [x] Past-game review mode on the ladder (read-only, honest about which game is live)
- [x] Series ruleset editor (format, fearless, ban counts, first-pick side, swap per game, notes)
- [x] Export: `GET /api/export/:id?format=json|csv` + print-ready series sheet
- [x] `GET /api/health`, typed route handlers, no `any` in the domain core
- [x] **Vitest** — engine plus mocked route-handler tests; 39 passing tests (2 January 2027).
- [~] **GRID import** — local JSON adapter writes match aggregates only; no GRID API calls, provenance verification,
      source-aware UI, or draft-event import. `--series` is rejected. Authorized live integration remains optional.
- [ ] **Live patch pools** — weekly job or manual script that refreshes champion `metaTier` and pool grades.
- [~] **Calibration** — snapshot exposes explicit uncalibrated provenance and sample size; coefficient fitting/Brier scoring remain measured-work items.
- [x] **Booth view** — `?mode=present` disables editing and enlarges tiles.
- [~] **Accessibility** — focus styling, tile labels, server-rendered present mode, and an announced error alert are
      implemented; full keyboard/contrast audit remains.
- [~] **Responsive / error states** — layouts collapse at narrow breakpoints and draft/simulation failures are shown;
      mobile-size, network failure/retry, and empty-state behavior still need manual verification.

## B. Hackathon deliverables (Devpost form)

- [x] Category chosen: **Category 2 (LoL)**
- [x] Open-source license file at repo root (`LICENSE.md`, MIT)
- [x] README with install + run + architecture + data provenance
- [x] Methodology write-up (`docs/METHODOLOGY.md` + `/docs` route)
- [x] AI-workflow story (`docs/AI_SHOWCASE.md` + `/docs` route section) — bonus prize URL
- [x] JetBrains evidence folders committed (`.junie/`, `.air/`, `.idea/`)
- [ ] **Public code repository URL** — push to GitHub, set public, confirm the license badge renders in the About box
- [~] **Working demo URL** — `https://draftvault-two.vercel.app/` home, scouting, and health responded on 2 Jan 2027;
      redeploy the seed-route fix and verify full flows/incognito/mobile
- [ ] **Text description** (~300 words): features + which JetBrains tool did what — draft in `docs/SUBMISSION_COPY.md`
- [ ] **Demo video ≤ 3:00**, public on YouTube — shot list in `docs/CHECKLIST.md#E`
- [ ] Screenshots for the submission gallery (board, dossier, plan cards, print sheet)
- [ ] Judge testing instructions, including the seeded demo series id
- [ ] Submit ≥ 48 h before the deadline; verify every link is incognito-accessible

## C. Content / accuracy

- [ ] Re-read the rules for the current event's ban count and swap wording; confirm defaults per format
- [ ] Replace synthetic org names with consented team names only if you have the rights to that data
- [ ] Keep the "synthetic fixtures" label visible anywhere real teams are named

## D. Final pre-submit gate (run in order)

```bash
npm ci
npx drizzle-kit push
npx next typegen
npx tsc --noEmit --pretty false
npm run build
npm run start          # then: curl localhost:3000/api/health
```

- [x] Vitest (39 tests), Next type generation, TypeScript, and production build exited 0 on 2 Jan 2027; `npm run lint`
      also passed. Rerun before release.
- [ ] `/`, `/scouting`, the intended dossier, verified draft series, and `/docs` render with data in a private browser
- [ ] illegal fearless pick shows a rejection banner
- [ ] CSV download opens correctly in a spreadsheet app
- [ ] print preview produces a readable series sheet

## E. Video shot list (3:00 max)

1. 0:00–0:20 — Problem: "fearless means Game 3 is a different game" + spreadsheet screenshot gag.
2. 0:20–0:55 — Create a BO3 vs an opponent; jump into the live board already in Game 3.
3. 0:55–1:35 — Attempt a locked champion → engine rejects with reason; then draft legal picks, show pool-collapse flag.
4. 1:35–2:10 — Draft-strength drivers + ban/pick assistant + auto-turn.
5. 2:10–2:40 — Dossier page: ban priority, shallow pool, generated call-outs, counters.
6. 2:40–3:00 — Export CSV/print sheet, JetBrains tooling note, repo URL.
