"use client";

import { useTransition } from "react";
import { setCleaningInterval } from "@/lib/actions";

export default function FrequencySelect({ patientId, value }: { patientId: string; value: 1 | 2 }) {
  const [isPending, startTransition] = useTransition();
  return (
    <select
      value={value}
      disabled={isPending}
      onChange={(e) => startTransition(() => setCleaningInterval(patientId, Number(e.target.value) as 1 | 2))}
      className="rounded border border-border bg-surface px-2 py-1 text-sm text-ink disabled:opacity-60"
    >
      <option value={1}>Every week</option>
      <option value={2}>Every 2 weeks</option>
    </select>
  );
}
