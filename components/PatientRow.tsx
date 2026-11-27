"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deletePatientIfUnused, setPatientActive, updatePatient } from "@/lib/actions";
import type { Patient } from "@/lib/types";

export default function PatientRow({ patient }: { patient: Patient }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(patient.full_name);
  const [grad, setGrad] = useState(patient.pflegegrad ? String(patient.pflegegrad) : "");
  const [phone, setPhone] = useState(patient.phone ?? "");
  const [address, setAddress] = useState(patient.address ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const input = "w-full rounded border border-border bg-surface px-2 py-1 text-sm text-ink";

  if (editing) {
    return (
      <tr className="border-b border-border bg-paper/60">
        <td className="px-3 py-2"><input className={input} value={name} onChange={(e) => setName(e.target.value)} /></td>
        <td className="px-3 py-2">
          <select className={input} value={grad} onChange={(e) => setGrad(e.target.value)}>
            <option value="">—</option>
            {[1, 2, 3, 4, 5].map((n) => (<option key={n} value={n}>{n}</option>))}
          </select>
        </td>
        <td className="px-3 py-2"><input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} /></td>
        <td className="px-3 py-2"><input className={input} value={address} onChange={(e) => setAddress(e.target.value)} /></td>
        <td className="px-3 py-2 text-right whitespace-nowrap">
          <button
            disabled={isPending}
            className="mr-2 rounded bg-brand px-2.5 py-1 text-xs font-medium text-white disabled:opacity-60"
            onClick={() =>
              startTransition(async () => {
                await updatePatient(patient.id, { full_name: name, pflegegrad: grad ? Number(grad) : null, phone, address });
                setEditing(false);
              })
            }
          >
            Save
          </button>
          <button className="text-xs text-muted hover:text-ink" onClick={() => setEditing(false)}>Cancel</button>
        </td>
      </tr>
    );
  }

  return (
    <tr className={`border-b border-border last:border-0 hover:bg-paper/60 ${patient.active ? "" : "opacity-60"}`}>
      <td className="px-4 py-3">
        <Link href={`/patients/${patient.id}`} className="font-medium text-brand hover:underline">{patient.full_name}</Link>
        {!patient.active && <span className="ml-2 rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-gray-700">inactive</span>}
        {message && <div className="mt-1 max-w-md text-xs text-red-700">{message}</div>}
      </td>
      <td className="px-4 py-3 text-ink">{patient.pflegegrad ?? "—"}</td>
      <td className="px-4 py-3 text-ink">{patient.phone ?? "—"}</td>
      <td className="px-4 py-3 text-ink">{patient.address ?? "—"}</td>
      <td className="px-4 py-3 text-right whitespace-nowrap text-xs">
        <button className="mr-3 text-muted hover:text-ink" onClick={() => setEditing(true)}>Edit</button>
        <button
          className="mr-3 text-muted hover:text-ink"
          disabled={isPending}
          onClick={() => startTransition(() => setPatientActive(patient.id, !patient.active))}
        >
          {patient.active ? "Deactivate" : "Reactivate"}
        </button>
        <button
          className="text-muted hover:text-red-700"
          disabled={isPending}
          onClick={() => {
            if (!window.confirm(`Delete ${patient.full_name}? This only works for clients that were never planned.`)) return;
            startTransition(async () => {
              const r = await deletePatientIfUnused(patient.id);
              setMessage(r.ok ? null : r.message);
            });
          }}
        >
          Delete
        </button>
      </td>
    </tr>
  );
}
