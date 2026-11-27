import type { Visit } from "@/lib/types";

function toMin(t: string | null): number | null {
  if (!t) return null;
  const [h, m] = t.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

// Minutes of one visit: the stored duration, otherwise end minus start.
export function visitMinutes(v: Pick<Visit, "duration_minutes" | "scheduled_time" | "end_time">): number {
  if (v.duration_minutes) return v.duration_minutes;
  const s = toMin(v.scheduled_time);
  const e = toMin(v.end_time);
  return s !== null && e !== null && e > s ? e - s : 0;
}

export function formatMinutes(total: number): string {
  if (total <= 0) return "0 min";
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`;
}

export function daySummary(visits: Visit[]) {
  const total = visits.reduce((n, v) => n + visitMinutes(v), 0);
  const starts = visits.map((v) => v.scheduled_time?.slice(0, 5)).filter(Boolean) as string[];
  const ends = visits.map((v) => (v.end_time ?? v.scheduled_time)?.slice(0, 5)).filter(Boolean) as string[];
  starts.sort();
  ends.sort();
  const first = starts[0] ?? null;
  const last = ends[ends.length - 1] ?? null;
  const fm = toMin(first);
  const lm = toMin(last);
  // Working time = from the first start to the last end of the day; `total` is the sum of the visits only.
  const span = fm !== null && lm !== null && lm > fm ? lm - fm : 0;
  return { count: visits.length, total, span, first, last };
}
