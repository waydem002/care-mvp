import Link from "next/link";
import { buildDayPlan } from "@/lib/dayplan";
import { getWeekStart, getWeekDates, toDateKey } from "@/lib/calendar";
import DayBoard from "@/components/DayBoard";
import { getTimeWindows } from "@/lib/queries";
import { toWindowMap } from "@/lib/windows";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function DayBoardPage({ searchParams }: { searchParams: { date?: string } }) {
  const dateKey = searchParams.date ?? toDateKey(new Date());
  const weekDates = getWeekDates(getWeekStart(new Date(dateKey + "T00:00:00")));
  const plan = await buildDayPlan(dateKey);
  const windows = toWindowMap(await getTimeWindows());
  const heading = new Date(dateKey + "T00:00:00").toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Day board — {heading}</h1>
          <p className="mt-1 text-sm text-muted">
            Drag a client from the list onto a carer, or a visit from one carer to another. The client list comes from the client weekly list, and a client disappears from it once all their visits are assigned.
          </p>
        </div>
        <Link href={`/tours?week=${toDateKey(weekDates[0])}`} className="rounded-md border border-border px-3 py-2 text-sm text-ink hover:bg-paper">← Tours</Link>
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {weekDates.map((d, i) => {
          const k = toDateKey(d);
          return (
            <Link
              key={k}
              href={`/tours/day?date=${k}`}
              className={`rounded-md border px-3 py-1.5 text-sm ${k === dateKey ? "border-brand bg-brand text-white" : "border-border text-ink hover:bg-paper"}`}
            >
              {dayNames[i]} {d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}
            </Link>
          );
        })}
      </div>

      {plan.scheduleMissing && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-ink">
          The client weekly list is not set up yet, so the list of clients to assign is empty.
        </div>
      )}

      <DayBoard dateKey={dateKey} columns={plan.columns} pool={plan.pool} notDue={plan.notDue} specials={plan.specials} windows={windows} />
    </div>
  );
}
