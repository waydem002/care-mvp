import Link from "next/link";
import { getVisitsForWeek, getTourDayStatusForWeek } from "@/lib/queries";
import { getWeekStart, getWeekDates, toDateKey } from "@/lib/calendar";
import PrintButton from "@/components/PrintButton";
import { daySummary, formatMinutes } from "@/lib/duration";
import { isSpecial, specialInfo } from "@/lib/special";
import type { Visit, TourDayStatus } from "@/lib/types";

const dayNames = ["MON", "DIE", "MIT", "DON", "FRI", "SAT", "SON"];

const tagLabels: Record<string, string> = {
  duschen: "Duschen",
  arzt: "Arzt",
  betreuung: "Betreuung",
  keine_tp: "keine TP",
  kkh: "KKH",
  peg: "PEG",
  termin: "Termin",
  therapie: "Therapie",
  einkaufen: "Einkaufen",
  mit_pflege: "mit Pflege",
  reinigung: "Reinigung",
};

// Short forms for the landscape sheet so a carer fits on one page.
const tagShort: Record<string, string> = {
  duschen: "Duschen",
  arzt: "Arzt",
  betreuung: "Betreuung",
  keine_tp: "keine TP",
  kkh: "KKH (Klinik)",
  peg: "PEG",
  termin: "Termin",
  therapie: "Therapie",
  einkaufen: "Einkaufen",
  mit_pflege: "+ Pflege",
  reinigung: "Reinigung",
};

const statusText: Record<string, string> = {
  frei: "FREI",
  fd: "FD",
  sd: "SD",
  abenddienst: "Abenddienst",
  buerodienst: "Bürodienst",
  urlaub: "Urlaub",
  krank: "Krank",
  beratung: "Beratung",
  teambesprechung: "Teambesprechung",
};

function hm(t: string | null): string {
  if (!t) return "";
  const [h, m] = t.slice(0, 5).split(":");
  return `${Number(h)}.${m}`;
}

function entryLabel(v: Visit): string {
  return isSpecial(v.patient_entry_type) ? specialInfo[v.patient_entry_type].label : v.patient_name ?? "";
}

function entryBox(v: Visit): string {
  return isSpecial(v.patient_entry_type) ? `border-2 font-bold ${specialInfo[v.patient_entry_type].box}` : "";
}

function timeText(v: Visit): string {
  if (!v.scheduled_time) return "";
  return `${hm(v.scheduled_time)}${v.end_time ? `-${hm(v.end_time)}` : ""}`;
}

function statusLine(list: TourDayStatus[]): string {
  return list
    .map((x) => `${statusText[x.status] ?? x.status}${x.status === "abenddienst" && x.companion_name ? ` (mit ${x.companion_name})` : ""}`)
    .join(" · ");
}

