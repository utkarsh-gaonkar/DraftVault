# DraftVault: Beginner's Step-by-Step Completion Guide

This guide is for someone new to web development. It explains the remaining work from the first safe local run through
deployment, the demo video, and Devpost submission. Follow the stages in order; do not skip the database and security
checks just because the production build succeeds.

**Project:** DraftVault, League of Legends fearless-draft series board  
**Hackathon deadline recorded in the project brief:** 12 January 2027, 11:00 Pacific Time  
**48-hour target:** finish submission by 10 January 2027, 11:00 Pacific Time. If you are in India, that is
13 January 2027, 00:30 IST for the deadline and 11 January 2027, 00:30 IST for the 48-hour target. Check the event
page in case the organizer changes the deadline.

**Progress markers:** `[x]` verified done · `[~]` partially done / needs a final check · `[ ]` remaining. Status below
was checked on 1 January 2027; repeat the checks before submission because GitHub, deployment, and Devpost state can
change.

## What is already done, and what is not

The core app, MIT license, README, methodology, and labeled synthetic demo data are present. A local Git commit and a
remote are configured, but that does **not** prove the latest work is pushed or that the GitHub repository is public.
Review `git status --short` before publishing; never commit `.env`.

The database schema push to Supabase was reported successful. The latest full code check passed 32 Vitest tests, Next
type generation, TypeScript, and the production build. You still need to verify the local app and its important flows;
a passing build does not prove deployment readiness.

### Remaining work, in priority order

1. **Protect the demo before deployment.** `POST /api/system/seed` currently allows an unauthenticated force reset.
   Complete Stage 4 by protecting or disabling the force operation before exposing the app publicly.
2. **Finish local and public smoke tests.** Verify `/api/health`, a legal and rejected draft action, scouting, and CSV
   export; then deploy and repeat the checks in a private browser window.
3. **Publish the reviewed code.** Confirm the latest reviewed changes are pushed and the repository is public. Do not
   assume a configured Git remote means either is true.
4. **Prepare the submission materials.** Capture screenshots, record the demo video, complete Devpost, and verify all
   links as described in Stages 11–13.
5. **Optional data improvement:** connect an authorized GRID feed if you have access and enough time to implement and
   test it safely. The current importer is only a local JSON adapter, not a live GRID API integration. See Stage 9A.

Patch refresh, model calibration on suitable real data, and the remaining responsive/accessibility/error-state audit
are optional engineering work. Do not claim calibration or official data until those tasks are completed and verified.

## Safety rules before starting

- Never put a database password, GRID key, seed token, or other secret in a source file, screenshot, public issue, chat,
  GitHub commit, or Devpost field.
- `.env` is ignored by Git. Keep it that way. Commit `.env.example`, which has placeholders, not real secrets.
- Do not use `git push --force`, `git reset --hard`, or delete project files to fix a Git problem.
- The seed endpoint can erase and rebuild the database when called with `{"force":true}`. **Do not expose an
  unprotected force-seed endpoint on the public internet.** The current route does not check a secret or require login.
  Add protection (Stage 4) before deployment, or disable that route in production and seed from a trusted local
  machine.
- DraftVault has no user login. Once public, anyone who can reach the app may be able to change shared boards. Treat
  the demo data as public and disposable; do not put private coaching or player information into it.
- The GRID importer currently reads a local JSON file. It does **not** call GRID's service. Do not treat it as a working
  official-data integration or use the optional `--series` mode on a real draft; see Stage 9.

## Stage 1 — [x] Tools available in this workspace

Node.js, npm, and installed project dependencies were available for the latest successful test/build run. On a fresh
clone or computer, still perform the installation steps below.

1. Install **Node.js 20.9 or newer** (the current Next.js version needs a modern Node release). Use the official
   Node.js installer or a version manager. Restart VS Code after installation.
