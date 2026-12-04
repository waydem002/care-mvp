"use client";

import { useTransition } from "react";
import { updateVisitStatus, deleteVisit } from "@/lib/actions";
import VisitMoveMenu from "@/components/VisitMoveMenu";
import { usePlanOptions } from "@/components/PlanOptions";
import { describeWindows, windowOk } from "@/lib/windows";
import { isSpecial, specialInfo } from "@/lib/special";
import type { Visit } from "@/lib/types";

const visitTypeLabels: Record<string, string> = {
  care: "Pflege",
  medication: "Medikation",
  check_in: "Kontrollbesuch",
  other: "Sonstiges",
};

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

const statusStyles: Record<string, string> = {
  planned: "bg-border text-ink",
  completed: "bg-status-confirmedBg text-status-confirmed",
  cancelled: "bg-status-missedBg text-status-missed",
};

export default function VisitCard({ visit, position }: { visit: Visit; position?: number }) {
  const { windows } = usePlanOptions();
  const wOk = windowOk(visit, windows ?? {});
  const wText = describeWindows(windows?.[visit.patient_id]);
  const [isPending, startTransition] = useTransition();

  return (
    <div
      className={`flex items-start justify-between gap-2 rounded-md px-3 py-2 ${
        isSpecial(visit.patient_entry_type) ? `border-2 ${specialInfo[visit.patient_entry_type].box}` : "border border-border bg-surface"
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">
          {position ?? visit.sequence_order}.{" "}
          {isSpecial(visit.patient_entry_type) ? (
            <span className={`font-bold ${specialInfo[visit.patient_entry_type].text}`}>{specialInfo[visit.patient_entry_type].label}</span>
          ) : (
            visit.patient_name
          )}
          {visit.scheduled_time && (
            <span className="ml-1.5 font-normal text-muted">
              {visit.scheduled_time.slice(0, 5)}
              {visit.end_time ? `–${visit.end_time.slice(0, 5)}` : ""}
            </span>
          )}
        </p>
        {visit.patient_address && <p className="truncate text-xs text-muted">{visit.patient_address}</p>}
        <div className="mt-1 flex items-center gap-1.5">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusStyles[visit.status]}`}>
            {visit.status}
          </span>
          <span className="text-[11px] text-muted">{visitTypeLabels[visit.visit_type] ?? visit.visit_type}</span>
          {wOk === true && <span title={`Fixed time: ${wText}`} className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800">🔒 {wText}</span>}
          {wOk === false && <span title="Visit is outside the client's time window" className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">⚠ needs {wText}</span>}
          {visit.services?.map((sv) => (
            <span key={sv} className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">{sv}</span>
          ))}
          {visit.tags?.map((t) => (
            <span key={t} className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-medium text-ink">
              {tagLabels[t] ?? t}
            </span>
          ))}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {visit.status === "planned" && (
          <div className="flex gap-1">
            <button
              disabled={isPending}
              onClick={() => startTransition(() => updateVisitStatus(visit.id, "completed"))}
              className="rounded border border-border px-1.5 py-0.5 text-[11px] text-ink hover:bg-paper disabled:opacity-40"
            >
              Done
            </button>
            <button
              disabled={isPending}
              onClick={() => startTransition(() => updateVisitStatus(visit.id, "cancelled"))}
              className="rounded border border-border px-1.5 py-0.5 text-[11px] text-ink hover:bg-paper disabled:opacity-40"
            >
              Cancel
            </button>
          </div>
        )}
        <VisitMoveMenu visitId={visit.id} staffId={visit.staff_member_id} patientId={visit.patient_id} />
        <button
          disabled={isPending}
          onClick={() => startTransition(() => deleteVisit(visit.id))}
          className="text-[11px] text-muted hover:text-status-missed disabled:opacity-40"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
