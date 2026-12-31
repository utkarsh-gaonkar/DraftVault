import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "DraftVault — Fearless Series Intelligence for Cloud9",
  description:
    "Cloud9 x JetBrains hackathon entry: fearless-aware League of Legends draft organizer, macro scouting dossier and live series state.",
};

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/scouting", label: "Scouting" },
  { href: "/docs", label: "Docs & Plan" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <header className="no-print sticky top-0 z-40 border-b border-edge/80 bg-void/85 backdrop-blur">
            <div className="mx-auto flex max-w-[1500px] items-center gap-5 px-5 py-3">
              <Link href="/" className="flex items-center gap-2.5">
                <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
                  <path d="M16 2 29 9v14L16 30 3 23V9z" fill="none" stroke="#4cc2ff" strokeWidth="1.6" />
                  <path d="M16 8.5 23 12.5v7L16 23.5 9 19.5v-7z" fill="#4cc2ff" opacity="0.22" />
                  <path d="M9 12.5h14M16 8.5v15" stroke="#79f2c4" strokeWidth="1.4" />
                </svg>
                <div className="leading-tight">
                  <div className="text-[15px] font-bold tracking-[0.2em]">DRAFTVAULT</div>
                  <div className="eyebrow">Fearless Series Intelligence</div>
                </div>
              </Link>
              <nav className="flex items-center gap-1 text-sm">
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className="rounded-md px-3 py-1.5 text-mute transition hover:bg-panel2 hover:text-white"
                  >
                    {n.label}
                  </Link>
                ))}
              </nav>
              <div className="ml-auto flex items-center gap-2">
                <span className="hidden rounded-md border border-edge bg-panel px-2.5 py-1 text-[11px] text-mute md:inline">
                  Cloud9 × JetBrains · Sky&apos;s The Limit 2026 · Category 2
                </span>
                <a
                  href="/api/health"
                  className="rounded-md border border-mint/30 bg-mint/10 px-2.5 py-1 text-[11px] text-mint"
                >
                  API live
                </a>
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-[1500px] px-5 py-6">{children}</main>
          <footer className="no-print border-t border-edge/70 px-5 py-6 text-[11px] text-mute">
            <div className="mx-auto max-w-[1500px]">
              DraftVault — hackathon prototype. Champion names/tiles are public game reference data via Riot Data Dragon
              (no Riot artwork is bundled); tactical ratings, rosters, opponents and match fixtures are original
              synthetic scouting data. Not affiliated with or endorsed by Riot Games or Cloud9.
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
