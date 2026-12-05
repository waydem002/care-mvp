"use client";

import { useTransition } from "react";
import { setDayStatus } from "@/lib/actions";

type Status = "frei" | "fd" | "sd" | "abenddienst" | "buerodienst" | "urlaub" | "krank" | "beratung" | "teambesprechung";

const labels: Record<Status, string> = {
  frei: "FREI",
  fd: "FD",
  sd: "SD",
  abenddienst: "Abend",
  buerodienst: "Büro",
  urlaub: "Urlaub",
  krank: "Krank",
  beratung: "Beratung",
  teambesprechung: "Team",
};

const short: Record<Status, string> = { frei: "F", fd: "FD", sd: "SD", abenddienst: "A", buerodienst: "B", urlaub: "U", krank: "K", beratung: "Be", teambesprechung: "T" };

const colours: Record<Status, string> = {
  frei: "bg-red-100 text-red-800",
  fd: "bg-sky-100 text-sky-800",
  sd: "bg-violet-100 text-violet-800",
  abenddienst: "bg-indigo-100 text-indigo-800",
  buerodienst: "bg-gray-200 text-gray-800",
  urlaub: "bg-amber-100 text-amber-800",
  krank: "bg-rose-200 text-rose-900",
  beratung: "bg-teal-100 text-teal-800",
  teambesprechung: "bg-fuchsia-100 text-fuchsia-800",
};

export default function GridCell({
  staffId,
  dateKey,
  active,
  absence,
  visitCount,
  compact = false,
  alignRight = false,
}: {
  compact?: boolean;
  alignRight?: boolean;
  staffId: string;
  dateKey: string;
  active: Status[];
  absence: string | null; // "Urlaub" / "krank" … from the Absences page
  visitCount: number;
}) {
  const [isPending, startTransition] = useTransition();
  const all: Status[] = ["frei", "urlaub", "krank", "fd", "sd", "abenddienst", "buerodienst", "beratung", "teambesprechung"];

  return (
    <details className="group relative">
      <summary
        className={`flex cursor-pointer list-none flex-wrap content-start gap-0.5 rounded-md border border-border bg-surface hover:bg-paper ${
          compact ? "min-h-[30px] p-0.5" : "min-h-[44px] gap-1 p-1.5"
        }`}
      >
        {active.map((s) => (
          <span key={s} className={`rounded font-semibold ${compact ? "px-1 text-[10px]" : "px-1.5 py-0.5 text-[11px]"} ${colours[s]}`}>
            {compact ? short[s] : labels[s]}
          </span>
        ))}
        {absence && (
          <span className={`rounded bg-amber-100 font-semibold text-amber-800 ${compact ? "px-1 text-[10px]" : "px-1.5 py-0.5 text-[11px]"}`}>
            {compact ? absence.slice(0, 1) : absence}
          </span>
        )}
        {active.length === 0 && !absence && !compact && (
          <span className="text-[11px] text-muted">{visitCount > 0 ? `${visitCount} visits` : "—"}</span>
        )}
      </summary>
      <div className={`absolute top-full z-20 mt-1 w-40 space-y-1 rounded-md border border-border bg-surface p-2 shadow-md ${alignRight ? "right-0" : "left-0"}`}>
        {all.map((s) => {
          const on = active.includes(s);
          return (
            <button
              key={s}
              type="button"
              disabled={isPending}
              onClick={() => startTransition(() => setDayStatus(staffId, dateKey, s, !on))}
              className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs font-medium disabled:opacity-60 ${
                on ? colours[s] : "bg-paper text-ink hover:bg-gray-100"
              }`}
            >
              {labels[s]}
              <span>{on ? "✓" : ""}</span>
            </button>
          );
        })}
      </div>
    </details>
  );
}