export default async function PrintToursPage({ searchParams }: { searchParams: { week?: string; layout?: string } }) {
  const layout = searchParams.layout === "week" ? "week" : "days";
  const referenceDate = searchParams.week ? new Date(searchParams.week) : new Date();
  const weekStart = getWeekStart(referenceDate);
  const weekDates = getWeekDates(weekStart);
  const startKey = toDateKey(weekDates[0]);
  const endKey = toDateKey(weekDates[6]);

  const [visits, statuses] = await Promise.all([
    getVisitsForWeek(startKey, endKey),
    getTourDayStatusForWeek(startKey, endKey),
  ]);

  // Every carer that has a visit or a day status in this week gets a sheet.
  const names = new Set<string>();
  visits.forEach((v) => names.add(v.staff_name ?? "Unknown"));
  statuses.forEach((s) => names.add(s.staff_name ?? "Unknown"));
  const carers = Array.from(names).sort((a, b) => a.localeCompare(b, "de"));

  const range = `${weekDates[0].toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}–${weekDates[6].toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
  const pageRule = `@page { size: A4 ${layout === "week" ? "landscape" : "portrait"}; margin: 8mm; }`;

  const toggle = (value: "days" | "week", label: string) => (
    <Link
      href={`/tours/print?week=${startKey}&layout=${value}`}
      className={`rounded-md border px-3 py-2 text-sm ${layout === value ? "border-brand bg-brand text-white" : "border-border text-ink hover:bg-paper"}`}
    >
      {label}
    </Link>
  );

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: `@media print { ${pageRule} }` }} />

      <div className="print-hide mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Print / PDF — week of {range}</h1>
          <p className="mt-1 text-sm text-muted">
            Choose a layout, click &quot;Download as PDF&quot; and pick &quot;Save as PDF&quot; as the printer. One carer per sheet.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {toggle("days", "Day by day (vertical)")}
          {toggle("week", "Week across (landscape)")}
          <Link href={`/tours?week=${startKey}`} className="rounded-md border border-border px-3 py-2 text-sm text-ink hover:bg-paper">
            ← Back to tours
          </Link>
          <PrintButton />
        </div>
      </div>

      {carers.length === 0 && <p className="text-sm text-muted">Nothing to print yet — plan the week on the Tours page first.</p>}

      {carers.map((carer) => {
        const mine = visits.filter((v) => (v.staff_name ?? "Unknown") === carer);
        const myStatus = statuses.filter((s) => (s.staff_name ?? "Unknown") === carer);
        const weekSpan = weekDates.reduce((n, day) => n + daySummary(mine.filter((v) => v.visit_date === toDateKey(day))).net, 0);

        const dayData = weekDates.map((day, i) => {
          const key = toDateKey(day);
          const dayVisits = mine.filter((v) => v.visit_date === key).sort((a, b) => a.sequence_order - b.sequence_order);
          return { day, i, key, dayVisits, dayStatus: myStatus.filter((s) => s.status_date === key), sum: daySummary(dayVisits) };
        });

        if (layout === "days") {
          return (
            <section key={carer} className="print-page mb-10 bg-white p-4 print:mb-0 print:p-0">
              <h2 className="mb-2 text-2xl font-bold">{carer} <span className="text-lg font-normal">{range}</span></h2>
              {dayData.map(({ day, i, key, dayVisits, dayStatus, sum }) => (
                <div key={key} className="mb-2 break-inside-avoid border border-black">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-black bg-gray-100 px-2 py-1 text-[14px] font-bold">
                    <span>
                      {dayNames[i]} {day.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}
                      {dayStatus.length > 0 && <span className="ml-2 font-bold">{statusLine(dayStatus)}</span>}
                    </span>
                    {sum.count > 0 && (
                      <span className="text-[12.5px] font-normal">
                        {formatMinutes(sum.net)}
                        {sum.first ? ` (${sum.first}–${sum.last})` : ""} · {sum.count} Besuche{sum.pause > 0 ? ` · Pause ${sum.pause} Min.${sum.deducted > 0 ? ` (${sum.deducted} abgezogen)` : ""}` : ""}
                      </span>
                    )}
                  </div>
                  {dayVisits.length > 0 ? (
                    <ul className="columns-3 gap-0 text-[13px] leading-snug">
                      {dayVisits.map((v) => (
                        <li key={v.id} className={`break-inside-avoid border-b border-r border-gray-300 px-2 py-[3px] [overflow-wrap:anywhere] ${entryBox(v)}`}>
                          <span className="font-semibold">{entryLabel(v)}</span>{" "}
                          <span className="whitespace-nowrap tabular-nums">{timeText(v)}</span>
                          {v.tags && v.tags.length > 0 && (
                            <span className="ml-1 text-[11.5px] font-bold">{v.tags.map((t) => tagLabels[t] ?? t).join(", ")}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-2 py-1.5 text-[13px] text-gray-500">{dayStatus.length === 0 ? "—" : ""}</p>
                  )}
                </div>
              ))}
              <p className="mt-1 text-xs font-semibold">Arbeitszeit gesamt (erster bis letzter Eintrag, Pause über 30 Min. abgezogen): {formatMinutes(weekSpan)}</p>
              <p className="mt-0.5 text-[11px] text-gray-600">Erstellt von PDL/Stellv. PDL</p>
            </section>
          );
        }

        // week across (landscape)
        return (
          <section key={carer} className="print-page mb-10 bg-white p-4 print:mb-0 print:p-0">
            <h2 className="mb-1.5 text-2xl font-bold">{carer} <span className="text-lg font-normal">{range}</span></h2>
            <div className="grid grid-cols-7 border border-black text-[11px] leading-tight">
              {dayData.map(({ day, i, key, dayVisits, dayStatus }) => (
                <div key={key} className="min-h-[60mm] min-w-0 overflow-hidden border-r border-black last:border-r-0">
                  <div className="border-b border-black bg-gray-100 py-1 text-center text-sm font-bold">
                    {dayNames[i]}
                    <div className="text-[11px] font-normal">{day.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</div>
                  </div>
                  {dayStatus.length > 0 && <p className="border-b border-gray-300 px-1 py-1 text-center text-[11px] font-bold">{statusLine(dayStatus)}</p>}
                  {dayVisits.map((v) => (
                    <div key={v.id} className={`break-inside-avoid border-b border-gray-300 px-1 py-[2px] text-[11px] leading-tight [overflow-wrap:anywhere] ${entryBox(v)}`}>
                      <span className="font-semibold">{entryLabel(v)}</span>
                      {v.tags && v.tags.length > 0 && <span className="ml-1 text-[9px] font-bold">{v.tags.map((t) => tagShort[t] ?? t).join(", ")}</span>}{" "}
                      <span className="whitespace-nowrap text-[10.5px]">{timeText(v)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 border border-t-0 border-black bg-gray-50 text-[11px] leading-tight">
              {dayData.map(({ key, sum }) => (
                <div key={key} className="min-w-0 border-r border-black px-1 py-1 text-center last:border-r-0">
                  {sum.count > 0 ? (
                    <>
                      <div className="font-bold">{formatMinutes(sum.net)}</div>
                      {sum.first && <div className="whitespace-nowrap">{sum.first}–{sum.last}</div>}
                      <div>{sum.count} Besuche</div>
                    </>
                  ) : (
                    <div>—</div>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-1 text-xs font-semibold">Arbeitszeit gesamt (erster bis letzter Eintrag, Pause über 30 Min. abgezogen): {formatMinutes(weekSpan)}</p>
            <p className="mt-0.5 text-[11px] text-gray-600">Erstellt von PDL/Stellv. PDL</p>
          </section>
        );
      })}
    </div>
  );
}