2. Open VS Code, choose **File → Open Folder…**, and select the `DraftVault` folder.
   VS Code is sufficient for every required setup and build step in this guide. JetBrains tools are optional extras for
   the hackathon entry, not prerequisites for running or deploying the app.

   ### Optional: activate the hackathon JetBrains access

   The Cloud9 × JetBrains welcome email may provide separate All Products Pack and AI Ultimate codes. Redemption is
   optional and is not needed to complete this project.

   - Redeem each code through the official JetBrains coupon/redemption guidance supplied in the event email.
   - For AI Ultimate, confirm that the account has an existing valid JetBrains IDE license, All Products Pack license,
     or eligible trial/EAP access. The email states that student licenses are not valid for that AI Ultimate activation.
   - Do not use or publish the promotional codes in screenshots, source files, `.env`, GitHub commits, or the Devpost
     submission. Treat them like private account credentials and ask the JetBrains/Discord support channels if a code
     fails or is reported as already used.
   - Use WebStorm, IntelliJ, Air, Junie, or another JetBrains tool only for work you can actually demonstrate. In the
     submission, describe the specific tool behavior you used; do not claim to have used a tool merely because you
     redeemed a license.
3. Open **Terminal → New Terminal**. The terminal should be PowerShell and start in the project folder.
4. Run these commands one at a time:

   ```powershell
   Get-Location
   node --version
   npm --version
   git status --short
   ```

   `Get-Location` should end in `DraftVault`. Git may show modified or untracked rows; those are pending changes, not
   missing files. Do not run `git init` again.
5. Install the exact dependencies listed in `package-lock.json`:

   ```powershell
   npm ci
   ```

   Wait until it exits successfully. If it says that Node is too old, install a newer Node version and repeat.

## Stage 2 — [x] Supabase connection and Drizzle config set up

The app stores its data in PostgreSQL. For a beginner, a hosted PostgreSQL service such as Neon is usually easier than
installing PostgreSQL on Windows. Supabase is another option. The provider names below are examples; choose one provider
and follow its current dashboard instructions.

**Current workspace status:** Supabase is configured in the root `.env`, the root `drizzle.config.ts` reads
`DATABASE_URL`, and Git ignores `.env`. Do not repeat these setup steps unless recreating the environment.

1. Create an account with the database provider.
2. Create a new PostgreSQL project/database. Choose a region near you or the planned app deployment region.
3. In the provider dashboard, open the database's **Connect** or **Connection details** panel.
4. Copy the PostgreSQL connection string. It should begin with `postgresql://` or `postgres://`. Keep it private.
5. In VS Code Explorer, copy `.env.example` to a new file named `.env` in the project root.
   - In PowerShell, you can instead run: `Copy-Item .env.example .env`
   - Edit `.env` and replace the example `DATABASE_URL` with the connection string.
   - Do not remove quotes or characters that are part of the actual provider URL. If the provider says SSL is required,
     use the provider's recommended connection string.
6. Save `.env`. Never paste its contents into this guide, a screenshot, or GitHub.

### If you use Supabase

Supabase Agent Skills are optional. If you use an AI coding assistant and want its Supabase-specific instructions,
review the source and then run `npx skills add supabase/agent-skills` from the project terminal. This is not required to
run DraftVault or connect the database.

1. In the Supabase project's database connection details, copy the PostgreSQL connection string and use that full
   string as `DATABASE_URL` in `.env`. Follow Supabase's current instructions for connection mode and SSL.
2. The dashboard may also show separate connection parameters. You can connect with `psql` using the host, port,
   database, and username shown there, for example:

   ```powershell
   psql -h db.<project-ref>.supabase.co -p 5432 -d postgres -U postgres
   ```

   Replace `<project-ref>` and any other values with the ones from your own dashboard. `psql` prompts for the database
   password; do not put the password directly in the command. This is only an optional connection check—DraftVault
   setup uses the `DATABASE_URL` in `.env` and Drizzle, not `psql`.

### Confirm the Drizzle configuration before pushing schema

The project already has `drizzle.config.ts` in the repository root. It loads `DATABASE_URL` from the root `.env`; do
not create a second config under `docs`, and do not restore the old `drizzle.config.json`.

