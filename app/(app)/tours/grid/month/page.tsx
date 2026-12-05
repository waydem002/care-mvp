import Link from "next/link";
import { getStaffMembers, getTourDayStatusForWeek, getAbsences } from "@/lib/queries";
import GridCell from "@/components/GridCell";

const letters = ["M", "D", "M", "D", "F", "S", "S"]; // Mon … Sun
const absenceLabels: Record<string, string> = { urlaub: "Urlaub", krank: "Krank", frei: "FREI", sonstiges: "abwesend" };

function key(y: number, m: number, d: number) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default async function MonthGridPage({ searchParams }: { searchParams: { month?: string } }) {
  const now = new Date();
  const [y, m] = (searchParams.month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`).split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = i + 1;
    const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = Monday
    return { d, key: key(y, m, d), dow };
  });

  const [staff, statuses, absences] = await Promise.all([
    getStaffMembers(),
    getTourDayStatusForWeek(days[0].key, days[days.length - 1].key),
    getAbsences(days[0].key, days[days.length - 1].key),
  ]);
  const rows = staff.filter((s) => s.active).sort((a, b) => a.full_name.localeCompare(b.full_name, "de"));

  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const title = new Date(y, m - 1, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" });
  const firstWeek = days[0].key;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Monthly plan — {title}</h1>
          <p className="mt-1 text-sm text-muted">
            F = FREI, U = Urlaub, K = Krank, FD / SD = early / late shift, A = evening duty, B = office duty, Be = Beratung, T = Teambesprechung. Longer holidays or sick leave can also be entered on the Absences page. Click a day to change it. Weekends are shaded.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/tours/grid/print?month=${y}-${String(m).padStart(2, "0")}`} className="rounded-md border border-border px-3 py-2 text-sm text-ink hover:bg-paper">Print / PDF</Link>
          <Link href={`/tours/grid?week=${firstWeek}`} className="rounded-md border border-border px-3 py-2 text-sm text-ink hover:bg-paper">Week view</Link>
          <Link href={`/tours/grid/month?month=${prev}`} className="rounded-md border border-border px-3 py-2 text-sm text-ink hover:bg-paper">← Prev month</Link>
          <Link href={`/tours/grid/month?month=${next}`} className="rounded-md border border-border px-3 py-2 text-sm text-ink hover:bg-paper">Next month →</Link>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="min-w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-paper text-muted">
              <th className="sticky left-0 z-10 w-28 bg-paper px-3 py-2 text-left font-medium">Staff</th>
              {days.map((d) => (
                <th key={d.key} className={`min-w-[34px] px-0.5 py-1.5 text-center font-medium ${d.dow >= 5 ? "bg-gray-100" : ""}`}>
                  <div>{d.d}</div>
                  <div className="text-[10px] font-normal">{letters[d.dow]}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-b border-border last:border-0 align-top">
                <td className="sticky left-0 z-10 bg-surface px-3 py-1.5 text-sm font-medium text-ink">{s.full_name}</td>
                {days.map((d) => {
                  const active = statuses.filter((x) => x.staff_member_id === s.id && x.status_date === d.key).map((x) => x.status);
                  const ab = absences.find((a) => a.staff_member_id === s.id && a.start_date <= d.key && a.end_date >= d.key);
                  return (
                    <td key={d.key} className={`px-0.5 py-0.5 ${d.dow >= 5 ? "bg-gray-50" : ""}`}>
                      <GridCell
                        staffId={s.id}
                        dateKey={d.key}
                        active={active}
                        absence={ab ? absenceLabels[ab.absence_type] : null}
                        visitCount={0}
                        compact
                        alignRight={d.d > daysInMonth / 2}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
