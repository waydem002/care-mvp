"use client";

import { useState, useTransition } from "react";
import { addVisitsBatch, assignVisitToStaff, deleteVisit, fillDayFromUsual, moveDayVisits, reorderVisits } from "@/lib/actions";
import type { Column, PoolItem, SpecialEntry } from "@/lib/dayplan";
import { specialInfo, isSpecial } from "@/lib/special";
import type { Visit } from "@/lib/types";
import TimeInput from "@/components/TimeInput";
import { updateVisitTime } from "@/lib/actions";
import { daySummary, formatMinutes } from "@/lib/duration";
import { describeWindows, windowOk, type WindowMap } from "@/lib/windows";

const MIME = "application/x-board";

function mins(t: string | null): number | null {
  if (!t) return null;
  const [h, m] = t.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

function overlapIds(visits: Visit[]): Set<string> {
  const out = new Set<string>();
  const w = visits
    .map((v) => ({ id: v.id, s: mins(v.scheduled_time), e: mins(v.end_time) }))
    .filter((x) => x.s !== null)
    .map((x) => ({ id: x.id, s: x.s as number, e: (x.e ?? (x.s as number) + 5) as number }))
    .sort((a, b) => a.s - b.s);
  for (let i = 1; i < w.length; i++) {
    if (w[i].s < w[i - 1].e) {
      out.add(w[i].id);
      out.add(w[i - 1].id);
    }
  }
  return out;
}

export default function DayBoard({ dateKey, columns, pool, notDue, specials, windows }: { dateKey: string; columns: Column[]; pool: PoolItem[]; notDue: PoolItem[]; specials: SpecialEntry[]; windows: WindowMap }) {
  const [permanent, setPermanent] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hideDone, setHideDone] = useState(false);
  const [compact, setCompact] = useState(true);
  const [specialTimes, setSpecialTimes] = useState<Record<string, { start: string; end: string }>>({});
  const [times, setTimes] = useState<Record<string, { start: string; end: string }>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [isPending, startTransition] = useTransition();

  const staffOptions = columns.map((c) => ({ id: c.id, name: c.name }));

  const keyOf = (item: PoolItem) => `${item.patientId}-${item.kind}`;
  // The time shown in the client list: what was typed there, otherwise the client's usual time.
  const timesOf = (item: PoolItem) => times[keyOf(item)] ?? { start: item.usual?.start ?? "", end: item.usual?.end ?? "" };

  function assignClient(item: PoolItem, staffId: string) {
    const u = item.usual;
    const t = timesOf(item);
    startTransition(() =>
      addVisitsBatch(staffId, dateKey, [
        { patientId: item.patientId, start: t.start, end: t.end, tags: u?.tags ?? (item.kind === "cleaning" ? ["reinigung"] : []), services: u?.services ?? [] },
      ])
    );
  }

  const defaultSpecial = (sp: SpecialEntry) => (sp.entryType === "pause" ? { start: "12:00", end: "12:30" } : { start: "", end: "" });
  const specialTimesOf = (sp: SpecialEntry) => specialTimes[sp.patientId] ?? defaultSpecial(sp);

  function assignSpecial(sp: SpecialEntry, staffId: string) {
    const t = specialTimesOf(sp);
    startTransition(() => addVisitsBatch(staffId, dateKey, [{ patientId: sp.patientId, start: t.start, end: t.end, tags: [], services: [] }]));
  }

  function moveSideways(v: Visit, col: Column, dir: -1 | 1) {
    const idx = columns.findIndex((c) => c.id === col.id);
    const target = columns[idx + dir];
    if (target) startTransition(() => assignVisitToStaff(v.id, target.id, permanent));
  }

  function moveVertical(v: Visit, col: Column, dir: -1 | 1) {
    const i = col.visits.findIndex((x) => x.id === v.id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= col.visits.length) return;
    const ids = col.visits.map((x) => x.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    startTransition(() => reorderVisits(col.id, dateKey, ids));
  }

  function onColumnDrop(e: React.DragEvent, col: Column) {
    e.preventDefault();
    setOver(null);
    const raw = e.dataTransfer.getData(MIME);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.type === "special") {
      const sp = specials.find((x) => x.patientId === data.patientId);
      if (sp) assignSpecial(sp, col.id);
    } else if (data.type === "client") {
      const item = [...pool, ...notDue].find((p) => p.patientId === data.patientId && (!data.kind || p.kind === data.kind));
      if (item) assignClient(item, col.id);
    } else if (data.type === "visit" && data.fromStaffId !== col.id) {
      startTransition(() => assignVisitToStaff(data.id, col.id, permanent));
    }
  }

  function onVisitDrop(e: React.DragEvent, col: Column, target: Visit) {
    const raw = e.dataTransfer.getData(MIME);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.type !== "visit" || data.fromStaffId !== col.id) return; // other drops bubble up to the column
    e.preventDefault();
    e.stopPropagation();
    setOver(null);
    if (data.id === target.id) return;
    const ids = col.visits.map((v) => v.id).filter((id) => id !== data.id);
    ids.splice(ids.indexOf(target.id), 0, data.id);
    startTransition(() => reorderVisits(col.id, dateKey, ids));
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-sm">
        <button
          type="button"
          disabled={isPending || pool.length === 0}
          onClick={() =>
            startTransition(async () => {
              const r = await fillDayFromUsual(dateKey);
              setMessage(`${r.created} visits placed on the usual carers. ${r.left > 0 ? `${r.left} left in the list (usual carer is off, or no history).` : "Everyone is assigned."}`);
            })
          }
          className="rounded-md bg-brand px-4 py-2 font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
        >
          Fill the day from usual carers and times
        </button>
        <label className="flex items-center gap-2 text-muted">
          <input type="checkbox" checked={permanent} onChange={(e) => setPermanent(e.target.checked)} />
          Moves between carers stay for next week (otherwise they are a cover for this day)
        </label>
        <label className="flex items-center gap-2 text-muted">
          <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} />
          Compact view
        </label>
        {isPending && <span className="text-muted">Saving…</span>}
        {message && <span className="text-muted">{message}</span>}
      </div>

      <div className="flex gap-3">
        {/* client pool: red = not assigned, orange = partly, green = finished */}
        <aside className="sticky top-4 h-fit w-56 shrink-0 rounded-lg border border-border bg-surface">
          <div className="border-b border-border bg-paper px-3 py-2.5">
            <h2 className="text-sm font-semibold text-ink">Clients due today</h2>
            <p className="text-xs text-muted">
              {pool.reduce((n, p) => n + p.remaining, 0)} visits still open · drag onto a carer
            </p>
            <div className="mt-1.5 flex flex-wrap gap-2 text-[10px]">
              <span className="rounded bg-red-100 px-1.5 py-0.5 text-red-800">not assigned</span>
              <span className="rounded bg-orange-100 px-1.5 py-0.5 text-orange-800">some left</span>
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">finished</span>
            </div>
            <label className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
              <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />
              Hide finished clients
            </label>
          </div>
          {specials.length > 0 && (
            <div className="border-b border-border p-2">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Pause · Büro · Abend</p>
              <ul className="space-y-1.5">
                {specials.map((sp) => {
                  const info = specialInfo[sp.entryType];
                  const t = specialTimesOf(sp);
                  return (
                    <li
                      key={sp.patientId}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData(MIME, JSON.stringify({ type: "special", patientId: sp.patientId }));
                      }}
                      className={`cursor-grab rounded-md border-2 px-2 py-1 text-[12px] active:cursor-grabbing ${info.box}`}
                    >
                      <div className={`font-bold ${info.text}`}>{info.label}</div>
                      <div className="mt-1 flex items-center gap-1">
                        <TimeInput
                          className="w-[3.4rem] rounded border border-border bg-surface px-1 py-0.5 text-[11px] text-ink"
                          value={t.start}
                          onChange={(v) => setSpecialTimes((x) => ({ ...x, [sp.patientId]: { ...specialTimesOf(sp), start: v } }))}
                        />
                        <span className="text-[11px] text-muted">–</span>
                        <TimeInput
                          className="w-[3.4rem] rounded border border-border bg-surface px-1 py-0.5 text-[11px] text-ink"
                          value={t.end}
                          onChange={(v) => setSpecialTimes((x) => ({ ...x, [sp.patientId]: { ...specialTimesOf(sp), end: v } }))}
                        />
                      </div>
                      <select
                        value=""
                        disabled={isPending}
                        onChange={(e) => e.target.value && assignSpecial(sp, e.target.value)}
                        className="mt-1 w-full rounded border border-border bg-surface px-1 py-0.5 text-[11px] text-ink"
                      >
                        <option value="">Add to…</option>
                        {columns.filter((c) => c.type === "care").map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                      </select>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <ul className="max-h-[70vh] space-y-1.5 overflow-y-auto p-2">
            {pool.length === 0 && <li className="px-1 py-3 text-sm text-muted">No client is due on this day.</li>}
            {[...pool]
              .map((p) => ({ p, state: p.assigned === 0 ? 0 : p.remaining > 0 ? 1 : 2 }))
              .filter((x) => !(hideDone && x.state === 2))
              .sort((a, b) => a.state - b.state || a.p.name.localeCompare(b.p.name, "de"))
              .map(({ p, state }) => (
                <li
                  key={p.patientId + p.kind}
                  draggable={state !== 2}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData(MIME, JSON.stringify({ type: "client", patientId: p.patientId, kind: p.kind }));
                  }}
                  className={`rounded-md border px-2 py-1 text-[13px] ${
                    state === 0
                      ? "cursor-grab border-red-300 bg-red-50 active:cursor-grabbing"
                      : state === 1
                      ? "cursor-grab border-orange-300 bg-orange-50 active:cursor-grabbing"
                      : "border-emerald-300 bg-emerald-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {state === 2 ? "✓ " : ""}
                      {p.name}
                      {p.kind === "cleaning" ? " (cleaning)" : ""}
                      {p.required > 1 ? ` ${p.assigned}/${p.required}` : ""}
                    </span>
                    {state !== 2 && p.usual && (
                      <button
                        type="button"
                        title={`Assign to ${p.usual.staffName} at the usual time`}
                        onClick={() => assignClient(p, p.usual!.staffId)}
                        className="rounded border border-border bg-surface px-1.5 py-0.5 text-[11px] text-ink hover:bg-paper"
                      >
                        → {p.usual.staffName}
                      </button>
                    )}
                  </div>
                  {state !== 2 && windows[p.patientId] && (
                    <div className="text-[11px] font-semibold text-sky-800">🔒 fixed: {describeWindows(windows[p.patientId])}</div>
                  )}
                  {state !== 2 && (
                    <div className="mt-1 flex items-center gap-1" onDragStart={(e) => e.stopPropagation()}>
                      <TimeInput
                        className="w-[3.4rem] rounded border border-border bg-surface px-1 py-0.5 text-[11px] text-ink"
                        value={timesOf(p).start}
                        onChange={(v) => setTimes((t) => ({ ...t, [keyOf(p)]: { ...timesOf(p), start: v } }))}
                      />
                      <span className="text-[11px] text-muted">–</span>
                      <TimeInput
                        className="w-[3.4rem] rounded border border-border bg-surface px-1 py-0.5 text-[11px] text-ink"
                        value={timesOf(p).end}
                        onChange={(v) => setTimes((t) => ({ ...t, [keyOf(p)]: { ...timesOf(p), end: v } }))}
                      />
                      {p.usual && <span className="text-[10px] text-muted">usual</span>}
                    </div>
                  )}
                  {state !== 2 && (
                    <select
                      value=""
                      disabled={isPending}
                      onChange={(e) => e.target.value && assignClient(p, e.target.value)}
                      className="mt-1 w-full rounded border border-border bg-surface px-1.5 py-1 text-[11px] text-ink"
                    >
                      <option value="">Assign to…</option>
                      {columns
                        .filter((c) => c.type === (p.kind === "cleaning" ? "cleaning" : "care"))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                            {c.off ? " (off)" : ""}
                          </option>
                        ))}
                    </select>
                  )}
                </li>
              ))}
          </ul>
          {notDue.length > 0 && (
            <details className="border-t border-border">
              <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-ink">
                Cleaning not due this week ({notDue.length})
              </summary>
              <ul className="space-y-1.5 p-2 pt-0">
                {notDue.map((p) => (
                  <li
                    key={p.patientId + "-nd"}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData(MIME, JSON.stringify({ type: "client", patientId: p.patientId, kind: p.kind }));
                    }}
                    className="cursor-grab rounded-md border border-dashed border-border bg-paper px-2 py-1 text-[13px] active:cursor-grabbing"
                  >
                    <div className="font-medium text-ink">{p.name} <span className="text-[11px] font-normal text-muted">(cleaning, every 2 weeks)</span></div>
                    <select
                      value=""
                      disabled={isPending}
                      onChange={(e) => e.target.value && assignClient(p, e.target.value)}
                      className="mt-1 w-full rounded border border-border bg-surface px-1.5 py-1 text-[11px] text-ink"
                    >
                      <option value="">Assign anyway to…</option>
                      {columns.filter((c) => c.type === "cleaning").map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                    </select>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </aside>

        {/* carer columns */}
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-4">
          {columns.map((col, idx) => {
            const clash = overlapIds(col.visits);
            const firstOff = col.off && idx > 0 && !columns[idx - 1].off;
            const sum = daySummary(col.visits);
            const total = sum.net;
            return (
              <div key={col.id} className="flex shrink-0 gap-2">
              {firstOff && (
                <div className="flex w-6 shrink-0 items-start justify-center rounded-md bg-red-50 pt-3">
                  <span className="text-[11px] font-semibold tracking-wide text-red-800" style={{ writingMode: "vertical-rl" }}>OFF TODAY</span>
                </div>
              )}
              <section
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes(MIME)) {
                    e.preventDefault();
                    setOver(col.id);
                  }
                }}
                onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
                onDrop={(e) => onColumnDrop(e, col)}
                className={`${compact ? "w-40" : "w-48"} shrink-0 rounded-lg border bg-surface ${over === col.id ? "border-brand ring-2 ring-brand" : "border-border"} ${col.off ? "opacity-70" : ""}`}
              >
                <div className="border-b border-border bg-paper px-2 py-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="text-[13px] font-semibold text-ink">{col.name}</h3>
                    <span className="text-right text-[10px] leading-tight text-muted">
                      {col.visits.length} visits{total > 0 ? ` · ${formatMinutes(total)}` : ""}
                    </span>
                  </div>
                  {col.statuses.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {col.statuses.map((s, i) => (
                        <span key={i} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${s === "FREI" || s === "Urlaub" || s === "Krank" ? "bg-red-100 text-red-800" : "bg-sky-100 text-sky-800"}`}>
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                  {col.visits.length > 0 && (
                    <select
                      value=""
                      disabled={isPending}
                      onChange={(e) => e.target.value && startTransition(() => moveDayVisits(col.id, e.target.value, dateKey, permanent))}
                      className="mt-1 w-full rounded border border-border bg-surface px-1 py-0.5 text-[10px] text-ink"
                    >
                      <option value="">Hand day to…</option>
                      {staffOptions.filter((o) => o.id !== col.id).map((o) => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                  )}
                </div>
                <ul className="min-h-[80px] space-y-1 p-1.5">
                  {col.visits.map((v) => (
                    <li
                      key={v.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData(MIME, JSON.stringify({ type: "visit", id: v.id, fromStaffId: col.id }));
                      }}
                      onDragOver={(e) => e.dataTransfer.types.includes(MIME) && e.preventDefault()}
                      onDrop={(e) => onVisitDrop(e, col, v)}
                      className={`cursor-grab rounded-md border px-1.5 py-0.5 leading-tight active:cursor-grabbing ${
                        isSpecial(v.patient_entry_type)
                          ? `border-2 ${specialInfo[v.patient_entry_type].box}`
                          : clash.has(v.id) || windowOk(v, windows) === false
                          ? "border-red-400 bg-red-50"
                          : "border-border bg-surface"
                      } ${compact ? "text-[12px]" : "text-[13px] py-1"}`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className={`min-w-0 break-words ${isSpecial(v.patient_entry_type) ? `font-bold ${specialInfo[v.patient_entry_type].text}` : "font-medium text-ink"}`}>
                          {isSpecial(v.patient_entry_type) ? specialInfo[v.patient_entry_type].label : v.patient_name}
                        </span>
                        <button
                          type="button"
                          title="Remove"
                          disabled={isPending}
                          onClick={() => window.confirm(`Remove ${v.patient_name}?`) && startTransition(() => deleteVisit(v.id))}
                          className="text-[11px] text-muted hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                      {editingId === v.id ? (
                        <div className="mt-0.5 flex items-center gap-1">
                          <TimeInput className="w-11 rounded border border-border bg-surface px-1 py-0.5 text-[11px]" value={editStart} onChange={setEditStart} />
                          <span className="text-xs text-muted">–</span>
                          <TimeInput className="w-11 rounded border border-border bg-surface px-1 py-0.5 text-[11px]" value={editEnd} onChange={setEditEnd} />
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => startTransition(async () => { await updateVisitTime(v.id, editStart, editEnd); setEditingId(null); })}
                            className="rounded bg-brand px-1.5 py-0.5 text-[11px] text-white"
                          >
                            OK
                          </button>
                          <button type="button" onClick={() => setEditingId(null)} className="text-[11px] text-muted">✕</button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          title="Click to change the time"
                          onClick={() => {
                            setEditingId(v.id);
                            setEditStart(v.scheduled_time?.slice(0, 5) ?? "");
                            setEditEnd(v.end_time?.slice(0, 5) ?? "");
                          }}
                          className="text-left text-[11px] text-muted underline decoration-dotted hover:text-ink"
                        >
                          {v.scheduled_time ? v.scheduled_time.slice(0, 5) : "no time"}
                          {v.end_time ? `–${v.end_time.slice(0, 5)}` : ""}
                          {v.notes?.includes("Vertretung") ? " · cover" : ""}
                        </button>
                      )}
                      <div className="mt-0.5 flex items-center gap-0.5 text-[11px] text-muted">
                        {([["◀", () => moveSideways(v, col, -1), "Move to the carer on the left"], ["▲", () => moveVertical(v, col, -1), "Move up"], ["▼", () => moveVertical(v, col, 1), "Move down"], ["▶", () => moveSideways(v, col, 1), "Move to the carer on the right"]] as [string, () => void, string][]).map(([sym, fn, tip]) => (
                          <button key={sym} type="button" title={tip} disabled={isPending} onClick={fn} className="rounded border border-border bg-surface px-1.5 leading-4 hover:bg-paper disabled:opacity-50">
                            {sym}
                          </button>
                        ))}
                      </div>
                      {windowOk(v, windows) === true && <div className="text-[10px] font-semibold text-sky-800">🔒 {describeWindows(windows[v.patient_id])}</div>}
                      {windowOk(v, windows) === false && <div className="text-[10px] font-semibold text-red-700">⚠ needs {describeWindows(windows[v.patient_id])}</div>}
                      {!compact && (v.services?.length > 0 || v.tags?.length > 0) && (
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {v.services?.map((s) => (<span key={s} className="rounded-full bg-emerald-100 px-1.5 text-[10px] text-emerald-800">{s}</span>))}
                          {v.tags?.map((t) => (<span key={t} className="rounded-full bg-gray-100 px-1.5 text-[10px] text-ink">{t}</span>))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="border-t border-border bg-paper px-2 py-1.5 text-[11px] leading-tight text-ink">
                  <div className="font-semibold">Working time: {formatMinutes(sum.net)}</div>
                  <div className="text-muted">
                    {sum.first ? `${sum.first}–${sum.last} · ` : ""}
                    {sum.count} visit{sum.count === 1 ? "" : "s"}
                    {sum.total > 0 ? ` · ${formatMinutes(sum.total)} with clients` : ""}
                  </div>
                  {sum.pause > 0 && (
                    <div className={sum.deducted > 0 ? "font-semibold text-amber-800" : "text-muted"}>
                      Pause {sum.pause} min{sum.deducted > 0 ? ` · ${sum.deducted} min over 30 taken off` : " (within the official 30)"}
                    </div>
                  )}
                </div>
              </section>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