In PowerShell, confirm the config exists and Git ignores your private environment file:

```powershell
Test-Path .\drizzle.config.ts
git check-ignore .env
```

The first command should print `True`; the second should print `.env`. If either check fails, stop and correct the
config path or `.gitignore` before proceeding. Never add `.env` to Git.

## Stage 3 — [~] Schema applied; finish the local smoke tests

1. In the project terminal, run:

   ```powershell
   npx drizzle-kit push
   ```

   Read the output. It should connect to PostgreSQL and apply the schema. If it asks to create the tables, accept the
   schema changes for this new empty demo database. If connection fails, re-copy the provider connection string into
   `.env`; do not share the password when asking for help.

   **Already done here:** the command reported `[✓] Changes applied` against Supabase. Do not push again unless the
   schema changes. The overview, scouting page, and draft page were also opened in a local preview.
2. Start the development app:

   ```powershell
   npm run dev
   ```

3. Leave this terminal running. Open `http://localhost:3000` in your browser. The first request seeds the reference
   catalogue, synthetic scouting fixtures, rosters, and demo series if the database is empty.
4. In a second browser tab, open `http://localhost:3000/api/health`. Expected response:

   ```json
   {"ok":true}
   ```

5. Check these pages:
   - `http://localhost:3000/`
   - `http://localhost:3000/draft/1`
   - `http://localhost:3000/scouting`
   - `http://localhost:3000/scouting/2`
   - `http://localhost:3000/docs`
6. On the draft page, verify that the seeded first demo board is in Game 3. Try a champion marked as unavailable from
   an earlier game; the app should show a clear rejection message and leave the board unchanged.
7. Test a normal legal action only if you are comfortable changing the demo database. Check **undo** after the action.
8. Test CSV export by opening `http://localhost:3000/api/export/1?format=csv`. The browser should download or display
   a CSV file. Open it in Excel, LibreOffice, or another spreadsheet viewer.
9. To stop the dev server, focus its terminal and press **Ctrl+C**.

If the page says `DATABASE_URL is required`, check that `.env` is at the repository root and contains the variable.
Restart the server after changing `.env`.

## Stage 4 — [ ] Secure the database seed operation before public deployment

The current `POST /api/system/seed` endpoint accepts `{"force":true}` without authentication. Its force option wipes
the tables and recreates the demo data. If deployed as-is, an unauthenticated visitor could repeatedly reset the
database.

Before deploying, ask a developer or coding assistant to make one of these changes:

**Recommended for a public demo:** require a server-side `SEED_ADMIN_TOKEN` for the force operation. The endpoint must
compare a request authorization header to the environment secret with a safe comparison, reject missing/wrong tokens
with `401` or `403`, and never return or log the token. Add route tests for allowed and rejected requests. Keep the
token out of `NEXT_PUBLIC_*` variables and out of the browser UI.

**Simpler alternative:** disable force reseeding in production and seed the production database from a trusted local
terminal before deploying. Leave only the safe non-force behavior available if the app requires it.

If you use an AI coding assistant, you can paste this task into it while the project folder is open:

> Protect `POST /api/system/seed` before public deployment. A request with `force: true` must require a server-only
> `SEED_ADMIN_TOKEN` and `Authorization: Bearer <token>`. Return 401 when missing/incorrect, do not log the token, and
> compare secrets safely (handle unequal lengths without throwing). If production has no token configured, reject
> force-seeding rather than allowing it. Preserve the existing local development seed flow. Add route tests for
> missing token, wrong token, correct token, and missing production configuration. Do not put the token in any
> `NEXT_PUBLIC_` variable. Run Vitest and TypeScript checks.

After making the change:

