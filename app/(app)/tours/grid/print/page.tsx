import Link from "next/link";
import { getStaffMembers, getTourDayStatusForWeek, getAbsences } from "@/lib/queries";
import { getWeekStart, getWeekDates, toDateKey } from "@/lib/calendar";
import PrintButton from "@/components/PrintButton";

const dayNames = ["MON", "DIE", "MIT", "DON", "FRI", "SAT", "SON"];
const letters = ["M", "D", "M", "D", "F", "S", "S"];

const long: Record<string, string> = {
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
const short: Record<string, string> = { frei: "F", fd: "FD", sd: "SD", abenddienst: "A", buerodienst: "B", urlaub: "U", krank: "K", beratung: "Be", teambesprechung: "T" };
const absenceLong: Record<string, string> = { urlaub: "Urlaub", krank: "Krank", frei: "FREI", sonstiges: "abwesend" };
const absenceShort: Record<string, string> = { urlaub: "U", krank: "K", frei: "F", sonstiges: "a" };

function tone(label: string): string {
  if (label === "FREI" || label === "F") return "bg-red-100";
  if (label === "Urlaub" || label === "U" || label === "abwesend" || label === "a") return "bg-amber-100";
  if (label === "Krank" || label === "K") return "bg-rose-200";
  return "bg-gray-100";
}

export default async function WhoWorksPrintPage({ searchParams }: { searchParams: { week?: string; month?: string } }) {
  const isMonth = !!searchParams.month;
  let keys: string[];
  let title: string;
  let dows: number[];

  if (isMonth) {
    const [y, m] = searchParams.month!.split("-").map(Number);
    const n = new Date(y, m, 0).getDate();
    keys = Array.from({ length: n }, (_, i) => `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`);
    dows = keys.map((_, i) => (new Date(y, m - 1, i + 1).getDay() + 6) % 7);
    title = `Monatsplan ${new Date(y, m - 1, 1).toLocaleDateString("de-DE", { month: "long", year: "numeric" })}`;
  } else {
    const weekDates = getWeekDates(getWeekStart(searchParams.week ? new Date(searchParams.week) : new Date()));
    keys = weekDates.map((d) => toDateKey(d));
    dows = [0, 1, 2, 3, 4, 5, 6];
    title = `Wochenplan ${weekDates[0].toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}–${weekDates[6].toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
  }

  const [staff, statuses, absences] = await Promise.all([
    getStaffMembers(),
    getTourDayStatusForWeek(keys[0], keys[keys.length - 1]),
    getAbsences(keys[0], keys[keys.length - 1]),
  ]);
  const rows = staff.filter((s) => s.active).sort((a, b) => a.full_name.localeCompare(b.full_name, "de"));
  const backHref = isMonth ? `/tours/grid/month?month=${searchParams.month}` : `/tours/grid?week=${keys[0]}`;

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: "@media print { @page { size: A4 landscape; margin: 8mm; } }" }} />
      <div className="print-hide mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-ink">Print / PDF — {title}</h1>
        <div className="flex gap-2">
          <Link href={backHref} className="rounded-md border border-border px-3 py-2 text-sm text-ink hover:bg-paper">← Back</Link>
          <PrintButton />
        </div>
      </div>

      <section className="bg-white">
        <h2 className="mb-2 text-2xl font-bold">{title}</h2>
        <table className="w-full table-fixed border-collapse border border-black text-center">
          <thead>
            <tr className="bg-gray-100">
              <th className={`border border-black px-2 py-1 text-left ${isMonth ? "w-24 text-xs" : "w-32 text-sm"}`}>Mitarbeiter</th>
              {keys.map((k, i) => (
                <th key={k} className={`border border-black py-1 ${dows[i] >= 5 ? "bg-gray-200" : ""} ${isMonth ? "text-[10px]" : "text-sm"}`}>
                  {isMonth ? (
                    <>
                      <div>{Number(k.slice(8))}</div>
                      <div className="font-normal">{letters[dows[i]]}</div>
                    </>
                  ) : (
                    <>
                      {dayNames[i]}
                      <div className="text-[11px] font-normal">{k.slice(8)}.{k.slice(5, 7)}.</div>
                    </>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td className={`border border-black px-2 py-1.5 text-left font-semibold ${isMonth ? "text-xs" : "text-sm"}`}>{s.full_name}</td>
                {keys.map((k, i) => {
                  const labels: string[] = statuses
                    .filter((x) => x.staff_member_id === s.id && x.status_date === k)
                    .map((x) => (isMonth ? short[x.status] : long[x.status]) ?? x.status);
                  const ab = absences.find((a) => a.staff_member_id === s.id && a.start_date <= k && a.end_date >= k);
                  if (ab) labels.push(isMonth ? absenceShort[ab.absence_type] : absenceLong[ab.absence_type]);
                  return (
                    <td key={k} className={`border border-black p-0.5 align-middle ${dows[i] >= 5 ? "bg-gray-50" : ""} ${isMonth ? "text-[10px] leading-tight" : "text-[13px] leading-snug"}`}>
                      {labels.map((l, j) => (
                        <div key={j} className={`font-bold ${tone(l)}`}>{l}</div>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[11px] text-gray-700">
          {isMonth
            ? "F = FREI, U = Urlaub, K = Krank, FD / SD = Früh- / Spätdienst, A = Abenddienst, B = Bürodienst, Be = Beratung, T = Teambesprechung. Leer = arbeitet nach Tourenplan."
            : "Leer = arbeitet nach Tourenplan. FD = Frühdienst, SD = Spätdienst."}
        </p>
        <p className="mt-0.5 text-[11px] text-gray-600">Erstellt von PDL/Stellv. PDL</p>
      </section>
    </div>
  );
}
