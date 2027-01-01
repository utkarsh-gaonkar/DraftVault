"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { CHAMPION_BY_ID } from "@/data/catalog";
import type { Role } from "@/db/schema";

/** Pin a known-published Data Dragon version so tiles never 404 on a bad lookup. */
const DD_VERSION = "14.24.1";
const artUrl = (id: string) => `https://ddragon.leagueoflegends.com/cdn/${DD_VERSION}/img/champion/${id}.png`;

export function Panel({
  title,
  right,
  children,
  className = "",
  pad = true,
}: {
  title?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return (
    <section className={`panel ${className}`}>
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 border-b border-edge px-4 py-2.5">
          <div className="eyebrow font-semibold">{title}</div>
          {right}
        </header>
      )}
      <div className={pad ? "p-4" : ""}>{children}</div>
    </section>
  );
}

export function Chip({
  children,
  tone = "neutral",
  title,
}: {
  children: ReactNode;
  tone?: "neutral" | "ice" | "mint" | "amber" | "rose" | "violet";
  title?: string;
}) {
  const map: Record<string, string> = {
    neutral: "border-edge bg-panel2 text-mute",
    ice: "border-ice/40 bg-ice/10 text-ice",
    mint: "border-mint/40 bg-mint/10 text-mint",
    amber: "border-amber/40 bg-amber/10 text-amber",
    rose: "border-rose/40 bg-rose/10 text-rose",
    violet: "border-violet/40 bg-violet/10 text-violet",
  };
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold tracking-wide uppercase ${map[tone]}`}
    >
      {children}
    </span>
  );
}

const ROLE_COLOR: Record<Role, string> = {
  TOP: "#a1a1aa",
  JGL: "#a1a1aa",
  MID: "#a1a1aa",
  BOT: "#a1a1aa",
  SUP: "#a1a1aa",
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className="inline-flex h-4 min-w-[26px] items-center justify-center rounded text-[9.5px] font-bold tracking-wider"
      style={{ background: `${ROLE_COLOR[role]}22`, color: ROLE_COLOR[role] }}
    >
      {role}
    </span>
  );
}

export function GradeBadge({ grade }: { grade: string }) {
  const tone = grade === "S" ? "text-mint border-mint/40 bg-mint/10" : grade === "A" ? "text-ice border-ice/40 bg-ice/10" : grade === "B" ? "text-amber border-amber/40 bg-amber/10" : "text-mute border-edge bg-panel2";
  return <span className={`inline-flex h-4 w-4 items-center justify-center rounded text-[10px] font-bold ${tone}`}>{grade}</span>;
}

export function Meter({
  value,
  tone = "#4cc2ff",
  label,
  hint,
}: {
  value: number;
  tone?: string;
  label?: ReactNode;
  hint?: string;
}) {
  return (
    <div title={hint}>
      {label && <div className="mb-1 flex items-baseline justify-between text-[11px] text-mute">{label}</div>}
      <div className="bar">
        <i style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: tone }} />
      </div>
    </div>
  );
}

export function ChampTile({
  id,
  size = 40,
  dim = false,
  strike = false,
  onClick,
  badge,
  footer,
  ring,
  title,
}: {
  id: string;
  size?: number;
  dim?: boolean;
  strike?: boolean;
  onClick?: () => void;
  badge?: ReactNode;
  footer?: ReactNode;
  ring?: string;
  title?: string;
}) {
  const [broken, setBroken] = useState(false);
  const c = CHAMPION_BY_ID.get(id);
  const label = c?.name ?? id;
  const className = `tile ${dim ? "tile-off" : ""} ${strike ? "tile-strike" : ""} flex flex-col items-center`;
  const content = (
    <>
      <span className="relative block" style={{ width: size, height: size }}>
        {!broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={artUrl(id)}
            alt={label}
            loading="lazy"
            onError={() => setBroken(true)}
            className="h-full w-full object-cover"
            style={{ opacity: dim ? 0.6 : 1 }}
          />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center text-[13px] font-bold text-white/85"
            style={{ background: `linear-gradient(140deg,#27272a,#111114)` }}
          >
            {label.slice(0, 2).toUpperCase()}
          </span>
        )}
        {badge && <span className="absolute top-0 right-0">{badge}</span>}
      </span>
      {footer ?? <span className="w-full truncate bg-black/45 px-1 py-0.5 text-center text-[9px] text-mute">{label}</span>}
    </>
  );
  if (onClick) {
    return (
      <button
        type="button"
        title={title ?? label}
        aria-label={title ?? label}
        onClick={onClick}
        className={className}
        style={{ width: size, borderColor: ring ?? undefined }}
      >
        {content}
      </button>
    );
  }
  return (
    <span
      role="img"
      title={title ?? label}
      aria-label={title ?? label}
      className={className}
      style={{ width: size, borderColor: ring ?? undefined }}
    >
      {content}
    </span>
  );
}

export function KV({ k, v, tone }: { k: string; v: ReactNode; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-edge/60 py-1.5 last:border-0">
      <span className="text-[11px] text-mute">{k}</span>
      <span className={`tick text-[13px] font-semibold ${tone ?? "text-white"}`}>{v}</span>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-edge2 p-6 text-center text-[12px] text-mute">{children}</div>;
}

export function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 text-[12px] font-semibold transition ${
        active ? "bg-ice/15 text-ice ring-1 ring-ice/40" : "text-mute hover:bg-panel2 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}