1. Test that a force request without the secret is rejected and does not change data.
2. Test that the authorized one-time seed works in a controlled environment.
3. Never include the secret in a URL, browser JavaScript, Git commit, screenshot, or public message.
4. Add the token to your deployment provider's server-side environment variables. To use it from PowerShell, set it
   only in that terminal session:

   ```powershell
   $env:SEED_ADMIN_TOKEN = "paste-your-secret-here"
   ```

   Do not save the command with the real token in a `.ps1` file or commit it. Prefer a REST client that sends the
   `Authorization` header rather than a browser address bar. After the one-time seed, remove the token from your
   terminal session with:

   ```powershell
   Remove-Item Env:SEED_ADMIN_TOKEN
   ```

If you do not know how to implement this safely, do not expose the public seed endpoint. Ask for help with this exact
task before moving to deployment.

## Stage 5 — [~] Required commands pass; resolve the test-count target

With the development server stopped, run these from the project root. Wait for each to finish:

```powershell
npx vitest run
npx next typegen
npx tsc --noEmit --pretty false
$env:DATABASE_URL = "your-local-or-hosted-postgresql-connection-string"
npm run build
```

For the PowerShell assignment, replace the example value privately in your terminal; never commit it. The build needs
`DATABASE_URL` set because server-side modules load the database configuration during build collection.

Expected: Vitest reports all tests passing, type generation succeeds, TypeScript prints no errors, and the build ends
with the route table and exit code 0. The current documented suite has 32 tests; the original P1-2 acceptance text
asks for 35 or more. Add at least three focused route/insight tests or update the acceptance criterion explicitly before
calling that exact acceptance number complete.

**Already done here:** on 1 January 2027, Vitest (32 tests), Next type generation, TypeScript, and production build all
passed. The exact 35-test acceptance target is still unresolved.

If any command fails, stop and address that error before continuing. Do not hide or ignore TypeScript or build errors.

## Stage 6 — [~] Existing commit; review and save pending changes

This project already has a local Git commit. Do not run `git init` or assume every current change is ready to publish.
Make a new commit only when you have reviewed and intend to save the working-tree changes.

1. Check ignored secrets:

   ```powershell
   git status --short
   git check-ignore .env
   ```

   The second command should print `.env`. If `.env` is not ignored, stop and add `.env` to `.gitignore` before
   continuing. Never stage it.
2. Stage only the files you have reviewed and intend to publish (replace the example path with your chosen files):

   ```powershell
   git add docs/BEGINNER_COMPLETION_GUIDE.md
   git status --short
   ```

3. Review the staged list carefully. Confirm there is no `.env`, no password, and no private data. If you see something
   private, unstage that specific file with `git restore --staged <file>` and fix the ignore rule. Do not use a broad
   reset command.
4. Configure the commit author if Git asks:

   ```powershell
   git config user.name "Your Name"
   git config user.email "your-email@example.com"
   ```

   Use an email you are comfortable associating with public commits. GitHub provides a private noreply email if you
   prefer not to publish your personal email.
5. If you have reviewed changes to save, commit them:

   ```powershell
   git commit -m "Polish DraftVault hackathon demo"
   git log -1 --oneline
   ```

The final command should show the saved checkpoint. If there are no intended changes, skip the commit. If the repository
contains unrelated files you did not intend to add, do not commit until you understand what they are.

## Stage 7 — [~] Remote configured; verify GitHub publication

You need a GitHub account. Do not provide your GitHub password or access token to anyone.

**Current workspace status:** a Git remote is configured, but public visibility and whether the latest local changes
are pushed have not been verified. Complete those checks below.

1. Check whether this project already has a GitHub repository. In PowerShell, run `git remote`. If `origin` is listed,
   verify in GitHub that it points to the intended DraftVault repository. A remote being configured does not prove the
   repository is public or that your latest changes are pushed. If the remote points somewhere unexpected, stop and
   confirm the correct destination before changing it or pushing.
2. If there is no suitable repository, sign in to GitHub, create an empty **Public** repository, and do **not** ask
   GitHub to create a README, license, or `.gitignore`; those files already exist locally. Copy its HTTPS address, for
   example `https://github.com/YOUR-USERNAME/DraftVault.git`. Never put a password/token in the address.
