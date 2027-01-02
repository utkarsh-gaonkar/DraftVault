import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const jetBrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "DraftVault — Fearless Series Intelligence",
  description:
    "Cloud9 x JetBrains hackathon entry: fearless-aware League of Legends draft organizer, macro scouting dossier and live series state.",
};

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/scouting", label: "Scouting" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} ${jetBrainsMono.variable}`}>
      <body>
        <div className="min-h-screen">
          <header className="no-print sticky top-0 z-40 border-b border-edge/80 bg-void/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
              <Link href="/" className="flex shrink-0 items-center gap-2.5">
                <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
                  <path d="M16 2 29 9v14L16 30 3 23V9z" fill="none" stroke="#E4E4E7" strokeWidth="1.6" />
                  <path d="M16 8.5 23 12.5v7L16 23.5 9 19.5v-7z" fill="#C8A96A" opacity="0.16" />
                  <path d="M9 12.5h14M16 8.5v15" stroke="#C8A96A" strokeWidth="1.4" />
                </svg>
                <div className="leading-tight">
                  <div className="text-[15px] font-bold tracking-[0.2em]">DRAFTVAULT</div>
                  <div className="eyebrow hidden sm:block">Fearless Series Intelligence</div>
                </div>
              </Link>
              <nav aria-label="Main navigation" className="order-3 flex w-full items-center justify-center gap-1 border-t border-edge/70 pt-2 text-xs sm:text-sm md:order-none md:ml-auto md:w-auto md:justify-start md:border-0 md:pt-0">
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className="rounded-md px-3 py-1.5 text-mute transition hover:bg-panel2 hover:text-white sm:px-3.5"
                  >
                    {n.label}
                  </Link>
                ))}
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">{children}</main>
          <footer className="no-print border-t border-edge/70 px-5 py-4 text-[11px] text-zinc-500">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
              <span>Synthetic scouting data · Not affiliated with Riot Games</span>
              <Link href="/docs" className="transition hover:text-zinc-300">Docs &amp; plan</Link>
            </div>
          </footer>
        </div>
        <SpeedInsights />
      </body>
    </html>
  );
}
