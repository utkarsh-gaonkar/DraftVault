# GRID data integration (not yet implemented)

GRID is an optional data source for this prototype. The current project does **not** make requests to GRID's API and
does not yet import official draft events. Do not claim that official data is connected.

## Current local-file adapter

`scripts/grid-import.ts` reads an operator-supplied JSON file and imports game aggregates into `matches`. It does not
authenticate to GRID, verify the file's provenance, or write `draft_events`. Only use it with data you are authorized
to store. Imported aggregates are not currently exposed as a distinct source in the scouting UI, so do not import
official data into the shared demo database yet.

```powershell
npx tsx scripts/grid-import.ts --team C9 --file .\authorized-grid-games.json
```

The `--series` option is intentionally rejected. Never delete or replace logged `draft_events` to import a match; the
event log is append-only except for supported undo/reset operations. A future draft-event importer must preserve the
official turn order and validate every inserted action through `validateAction()`.

## Work required for a real integration

1. Obtain authorized GRID access and follow the current API documentation and subscription terms.
2. Implement documented server-side requests using `GRID_API_KEY`; do not accept a key from browser code.
3. Validate source IDs, game metadata, champion IDs, roles, and turn order; report invalid rows explicitly.
4. Track source and stable game IDs with a database uniqueness constraint and make repeat imports idempotent.
5. Add tests for malformed data, duplicate imports, provenance, and draft-action legality.
6. Expose data-source labels and counts in the scouting UI so GRID and synthetic samples can never be confused.
7. Test against a disposable database before importing into any shared or deployed environment.

Keep the synthetic fixtures as the default until this work is implemented and verified. Do not redistribute GRID data
unless the applicable terms permit it.