3. If there is no `origin`, add the new repository as the remote. Do not run `git remote add origin` when `origin`
   already exists:

   ```powershell
   git remote add origin https://github.com/YOUR-USERNAME/DraftVault.git
   ```

4. Confirm the branch name with `git branch --show-current`. If you want it to be `main`, rename it, then push the
   intended branch:

   ```powershell
   git branch -M main
   git push -u origin main
   ```

   Replace the placeholders with your actual repository details. GitHub may open a browser sign-in; complete sign-in
   there. Never share an access token.
5. Refresh the GitHub repository page. Confirm the latest source files and `LICENSE.md` are visible.
6. In repository **Settings → General**, check that visibility is **Public**.
7. On the repository page, open the gear next to **About**, add a short description and topics such as `league-of-
   legends`, `esports`, `draft`, `nextjs`, and save.
8. Confirm GitHub recognizes the MIT license (the repository About area or license page should show MIT).
9. Copy the public repository URL into your submission notes.

### Verify a clean clone

This tests whether another person can get the project. Open a separate terminal and run:

```powershell
cd $HOME
git clone https://github.com/YOUR-USERNAME/DraftVault.git DraftVault-check
cd DraftVault-check
npm ci
```

Create a private `.env` in that clone with its own PostgreSQL connection string, then use the environment-driven
Drizzle configuration described in Stage 2:

```powershell
npx drizzle-kit push
npm run dev
```

Open `http://localhost:3000` and confirm it works. When finished, stop the server. You may remove only the specific
temporary folder `DraftVault-check` after confirming its exact path; never recursively delete your real project folder.

## Stage 8 — [ ] Deploy a public demo

This example uses GitHub + Vercel for the Next.js app and a hosted PostgreSQL service such as Neon. Other providers
work, but menu names may differ.

### 8A. Prepare the database

1. Create the production PostgreSQL database in your chosen provider.
2. Copy the production connection string privately.
3. Make sure the project uses the environment-driven `drizzle.config.ts` from Stage 2.
4. In your local terminal, set `DATABASE_URL` to the **production** connection string and run:

   ```powershell
   npx drizzle-kit push
   ```

5. Confirm the command finishes successfully. Avoid changing the production schema with unrelated local experiments.

### 8B. Connect and configure Vercel

1. Sign in to Vercel and choose **Add New → Project**.
2. Import your public GitHub `DraftVault` repository. Approve access only to the repository needed for the deployment.
3. Keep the detected Next.js framework settings unless Vercel reports a specific issue.
4. Open **Environment Variables** in project settings and add:
   - `DATABASE_URL` = production PostgreSQL connection string
   - `SEED_ADMIN_TOKEN` = a long random secret only if you implemented the protected seed route
5. Mark variables for **Production** and **Preview** only as needed. Do not prefix secrets with `NEXT_PUBLIC_`.
6. Click **Deploy** and wait for the deployment to finish.
7. If the build fails because `DATABASE_URL` is missing, add it to the correct environment, save, and redeploy.
8. After successful deployment, copy the public HTTPS deployment URL.

### 8C. Seed only after the endpoint is protected

Use the protected seed route once, or seed from a trusted local terminal. If using the API, use a REST client that lets
you set an Authorization header; do not place a token in the URL or browser address bar. Send:

```json
{"force":true}
```

Only do this against the intended demo database. The force operation resets seeded data. If the route is disabled in
production, seed the database through the approved trusted method instead.

### 8D. Test the live site

Open a private/incognito browser window and verify:

- The home page loads.
- `/draft/1` loads and starts in the expected seeded Game 3 state.
- `/scouting` and `/scouting/2` load.
- `/docs` loads.
- `/api/health` returns `{"ok":true}`.
- An illegal fearless action is rejected and no event is added.
- CSV export at `/api/export/1?format=csv` downloads a readable file.
- `/draft/1/review` loads and either shows the review or its honest empty state.
- `?mode=present` on a draft URL disables editing.
- The site works on a phone-sized screen and at desktop width.

