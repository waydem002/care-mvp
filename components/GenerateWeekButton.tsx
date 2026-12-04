"use client";

import { useState, useTransition } from "react";
import { planWeekAutomatically } from "@/lib/actions";

const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export default function GenerateWeekButton({
  weekStartKey,
  label,
  existingCount,
}: {
  weekStartKey: string;
  label: string;
  existingCount: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function run() {
    setConfirming(false);
    setMessage(null);
    startTransition(async () => {
      try {
        const r = await planWeekAutomatically(weekStartKey);
        const parts = [
          `${r.created} visits created.`,
          r.saturday.length ? `Saturday: ${r.saturday.join(", ")}.` : "",
          r.sunday.length ? `Sunday: ${r.sunday.join(", ")}.` : "",
          r.newWeekdayOff.length ? `New weekday off: ${r.newWeekdayOff.map((x) => `${x.name} (${dayNames[x.weekday]})`).join(", ")}.` : "",
          "Check the yellow and red boxes for visits that need cover or a carer.",
        ];
        setMessage(parts.filter(Boolean).join(" "));
      } catch (e) {
        setMessage("Planning failed. Please try again or check the server log.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      {!confirming ? (
        <div>
          <button
            onClick={() => setConfirming(true)}
            disabled={isPending}
            className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
          >
            {isPending ? "Planning…" : `Plan ${label} automatically`}
          </button>
        </div>
      ) : (
        <div className="max-w-2xl rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-ink">
          <p className="font-semibold">Plan {label} automatically?</p>
          <p className="mt-1 text-xs text-muted">
            This copies last week&apos;s visits for the care carers (a cover goes back to the usual carer), suggests who works the weekend, and adds the cleaning visits that are due.
            Nothing is deleted.
            {existingCount > 0
              ? ` This week already has ${existingCount} visits. They stay, and only visits that are missing are added.`
              : " This week is empty at the moment."}
          </p>
          <div className="mt-2 flex gap-2">
            <button onClick={run} className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-dark">Yes, plan the week</button>
            <button onClick={() => setConfirming(false)} className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-ink hover:bg-paper">Cancel</button>
          </div>
        </div>
      )}
      {message && <p className="max-w-2xl text-sm text-muted">{message}</p>}
    </div>
  );
}
