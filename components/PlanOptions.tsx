"use client";

import { createContext, useContext } from "react";

type Option = { id: string; name: string };
type PlanOptionsValue = { staff: Option[]; patients: Option[]; windows?: Record<string, { label: string; from: string; to: string }[]> };

const PlanOptionsContext = createContext<PlanOptionsValue>({ staff: [], patients: [], windows: {} });

// Passes the carer and client lists once to every visit card on the page.
export function PlanOptionsProvider({ staff, patients, windows, children }: PlanOptionsValue & { children: React.ReactNode }) {
  return <PlanOptionsContext.Provider value={{ staff, patients, windows: windows ?? {} }}>{children}</PlanOptionsContext.Provider>;
}

export function usePlanOptions() {
  return useContext(PlanOptionsContext);
}