Because the app has no user authentication, only use synthetic/public information on this demo. Keep a backup copy of
the production database or be prepared to reseed it.

## Stage 9 — Optional engineering backlog (GRID still not connected)

These are unfinished or partial features. They are valuable, but do not let them delay the required public demo,
video, and submission. If time is short, clearly disclose that GRID data is not connected and the model is heuristic.

**Recommendation:** Add official GRID match/draft data if the event has granted you API access and you can verify the
import safely. It would make the scouting evidence more credible, but the project brief treats GRID as optional, so do
not let it block seed-route protection, deployment, or submission. Keep the synthetic fixtures as the no-credential
fallback. GRID records are licensed third-party data, not “original data”; DraftVault's original contribution is its
rules engine, analysis, and coaching workflow. Label the source honestly and follow GRID's storage and display terms.

### 9A. GRID: replace the local-file adapter with a real importer (optional)

Current state: `scripts/grid-import.ts` reads a local JSON file and only checks that `GRID_API_KEY` exists. It does not
make an HTTP request to GRID, so this is **not an official-data integration**. A local file is not proof that its rows
came from GRID. The script's CLI uses `--file`; the older `docs/GRID_IMPORT.md` example with `--from` and `--patch` does
not match the current script. **Do not use the script's `--series` option on a real or demo series:** it deletes
matching draft-event rows and writes replacements, which violates DraftVault's append-only event-log rule.

To complete this properly:

1. Get authorized GRID access and read the current GRID API documentation and subscription terms. If you do not have
   access, leave this feature marked optional and use the labeled synthetic demo data.
2. Ask the GRID account owner which league/event/game endpoints and fields are available. Do not guess endpoint URLs.
3. Define a normalized input type for one game and document how each official field maps to DraftVault.
4. Implement the actual documented GRID HTTP requests server-side. Store the API key in root `.env` locally and in the
   deployment provider's secret settings; never use a `NEXT_PUBLIC_` variable or paste the key into chat, source code,
   screenshots, or Git.
5. Validate every champion and role against the project catalogue/types. Reject malformed or unknown values with an
   explicit error; do not silently substitute champions.
6. Add stable source IDs and a database uniqueness constraint for the import key so a repeat import does not duplicate
   match rows. A check-then-insert without a uniqueness constraint is not reliably idempotent under simultaneous runs.
7. Store source name, stable game ID, hash, and import timestamp in dedicated fields. Do not store or redistribute raw
   GRID payloads unless the agreement permits it.
8. If importing draft events, preserve the actual original turn order and send every action through the same
   `validateAction()` rules. Do not update/delete historical event rows as an import shortcut.
9. Add tests for malformed rows, unknown champions, duplicate imports, hash changes, and action ordering.
10. Import into a disposable test database twice. Confirm the second import changes no row counts. Then check the
    scouting game count and sample several imported games manually.
11. Update `docs/GRID_IMPORT.md` and the UI's data-provenance labels so official and synthetic counts are not confused.

### 9B. Patch refresh task (optional)

There is no current patch refresh script. Champion ratings and synthetic pool grades are authored data, not live official
patch values.

1. Choose a lawful, documented source and record the patch/version and date.
2. Decide which values the source actually supports. Do not claim that public patch notes provide player proficiency
   grades; those are coach-owned.
3. Create a manual script that accepts a specific patch/version, validates all champion IDs and allowed tier/grade
   values, shows a preview, and requires an explicit confirmation before writing.
4. Keep a backup/export of current values before updates. Do not use automatic weekly writes until the manual path has
   been tested.
5. Test unknown champions, invalid values, repeat runs, and a dry-run preview.
6. Show the data source and update date in the UI. Keep synthetic pool grades explicitly labeled synthetic.

### 9C. Model calibration (optional; remain honest)

The interface currently labels the model uncalibrated. A sample count by itself is not a Brier score and does not prove
accuracy. Do not remove that warning until a real evaluation has been completed.

