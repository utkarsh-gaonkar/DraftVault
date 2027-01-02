# Submission Copy (paste into Devpost, then personalise)

## Project name

**DraftVault — Fearless Series Intelligence for League of Legends**

## One-liner

A fearless-draft-aware series board that tracks every consumed champion across a BO3/BO5, warns staff before a player
runs out of pool, scores the live board with explainable drivers, and exports the scouting sheet the booth prints.

## Description (~280 words — edit before submitting)

Fearless draft changed what a series is. Bans reset every game; picks do not. A team's Game 3 options are the union of
everything it already played, and coaching staff currently hold that state in spreadsheets, chat and memory. The failure
is silent — you discover it when a starter is asked to reply on a champion they last played in November.

DraftVault replaces that with an append-only draft log in PostgreSQL. Every ban, pick and result is an event; all series
state is derived by a pure rules engine that also runs on the server, so an illegal fearless pick cannot be written —
the API answers 409 with the reason. The Live Draft Studio shows the turn ladder, per-turn clock, side rotation, ban
quotas and per-game pick-block swap, configurable per event ruleset rather than hardcoded.

Beyond legality, it does the thinking staff do badly at 2 a.m.: coach-graded player pools make "eligible" and
"playable" different, so when a fearless lock empties a role's S/A pool the board flags it on that turn. A transparent
linear model turns engage-vs-escape, scaling-vs-observed-opponent game length, damage balance, utility, comfort and
draft sequence into a signed driver list behind the win-probability number. The scouting dossier aggregates tendencies,
priority bans, per-role pool depth (the fearless attack surface), flex ambiguity and playstyle axes into generated
call-outs with evidence and an action, plus counter suggestions against their comfort picks. Modular plan cards hold one
strategy per game, and the whole series exports to JSON, CSV or a print-ready sheet.

**JetBrains tools used:** Replace this line with the JetBrains tool(s) you personally used and the specific work each
helped with. Do not list access you received or tools you did not actually use. The app requires a PostgreSQL
connection for local setup; no GRID API key is needed for the synthetic demo.

## Methodology (short version)

Model the rules as data, event-source the draft, validate every write with the same engine the UI predicts with, give
champions an original tactical vector so the model can reason about interactions, and expose every term so coaches can
argue with it. Details in `docs/METHODOLOGY.md`.

## JetBrains tools used

`docs/AI_SHOWCASE.md` — personalize this story with only verified JetBrains tool usage and concrete examples.

## Testing instructions

Open `/` and choose the intended seeded BO3 board. Verify its current series ID and that it is in Game 3; the home-page
resume link may point to a different planning board. Then try to select a champion carrying a red strike to see the
engine reject an illegal fearless action. In local development, rebuild the reference dataset with `POST /api/system/seed {"force":true}`. Production seed
requests require the server-side `SEED_ADMIN_TOKEN`; do not include it in the submission or browser code.
