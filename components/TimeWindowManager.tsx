"use client";

import { useState, useTransition } from "react";
import { addTimeWindow, deleteTimeWindow } from "@/lib/actions";
import TimeInput from "@/components/TimeInput";
import type { TimeWindow } from "@/lib/types";

type Opt = { id: string; name: string };

export default function TimeWindowManager({ patients, windows }: { patients: Opt[]; windows: TimeWindow[] }) {
  const [patientId, setPatientId] = useState("");
  const [label, setLabel] = useState("FD");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [isPending, startTransition] = useTransition();
  const input = "rounded border border-border bg-surface px-2 py-1.5 text-sm text-ink";
  const nameOf = (id: string) => patients.find((p) => p.id === id)?.name ?? "—";

  const grouped = new Map<string, TimeWindow[]>();
  for (const w of windows) grouped.set(w.patient_id, [...(grouped.get(w.patient_id) ?? []), w]);

  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <h2 className="text-base font-semibold text-ink">Fixed times and time windows</h2>
      <p className="mt-1 max-w-2xl text-xs text-muted">
        For clients who must be visited at an exact time (from = to) or inside a window. The planner shows a lock when a visit fits and a red warning when it does not. A client can have several windows, for example early shift, midday and evening shift.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="text-xs text-muted">
          Client
          <select className={`${input} mt-1 block w-48`} value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            <option value="">— choose —</option>
            {patients.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
          </select>
        </label>
        <label className="text-xs text-muted">
          Shift
          <select className={`${input} mt-1 block`} value={label} onChange={(e) => setLabel(e.target.value)}>
            <option value="FD">FD (early)</option>
            <option value="Mittag">Midday</option>
            <option value="SD">SD (late)</option>
            <option value="">Other</option>
          </select>
        </label>
        <label className="text-xs text-muted">
          From
          <TimeInput className={`${input} mt-1 block w-20`} value={from} onChange={setFrom} />
        </label>
        <label className="text-xs text-muted">
          To (empty = exact time)
          <TimeInput className={`${input} mt-1 block w-20`} value={to} onChange={setTo} />
        </label>
        <button
          type="button"
          disabled={isPending || !patientId || !from}
          onClick={() => startTransition(async () => { await addTimeWindow(patientId, label, from, to); setFrom(""); setTo(""); })}
          className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Add
        </button>
      </div>

      <ul className="mt-4 divide-y divide-border rounded-md border border-border text-sm">
        {grouped.size === 0 && <li className="px-3 py-3 text-muted">No fixed times yet.</li>}
        {Array.from(grouped.entries())
          .sort((a, b) => nameOf(a[0]).localeCompare(nameOf(b[0]), "de"))
          .map(([pid, list]) => (
            <li key={pid} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
              <span className="w-40 font-medium text-ink">{nameOf(pid)}</span>
              {list.map((w) => (
                <span key={w.id} className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-800">
                  {w.label ? `${w.label} ` : ""}
                  {w.from_time === w.to_time ? w.from_time : `${w.from_time}–${w.to_time}`}
                  <button type="button" title="Remove" disabled={isPending} onClick={() => startTransition(() => deleteTimeWindow(w.id))} className="text-sky-800 hover:text-red-700">✕</button>
                </span>
              ))}
            </li>
          ))}
      </ul>
    </div>
  );
}