1. Gather a consented, permitted set of completed games with the model's pre-game probability and the actual result.
   Do not use synthetic matches as proof of real-world accuracy.
2. Separate fitting data from test data by match/series (not by duplicate rows from the same series).
3. Fit coefficients using only the training portion. Keep the held-out test data untouched until evaluation.
4. For each held-out match, calculate Brier score: average of `(predicted_probability - actual_outcome)^2`, where a win
   is 1 and a loss is 0.
5. Compare against a simple baseline such as predicting 0.5 for every game. Report sample size and evaluation method.
6. Add tests for the score calculation, missing values, and boundary probabilities. Show the measured test-set score and
   sample size; keep the heuristic/model provenance visible.
7. If there is not enough appropriate real data, do not fit; continue labeling it uncalibrated.

### 9D. Accessibility and responsive view (optional but recommended)

1. Use the site with keyboard only: press Tab/Shift+Tab to move, Enter/Space to activate controls, and confirm every
   draft action is reachable without a mouse.
2. Confirm focus is always visible on buttons, links, inputs, and champion tiles.
3. Confirm each icon-only button has an accessible name. Use a screen reader or browser accessibility tree if available.
4. Check text contrast, especially muted text, with a WCAG contrast checker. Aim for 4.5:1 for normal text. If contrast
   is below target, adjust the theme token in `src/app/globals.css` and recheck all screens.
5. Test width at 320px, 768px, 1024px, and desktop. The studio uses Tailwind `xl` layout classes; verify the columns
   collapse at the intended width rather than assuming a CSS change did so.
6. Fix any clipped controls, horizontal overflow, or inaccessible tiny tiles. Repeat the keyboard test after layout
   edits.

### 9E. Error, loading, and empty states (optional but recommended)

1. Turn off the network in browser developer tools and try an action. The user should see an error and a clear retry
   path; no success-shaped response should be shown.
2. Delay the API response and confirm that actions cannot be submitted twice while a request is pending.
3. Make sure every fetch checks `response.ok`, handles invalid JSON/network failure, and releases the busy indicator in
   a `finally` block.
4. Add a useful empty state when a series has no plan cards or a dossier has no sampled matches.
5. Add loading UI only where a page actually waits for client-side data. Test the empty and failure states manually.
6. Add focused tests for any new behavior, then rerun the full verification commands.

## Stage 10 — [~] Check project facts and labels

1. Open the official hackathon rule page and confirm the category, ruleset terminology, ban counts, pick order, swap
   wording, and deadline. Do not assume one regional/event ruleset applies everywhere.
2. The product stores ban counts and turn settings per series. Do not hardcode a newly researched ruleset into the UI;
   make the defaults configurable and explain which event they represent.
3. Keep synthetic orgs, rosters, tactical ratings, and matches labeled synthetic. Do not replace names with real
   organizations or players unless you have permission and a valid data source.
4. Check the homepage, scouting pages, app footer, submission copy, and screenshots for clear synthetic-data labeling.
5. Keep champion artwork remote; do not commit downloaded Riot art or audio.

## Stage 11 — [ ] Prepare screenshots and judge instructions

Take real screenshots from the deployed site, not mockups:

1. **Live board:** show the Game 3 ladder, fearless locks, and pool-collapse panel.
2. **Illegal action:** show the rejection message without exposing credentials or browser developer tools.
3. **Scouting dossier:** show callouts and role pool depth, with synthetic data disclosure visible.
4. **Plan/export:** show a plan card and a readable print preview or CSV.
5. Resize/crop images so important text remains legible. Do not include passwords, private player information, or
   browser tabs with personal details.
6. Save image files in a local folder for uploading; only add them to the repo if the event explicitly requires the
   images in the repository.

Create short judge instructions containing:

- Public deployment URL and public repository URL.
- "Open the seeded board" link, after verifying the actual series ID; the seed is intended to create series 1, but
  verify it after a production seed.
- How to see a fearless lock rejection.
- How to open the scouting dossier and download CSV.
- A statement that scouting fixtures and tactical/roster data are synthetic unless you successfully completed an
  authorized GRID import.
