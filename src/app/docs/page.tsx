import Link from "next/link";
import { Chip, Panel } from "@/components/ui";

export default function DocsPage() {
  return (
    <div className="flex flex-col gap-4">
      <header>
        <div className="eyebrow">Internal build documentation</div>
        <h1 className="text-[26px] font-bold tracking-tight">How this entry is aimed at the judging rubric</h1>
        <p className="max-w-3xl text-[13px] text-mute">
          Mirrored in the repository as <code className="text-ice">README.md</code>, <code className="text-ice">docs/PLAN.md</code>,{" "}
          <code className="text-ice">docs/CHECKLIST.md</code> and <code className="text-ice">docs/AI_SHOWCASE.md</code>.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Panel className="xl:col-span-6" title="Category selection — why Category 2">
          <ul className="flex flex-col gap-2 text-[12.5px]">
            <li>
              <b className="text-ice">Narrowest, most verifiable problem.</b> Fearless draft means series state is
              cumulative. A BO3 spreadsheet loses track of consumed champions; that is a concrete, checkable failure the
              demo can show in 20 seconds.
            </li>
            <li>
              <b className="text-ice">Both blueprints in one product.</b> The submission specifics allow an automated macro
              scouting tool <i>or</i> a modular draft organizer. Doing both, joined by one data model, is what makes the
              entry feel like a platform instead of a form.
            </li>
            <li>
              <b className="text-ice">Real audience on the judging panel.</b> Cloud9&apos;s LoL Head Coach and Assistant GM
              are judging. A tool that reads like a coaching workflow scores on Potential Impact in a way a fan game cannot.
            </li>
            <li>
              <b className="text-ice">Low IP risk, no engine needed.</b> Category 3 invites a Unity/Rider build (long
              iteration loop) and Riot-asset policy review. Category 2 uses reference data plus original analysis.
            </li>
          </ul>
        </Panel>

        <Panel className="xl:col-span-6" title="Rubric → feature mapping">
          <table className="w-full text-[12.5px]">
            <tbody>
              {[
                ["Technological Implementation", "Drizzle/Postgres event log + a pure rules engine used for server-side validation (illegal fearless picks return 409), Next.js route handlers, TypeScript throughout."],
                ["Design", "One coherent product: overview → dossier → live board → export. Dense esports-ops aesthetic, no lorem, every panel sourced from the DB."],
                ["Potential Impact", "Cuts pre-match prep from hours to minutes; usable mid-series on a laptop in the booth; export is the artefact staff already share."],
                ["Quality of the Idea", "Pool-collapse prediction and fearless branch risk are not in any public LoL tool; the model exposes its drivers instead of a fake ML black box."],
                ["Presentation", "≤3 min video script written against the UI, plus this docs route as the online case study."],
              ].map(([a, b]) => (
                <tr key={a} className="border-b border-edge/60 last:border-0">
                  <td className="w-44 py-2 align-top font-bold text-ice">{a}</td>
                  <td className="py-2 text-mute">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel className="xl:col-span-7" title="14-day delivery plan">
          <ol className="flex flex-col gap-1.5 text-[12.5px]">
            {[
              "D1–2 · Rules research (fearless ban/pick sequences per region), data model, repo skeleton, license, JetBrains IDE + Air/Junie setup.",
              "D3–4 · Champion catalogue + tactical taxonomy, deterministic fixture generator, seed pipeline, /api/health green.",
              "D5–6 · Draft engine: turn generator, fearless locks, server-side validation, undo/reset, series snapshot API.",
              "D7–8 · Draft Studio UI: ladder, pool board, clock, role slots, auto-turn assistant, keyboard flow.",
              "D9 · Insights engine: tendencies, ban priority, pool depth, call-out rules, counter heuristics, dossier pages.",
              "D10 · Plan cards, series ruleset (bans/swap/format), export JSON/CSV/print sheet.",
              "D11 · GRID import adapter (or documented import contract), error states, empty states, responsive pass.",
              "D12 · Polish: a11y contrast, loading skeletons, README architecture diagram, .junie/.air evidence committed.",
              "D13 · 3-minute demo video, screenshot pack, methodology write-up, AI workflow story, Devpost draft.",
              "D14 · Buffer day: judge-perspective dry run, bug fixes, submit early (deadline 12 Jan 2027, 11:00 PT).",
            ].map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="tick w-12 shrink-0 text-mute">step {i + 1}</span>
                <span className="text-mute">{s}</span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel className="xl:col-span-5" title="Honest pros / cons">
          <div className="text-[12.5px]">
            <div className="eyebrow mb-1">Pros</div>
            <ul className="mb-3 list-disc pl-4 text-mute">
              <li>Solves a rule the target audience changed recently — high recency, low tooling coverage.</li>
              <li>Engine is testable and demonstrably correct on screen (illegal actions get rejected live).</li>
              <li>Works with zero external API keys → no demo-day rate-limit or auth failure.</li>
              <li>GRID adapter keeps the &quot;official data&quot; box tickable without blocking the build.</li>
            </ul>
            <div className="eyebrow mb-1">Cons / risks</div>
            <ul className="list-disc pl-4 text-mute">
              <li>Synthetic scouting data until the GRID import lands — mitigated by labeling every fixture as sampled data.</li>
              <li>Rules differ per region/event; solved by making ban counts, swap and fearless toggles configurable, not hardcoded.</li>
              <li>The win-probability model is a heuristic; presented as drivers + confidence, never as ground truth.</li>
              <li>Champion art loads from the public Data Dragon CDN with an initials fallback, so the UI still works offline.</li>
            </ul>
          </div>
        </Panel>

        <Panel className="xl:col-span-12" title="What is already built vs what remains">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="eyebrow mb-2">MVP complete</div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Postgres schema (8 tables)",
                  "Deterministic seed + fixtures",
                  "Fearless turn generator",
                  "Server-side legality validation",
                  "Undo / reset / result log",
                  "Live draft ladder + clock",
                  "Champion pool board + filters",
                  "Pool-collapse alerts",
                  "Draft strength model + drivers",
                  "Ranked pick & ban assistant",
                  "Opponent dossier + call-outs",
                  "Counter suggestions",
                  "Per-game plan cards",
                  "Series ruleset (bans/swap/format)",
                  "JSON / CSV / print export",
                  "Series simulator",
                  "26-test engine suite (Vitest)",
                  "Docs route + rubric map",
                ].map((x) => (
                  <Chip key={x} tone="mint">✓ {x}</Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="eyebrow mb-2">Remaining (in order)</div>
              <ol className="list-decimal pl-4 text-[12.5px] text-mute">
                <li>GRID loader: map official VALORANT/LoL feeds into <code className="text-ice">matches</code> + <code className="text-ice">draft_events</code>.</li>
                <li>Real opponent roster names + current patch pool import.</li>
                <li>Model calibration against our own game log (fit coefficients, report Brier score).</li>
                <li>Multi-user / read-only booth view + live broadcast overlay mode.</li>
                <li>PnL-style post-series review: &quot;what did the fearless lock cost us&quot;.</li>
                <li>Accessibility pass, mobile coach view, API integration tests against a test database.</li>
                <li>Submission pack: repo cleanup, 3-min video, methodology, AI story, screenshots.</li>
              </ol>
              <p className="mt-3 text-[12.5px]">
                Full step-by-step version lives in <code className="text-ice">docs/CHECKLIST.md</code>.
              </p>
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-12" title="JetBrains / AI workflow (bonus-prize angle)">
          <div className="grid grid-cols-1 gap-3 text-[12.5px] md:grid-cols-3">
            <div className="rounded-lg border border-edge bg-panel2/40 p-3">
              <b className="text-ice">WebStorm</b>
              <p className="mt-1 text-mute">Primary IDE: typed Drizzle schema refactors, the pure rules engine under test, and the React/Next component graph with real rename/type safety instead of grep.</p>
            </div>
            <div className="rounded-lg border border-edge bg-panel2/40 p-3">
              <b className="text-ice">DataGrip</b>
              <p className="mt-1 text-mute">Inspecting the event log vs derived series state, and validating the aggregate queries behind the dossier (ban rate per game, pool depth per role).</p>
            </div>
            <div className="rounded-lg border border-edge bg-panel2/40 p-3">
              <b className="text-ice">JetBrains Air + Junie</b>
              <p className="mt-1 text-mute">Air for the spec → tasks → review loop; Junie for the boilerplate-heavy layers (schema, route handlers, fixture generator) with human review on every rules-engine change, because that logic must be provably right.</p>
            </div>
          </div>
        </Panel>

        <Panel className="xl:col-span-12" title="Verdict">
          <p className="text-[13px]">
            <b className="text-mint">Conclusion:</b> the winnable entry is not a bigger dashboard — it is the one tool whose
            core logic could not live in a spreadsheet. Fearless draft turns a series into three different games, and
            DraftVault is built around exactly that: an append-only draft log, a deterministic rules engine that refuses
            illegal states, pool-collapse prediction, and a printed scouting sheet. Everything else (dossier, call-outs,
            counters, export) hangs off the same data model, so the demo tells one coherent story instead of five
            features. Ship the GRID import plus the video, and this is a credible Category 2 winner rather than an
            honorable-mention dashboard.
          </p>
          <div className="mt-3 flex gap-2">
            <Link href="/scouting" className="rounded-md border border-edge px-3 py-1.5 text-[12px] text-mute hover:text-white">Open scouting →</Link>
            <Link href="/" className="rounded-md bg-ice px-3 py-1.5 text-[12px] font-bold text-void hover:brightness-110">Back to boards →</Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
