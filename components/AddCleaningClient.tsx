"use client";

import { useState, useTransition } from "react";
import { addCleaningClient } from "@/lib/actions";

function mondayOffset(weeks: number): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + weeks * 7);
  return d.toISOString().slice(0, 10);
}

export default function AddCleaningClient({ candidates }: { candidates: { id: string; name: string }[] }) {
  const [patientId, setPatientId] = useState("");
  const [newName, setNewName] = useState("");
  const [weekday, setWeekday] = useState(1);
  const [interval, setIntervalValue] = useState<1 | 2>(2);
  const [firstWeek, setFirstWeek] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const input = "rounded border border-border bg-surface px-2 py-1.5 text-sm text-ink";

  return (
    <div className="mb-3 rounded-lg border border-border bg-surface p-4">
      <h3 className="text-sm font-semibold text-ink">Add a client to Carmen&apos;s cleaning list</h3>
      <p className="mt-0.5 text-xs text-muted">Choose a client who is already in the system, or type the name of a new client. Then set the weekday and how often.</p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-xs text-muted">
          Existing client
          <select className={`${input} mt-1 block w-44`} value={patientId} onChange={(e) => { setPatientId(e.target.value); setNewName(""); }}>
            <option value="">— none —</option>
            {candidates.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </label>
        <label className="text-xs text-muted">
          or new client
          <input className={`${input} mt-1 block w-40`} value={newName} placeholder="Name" onChange={(e) => { setNewName(e.target.value); setPatientId(""); }} />
        </label>
        <label className="text-xs text-muted">
          Weekday
          <select className={`${input} mt-1 block`} value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((d, i) => (<option key={d} value={i + 1}>{d}</option>))}
          </select>
        </label>
        <label className="text-xs text-muted">
          How often
          <select className={`${input} mt-1 block`} value={interval} onChange={(e) => setIntervalValue(Number(e.target.value) as 1 | 2)}>
            <option value={2}>Every 2 weeks</option>
            <option value={1}>Every week</option>
          </select>
        </label>
        {interval === 2 && (
          <label className="text-xs text-muted">
            First due
            <select className={`${input} mt-1 block`} value={firstWeek} onChange={(e) => setFirstWeek(Number(e.target.value))}>
              <option value={0}>This week</option>
              <option value={1}>Next week</option>
              <option value={2}>In 2 weeks</option>
            </select>
          </label>
        )}
        <button
          type="button"
          disabled={isPending || (!patientId && !newName.trim())}
          onClick={() =>
            startTransition(async () => {
              try {
                await addCleaningClient({ patientId: patientId || undefined, newName, weekday, interval, firstWeek: mondayOffset(firstWeek) });
                setPatientId("");
                setNewName("");
                setMessage(interval === 2 ? "Added. Between the due weeks the client shows under \"Cleaning not due this week\" on the day board." : "Added.");
              } catch {
                setMessage("Could not add. Please try again.");
              }
            })
          }
          className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Add
        </button>
        {message && <span className="text-xs text-muted">{message}</span>}
      </div>
    </div>
  );
}
