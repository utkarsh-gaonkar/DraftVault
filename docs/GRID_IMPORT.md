# Official GRID data import (optional, planned for Day 11)

DraftVault's engine and UI read only these tables, so official data drops in without touching the product:

| Target | Required fields | GRID source (LoL) |
| --- | --- | --- |
| `champions` | id, name | static catalogue, refresh `metaTier` per patch |
| `teams` | name, tag, region | team entities |
| `players` | teamId, summoner, role | roster entities |
| `player_pools` | playerId, championId, games, wins | player–champion aggregates |
| `matches` | teamId, picks, bans, firstBlood/Tower/Dragon/Herald/Baron, goldDiff15, minutes, result | game + team-statistics entities |
| `draft_events` | seriesId, gameNumber, phase, side, slot, championId, role | pick/ban events per game |

## Import contract

```bash
npx tsx scripts/grid-import.ts --team "Team Tag" --from 2026-01-01 --patch 26.03
```

1. Authenticate server-side with `GRID_API_KEY` from env (never in the client bundle).
2. Normalise each feed into the row shapes above; reject rows that lack a champion id present in the catalogue.
3. Upsert `matches` keyed on `(teamId, event, gameUid)` so re-runs are idempotent.
4. Emit `draft_events` from pick/ban sequences, preserving turn order so `buildSeriesState()` derives the same state.
5. Record `source = 'GRID'`, the payload hash and fetch timestamp in `matches.event` for auditability.

## Guard rails

- Respect GRID subscription terms; do not redistribute raw feeds.
- Keep the synthetic dataset as the default so the public demo needs no credentials.
- After import, only aggregates change — call-outs, counters, eligibility and the model are recomputed automatically.

## Acceptance test

```sql
select count(*) from matches;                       -- expected: real game count
select championId, count(*) from draft_events
  where phase='pick' group by 1 order by 2 desc limit 10;  -- plausible comfort list
```

Then load `/scouting/:teamId` and confirm `games sampled` matches the imported count.
