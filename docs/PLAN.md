# Build Plan — Cloud9 × JetBrains 2026 (Category 2)

## 1. Constraints read from the rules

- Submission window closes **12 Jan 2027, 11:00 PT**; judging 27 Jan – 3 Feb; winners ~8 Feb.
- Must be a **working** project, built or significantly updated during the window, using **≥1 JetBrains tool**.
- Repo must be **public + open-source licensed**, with install instructions; a **live demo link** is expected for websites.
- Demo video **≤3 minutes**, public on YouTube, showing the project actually running.
- Required text: description, **methodology write-up**, category, and (optional) **bonus AI-workflow story URL**.
- Riot-derived projects must use original names/artwork/assets and comply with Riot developer policies → we ship
  original analysis, synthetic orgs, and reference champion names only.
- Prize constraint: **one category prize per project**, bonus is additive → maximise a single strong Category 2 entry
  rather than splitting effort across three categories.

## 2. Judging criteria → deliberate design decisions

| Criterion (equally weighted) | Decision |
| --- | --- |
| Technological Implementation | Non-trivial domain core: a pure fearless-draft rules engine + Postgres event sourcing + server-side enforcement (409 on illegal action). Not a CRUD shell. |
| Design | One workflow, four screens: overview → dossier → live board → export. Dense ops UI, real numbers in every panel, print stylesheet. |
| Potential Impact | Named user (LoL coaching staff/analysts), named pain (fearless state + prep time), measurable pay-off (minutes not hours, illegal states impossible). |
| Quality of the Idea | Pool-collapse alert, fearless branch risk, driver-explained model — none of these exist in public tooling. |
| Presentation | Scripted 3-minute walkthrough with a live rules-violation demo; docs route doubles as the online case study. |

## 3. Architecture

```
                 ┌────────────┐   POST /api/series/:id/actions
   DraftStudio ──│  Route     │──────────────┐
   (client)      │  handler   │              ▼
                 └────────────┘      ┌──────────────────┐   validateAction()
                                     │ draftEngine (pure)│── illegal → 409
                                     └──────────────────┘
                                            │ insert draft_events
                                            ▼
                                     PostgreSQL (Drizzle)
                                            │ buildSeriesState / evaluateGame /
                                            │ poolReports / scoreDraft / recommendations
                                            ▼
                                     seriesSnapshot() ── one JSON payload for the whole UI
```

`seriesSnapshot()` is the single source of truth for the board: derived series state, per-champion eligibility + reason,
pool-depth reports, draft-strength drivers, ranked pick/ban suggestions, opponent dossier slice, plan cards.

## 4. Feature scope

**MVP (in this repo, working):** champion catalogue + taxonomy, deterministic fixtures, fearless turn generator,
server-side validation, ladder + clock + undo/reset/result, pool board with filters, collapse alerts, strength model
with drivers, pick & ban assistant, auto-turn, dossier pages with call-outs and counters, plan cards, ruleset config
(format, ban counts, swap, first-pick side, fearless on/off), JSON/CSV/print export, docs route.

**Post-MVP (14-day schedule):** GRID import, real rosters/patch pools, model calibration + Brier score, booth
read-only view, post-series "cost of the lock" review, Vitest coverage of the engine, a11y/mobile pass, submission pack.

## 5. 14-day schedule

| Days | Deliverable | Exit test |
| --- | --- | --- |
| 1–2 | Rules research, schema, repo + license, JetBrains/Air/Junie setup | `drizzle-kit push` clean, health 200 |
| 3–4 | Catalogue, taxonomy, fixture generator, seed pipeline | seed → 70 champs, 5 rosters, ~110 games |
| 5–6 | Draft engine + snapshot API + validation | illegal fearless pick returns 409 with reason |
| 7–8 | Draft Studio UI (ladder, pool board, clock, slots, auto-turn) | full BO3 draftable end-to-end |
| 9 | Insights engine + dossier pages | call-outs render from aggregates only |
| 10 | Plan cards, ruleset config, exports | CSV + print sheet from a live series |
| 11 | GRID adapter + real-data flag | `matches` loadable from official feed shape |
| 12 | Polish, empty/loading states, a11y contrast, engine tests | `tsc`, `next build`, Vitest green |
| 13 | Video (≤3:00), screenshots, methodology, AI story | assets hosted, links public |
| 14 | Dry run from a judge's perspective + submit early | Devpost fields complete |

## 6. Risks and mitigations

- **Rules variance across events** → all sequence parameters are stored per series, never hardcoded.
- **Model credibility** → drivers + confidence shown; no "AI accuracy" claims; calibration is an explicit next step.
- **Demo-day dependency failure** → zero required API keys; seeded DB; art has an offline fallback.
- **Judges skipping the video** → `/docs` route and README both explain problem → user → evidence in one screen.
