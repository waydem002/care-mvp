import { getVisitsForWeek, getStaffMembers, getPatients, getTourDayStatusForWeek, getAbsences, getClientSchedule, getScheduleSkips, getRecentVisits } from "@/lib/queries";
import { computeDue, isoWeekday, dueInWeek } from "@/lib/schedule";
import { getWeekStart, toDateKey } from "@/lib/calendar";
import type { Visit } from "@/lib/types";

export type UsualVisit = { start: string | null; end: string | null; tags: string[]; services: string[]; staffId: string; staffName: string };

export type PoolItem = {
  patientId: string;
  name: string;
  kind: "care" | "cleaning";
  required: number;
  assigned: number;
  remaining: number;
  usual: UsualVisit | null;
};

export type Column = {
  id: string;
  name: string;
  type: "care" | "cleaning";
  statuses: string[];
  off: boolean;
  visits: Visit[];
};

export type SpecialEntry = { patientId: string; name: string; entryType: "pause" | "office" | "evening" };

export type DayPlan = { dateKey: string; weekStartKey: string; columns: Column[]; pool: PoolItem[]; notDue: PoolItem[]; specials: SpecialEntry[]; scheduleMissing: boolean };

const statusLabels: Record<string, string> = { frei: "FREI", fd: "FD", sd: "SD", abenddienst: "Abend", buerodienst: "Büro", urlaub: "Urlaub", krank: "Krank", beratung: "Beratung", teambesprechung: "Teambesprechung" };
const absenceLabels: Record<string, string> = { urlaub: "Urlaub", krank: "Krank", frei: "FREI", sonstiges: "abwesend" };

export async function buildDayPlan(dateKey: string): Promise<DayPlan> {
  const weekStartKey = toDateKey(getWeekStart(new Date(dateKey + "T00:00:00")));
  const [visits, staff, patients, statuses, absences, schedule, skips, recent] = await Promise.all([
    getVisitsForWeek(dateKey, dateKey),
    getStaffMembers(),
    getPatients(),
    getTourDayStatusForWeek(dateKey, dateKey),
    getAbsences(dateKey, dateKey),
    getClientSchedule(),
    getScheduleSkips(weekStartKey),
    getRecentVisits(dateKey),
  ]);

  const names = new Map(patients.map((p) => [p.id, p.full_name]));
  const cleaningIds = new Set(staff.filter((x) => x.staff_type === "cleaning").map((x) => x.id));
  const due = computeDue([dateKey], schedule.rows, visits, skips, names, cleaningIds)[dateKey] ?? [];

  const wd = isoWeekday(dateKey);
  const usualFor = (patientId: string, kind: "care" | "cleaning"): UsualVisit | null => {
    const v = recent.find(
      (r) => r.patient_id === patientId && isoWeekday(r.visit_date) === wd && (kind === "cleaning") === !!r.tags?.includes("reinigung") && !r.tags?.includes("kkh") && !r.tags?.includes("abend")
    );
    if (!v) return null;
    return {
      start: v.scheduled_time?.slice(0, 5) ?? null,
      end: v.end_time?.slice(0, 5) ?? null,
      tags: v.tags ?? [],
      services: v.services ?? [],
      staffId: v.staff_member_id,
      staffName: v.staff_name ?? "",
    };
  };

  const pool: PoolItem[] = due
    .filter((d) => !d.skipped && patients.find((p) => p.id === d.patientId)?.active !== false && (patients.find((p) => p.id === d.patientId)?.entry_type ?? "client") === "client")
    .map((d) => ({
      patientId: d.patientId,
      name: d.name,
      kind: d.kind,
      required: d.required,
      assigned: d.assigned,
      remaining: Math.max(d.required - d.assigned, 0),
      usual: usualFor(d.patientId, d.kind),
    }));

  // Cleaning clients who have this weekday on their list but are not due in this week (every-2-weeks rhythm).
  const cleaningDoneToday = new Set(
    visits.filter((v) => v.tags?.includes("reinigung") || cleaningIds.has(v.staff_member_id)).map((v) => v.patient_id)
  );
  const notDue: PoolItem[] = schedule.rows
    .filter((r) => r.kind === "cleaning" && r.weekday === wd && !dueInWeek(dateKey, r.interval_weeks ?? 1, r.anchor_week ?? null))
    .filter((r) => patients.find((p) => p.id === r.patient_id)?.active !== false && !cleaningDoneToday.has(r.patient_id) && !skips.includes(r.patient_id))
    .map((r) => ({
      patientId: r.patient_id,
      name: names.get(r.patient_id) ?? "—",
      kind: "cleaning" as const,
      required: 1,
      assigned: 0,
      remaining: 1,
      usual: usualFor(r.patient_id, "cleaning"),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));

  const columns: Column[] = staff
    .filter((s) => s.active)
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "de"))
    .map((s) => {
      const mine = statuses.filter((x) => x.staff_member_id === s.id);
      const ab = absences.find((a) => a.staff_member_id === s.id && a.start_date <= dateKey && a.end_date >= dateKey);
      const labels = mine.map((x) => statusLabels[x.status] ?? x.status);
      if (ab) labels.push(absenceLabels[ab.absence_type] ?? "abwesend");
      return {
        id: s.id,
        name: s.full_name,
        type: s.staff_type,
        statuses: labels,
        off: mine.some((x) => x.status === "frei" || x.status === "urlaub" || x.status === "krank") || !!ab,
        visits: visits.filter((v) => v.staff_member_id === s.id).sort((a, b) => a.sequence_order - b.sequence_order),
      };
    });

  // Carers who are off that day (FREI, holiday, sick) go to the far right.
  columns.sort(
    (a, b) =>
      Number(a.off) - Number(b.off) ||
      (a.type === b.type ? 0 : a.type === "care" ? -1 : 1) ||
      a.name.localeCompare(b.name, "de")
  );

  const specials: SpecialEntry[] = patients
    .filter((p) => p.active && p.entry_type && p.entry_type !== "client")
    .map((p) => ({ patientId: p.id, name: p.full_name, entryType: p.entry_type as "pause" | "office" | "evening" }));

  return { dateKey, weekStartKey, columns, pool, notDue, specials, scheduleMissing: schedule.tableMissing };
}
