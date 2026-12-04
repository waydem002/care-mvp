// Entries that are not clients but are placed in a carer's day: break, office duty, evening duty.
export type EntryType = "client" | "pause" | "office" | "evening";

export const specialInfo: Record<Exclude<EntryType, "client">, { label: string; box: string; text: string; chip: string }> = {
  pause: { label: "PAUSE", box: "border-amber-500 bg-amber-100", text: "text-amber-900", chip: "bg-amber-200 text-amber-900" },
  office: { label: "BÜRODIENST", box: "border-violet-500 bg-violet-100", text: "text-violet-900", chip: "bg-violet-200 text-violet-900" },
  evening: { label: "ABENDDIENST", box: "border-indigo-600 bg-indigo-100", text: "text-indigo-900", chip: "bg-indigo-200 text-indigo-900" },
};

export const OFFICIAL_PAUSE_MINUTES = 30;

export function isSpecial(t: string | undefined | null): t is Exclude<EntryType, "client"> {
  return t === "pause" || t === "office" || t === "evening";
}
