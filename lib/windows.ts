import type { TimeWindow, Visit } from "@/lib/types";

export type WindowMap = Record<string, { label: string; from: string; to: string }[]>;

export function toWindowMap(list: TimeWindow[]): WindowMap {
  const out: WindowMap = {};
  for (const w of list) (out[w.patient_id] ??= []).push({ label: w.label, from: w.from_time, to: w.to_time });
  return out;
}

export function describeWindows(ws: WindowMap[string] | undefined): string {
  if (!ws || ws.length === 0) return "";
  return ws.map((w) => (w.from === w.to ? w.from : `${w.from}–${w.to}`)).join(" · ");
}

// null = client has no time windows; true = visit start is inside one; false = outside all of them
export function windowOk(visit: Pick<Visit, "patient_id" | "scheduled_time">, map: WindowMap): boolean | null {
  const ws = map[visit.patient_id];
  if (!ws || ws.length === 0) return null;
  const t = visit.scheduled_time?.slice(0, 5);
  if (!t) return false;
  return ws.some((w) => t >= w.from && t <= w.to);
}
