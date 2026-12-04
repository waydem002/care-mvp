import type { Visit } from "@/lib/types";
import { OFFICIAL_PAUSE_MINUTES, isSpecial } from "@/lib/special";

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
  const clientVisits = visits.filter((v) => !isSpecial(v.patient_entry_type));
  const total = clientVisits.reduce((n, v) => n + visitMinutes(v), 0);
  const starts = visits.map((v) => v.scheduled_time?.slice(0, 5)).filter(Boolean) as string[];
  const ends = visits.map((v) => (v.end_time ?? v.scheduled_time)?.slice(0, 5)).filter(Boolean) as string[];
  starts.sort();
  ends.sort();
  const first = starts[0] ?? null;
  const last = ends[ends.length - 1] ?? null;
  const fm = toMin(first);
  const lm = toMin(last);
  const span = fm !== null && lm !== null && lm > fm ? lm - fm : 0;
  // Break rule: 30 minutes are the official break and already part of the day;
  // only break time beyond 30 minutes is taken off the working time.
  const pause = visits.filter((v) => v.patient_entry_type === "pause").reduce((n, v) => n + visitMinutes(v), 0);
  const deducted = Math.max(0, pause - OFFICIAL_PAUSE_MINUTES);
  const net = Math.max(0, span - deducted);
  return { count: clientVisits.length, total, span, pause, deducted, net, first, last };
}