- A note that the model is a heuristic and not calibrated unless the calibration work is genuinely complete.

## Stage 12 — [ ] Record the demo video (maximum 3 minutes)

Use a screen recorder that can capture your screen and microphone. Record at 1080p if your computer supports it.
Rehearse once before recording. Keep the running app visible; do not make a slide-only video.

Suggested timeline (stay under 3:00):

| Time | What to show and say |
| --- | --- |
| 0:00–0:20 | Explain the spreadsheet problem: bans reset but a team's picked champions stay locked for later games. |
| 0:20–0:55 | Open the deployed app, show the seeded BO3 and Game 3 board. Mention synthetic fixture data. |
| 0:55–1:35 | Select a champion locked from a prior game and show the clear rejection. Then show a legal action or undo. |
| 1:35–2:10 | Show pool-collapse warnings, draft recommendations, model drivers, and auto-turn/simulation. Say the model is a
  heuristic unless calibrated. |
| 2:10–2:40 | Open an opponent dossier and point out comfort, bans, role depth, and evidence-backed callouts. |
| 2:40–3:00 | Show plan/export/print. Mention JetBrains tools you actually used and show the public repository URL. |

Before uploading:

1. Trim pauses and mistakes; keep the final runtime below 3:00.
2. Check that the voice is audible and important UI text is readable.
3. Upload to YouTube as **Public** or **Unlisted** only if the event accepts unlisted videos (verify the current rules).
4. Open the video in a private browser window to ensure it plays without your account.
5. Copy the video URL.

## Stage 13 — [ ] Complete the Devpost submission

Use `docs/SUBMISSION_COPY.md` as a draft, not as text to paste without checking. Personalize claims to what you actually
built and tested.

1. Sign in to Devpost and open the correct Cloud9 × JetBrains hackathon submission form.
2. Select **Category 2 / League of Legends**.
3. Enter the project name and one-liner from the submission copy.
4. Edit the description to state what works now. Do not claim that GRID is connected or the model is calibrated unless
   those features have been verified.
5. Add the public GitHub repository URL.
6. Add the public demo URL.
7. Add the public video URL.
8. Link the methodology write-up in `docs/METHODOLOGY.md` (or its public GitHub URL if Devpost requires a URL).
9. Add the AI workflow story from `docs/AI_SHOWCASE.md` if entering the optional bonus. Only describe JetBrains tools you
   actually used.
10. Add screenshots and judge instructions.
11. Open every URL in a private browser window. Confirm the repository, deployment, video, and write-ups do not require
   your personal login.
12. Review the entire submission for secret strings, private data, unsupported accuracy claims, or misleading GRID
   language.
13. Submit no later than the 48-hour target above. Save the confirmation page and verify Devpost shows the submission
   as submitted.

## Final tick-list

Do not mark a box until you personally verify it:

- [x] Root `.env` exists and Git ignores it.
- [x] Supabase PostgreSQL schema push reported success.
- [~] Overview, scouting, and draft rendered in a local preview; `/api/health` and flow checks remain.
- [ ] Illegal fearless action is rejected; CSV export works.
- [ ] Seed route protected or disabled in production.
- [x] Vitest (32 tests), type generation, TypeScript, and production build passed on 1 January 2027.
- [ ] Resolve the documented 35-test acceptance target or update that criterion.
- [ ] Every commit contains no secrets.
- [~] A Git remote exists; public visibility and pushed state are unverified.
- [ ] Fresh clone installs and starts.
- [ ] Public deployment works in a private browser window.
- [ ] If using GRID, authorized import and source labels are verified; otherwise, synthetic data and model limitations
      are clearly disclosed.
- [ ] Screenshots and judge instructions are ready.
- [ ] Video is under three minutes and plays privately.
- [ ] Devpost links are accessible and submission confirmation is saved.

If you get stuck, copy only the exact error text and the command that produced it. Remove passwords, URLs containing
credentials, access tokens, and private player data before asking for help.
