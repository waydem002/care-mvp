"use client";

import { useState, useTransition } from "react";
import { deleteStaffIfUnused, setStaffActive, updateStaffMember } from "@/lib/actions";
import type { StaffMember } from "@/lib/types";

const roleLabels: Record<string, string> = { nurse: "Nurse", caregiver: "Caregiver", driver: "Driver", admin: "Admin", other: "Other" };

export default function StaffRow({ staff }: { staff: StaffMember }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(staff.full_name);
  const [role, setRole] = useState(staff.role);
  const [type, setType] = useState<"care" | "cleaning">(staff.staff_type);
  const [cover, setCover] = useState(staff.can_cover);
  const [phone, setPhone] = useState(staff.phone ?? "");
  const [email, setEmail] = useState(staff.email ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const input = "w-full rounded border border-border bg-surface px-2 py-1 text-sm text-ink";

  if (editing) {
    return (
      <tr className="border-b border-border bg-paper/60">
        <td className="px-3 py-2"><input className={input} value={name} onChange={(e) => setName(e.target.value)} /></td>
        <td className="px-3 py-2">
          <select className={input} value={role} onChange={(e) => setRole(e.target.value as StaffMember["role"])}>
            {Object.entries(roleLabels).map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
          </select>
        </td>
        <td className="px-3 py-2">
          <select className={input} value={type} onChange={(e) => setType(e.target.value as "care" | "cleaning")}>
            <option value="care">Care</option>
            <option value="cleaning">Cleaning</option>
          </select>
        </td>
        <td className="px-3 py-2"><input type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} /></td>
        <td className="px-3 py-2"><input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} /></td>
        <td className="px-3 py-2"><input className={input} value={email} onChange={(e) => setEmail(e.target.value)} /></td>
        <td className="px-3 py-2 text-right whitespace-nowrap">
          <button
            disabled={isPending}
            className="mr-2 rounded bg-brand px-2.5 py-1 text-xs font-medium text-white disabled:opacity-60"
            onClick={() =>
              startTransition(async () => {
                await updateStaffMember(staff.id, { full_name: name, role, staff_type: type, can_cover: cover, phone, email });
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
    <tr className={`border-b border-border last:border-0 ${staff.active ? "" : "opacity-60"}`}>
      <td className="px-4 py-3 font-medium text-ink">
        {staff.full_name}
        {!staff.active && <span className="ml-2 rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-gray-700">inactive</span>}
        {message && <div className="mt-1 max-w-md text-xs font-normal text-red-700">{message}</div>}
      </td>
      <td className="px-4 py-3 text-ink">{roleLabels[staff.role] ?? staff.role}</td>
      <td className="px-4 py-3 text-ink">{staff.staff_type === "cleaning" ? "Cleaning" : "Care"}</td>
      <td className="px-4 py-3 text-ink">{staff.can_cover ? "Yes" : "—"}</td>
      <td className="px-4 py-3 text-ink">{staff.phone ?? "—"}</td>
      <td className="px-4 py-3 text-ink">{staff.email ?? "—"}</td>
      <td className="px-4 py-3 text-right whitespace-nowrap text-xs">
        <button className="mr-3 text-muted hover:text-ink" onClick={() => setEditing(true)}>Edit</button>
        <button
          className="mr-3 text-muted hover:text-ink"
          disabled={isPending}
          onClick={() => startTransition(() => setStaffActive(staff.id, !staff.active))}
        >
          {staff.active ? "Deactivate" : "Reactivate"}
        </button>
        <button
          className="text-muted hover:text-red-700"
          disabled={isPending}
          onClick={() => {
            if (!window.confirm(`Delete ${staff.full_name}? This only works for staff who were never planned.`)) return;
            startTransition(async () => {
              const r = await deleteStaffIfUnused(staff.id);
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
