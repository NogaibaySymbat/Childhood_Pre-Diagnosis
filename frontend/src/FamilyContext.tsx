import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, errorText, type Level, type Sex } from "./api";

export interface Account { name: string; email: string }
export interface Profile {
  id: number;
  name: string;
  birth_date: string;
  age_months: number;
  weight_kg: number;
  sex: Sex;
  conditions: string[];
}
export interface SavedCheck { id: number; created_at: string; source: "check" | "photo"; title: string; details: string; level: Level }
export interface SavedVisit { id: number; doctor_name: string; day: string; time: string; child_name: string }
export interface ChildSummary extends Profile {
  last_check: SavedCheck | null;
  last_reading: { created_at: string; temperature_c: number } | null;
  next_visit: SavedVisit | null;
}

interface Family { account: Account | null; children: ChildSummary[]; otherVisits: SavedVisit[] }
interface Value { family?: Family; error: string; reload: () => Promise<void> }

const Context = createContext<Value | null>(null);

/** The signed-in parent and the children, shared by all pages. */
export function FamilyProvider({ children }: { children: ReactNode }) {
  const [family, setFamily] = useState<Family>();
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    setError("");
    try {
      // One after the other: the first answer sets the cookie of a new browser.
      const { account } = await api<{ account: Account | null }>("/account");
      const data = await api<{ children: ChildSummary[]; other_visits: SavedVisit[] }>("/children");
      setFamily({ account, children: data.children, otherVisits: data.other_visits });
    } catch (reason) {
      setError(errorText(reason));
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return <Context value={{ family, error, reload }}>{children}</Context>;
}

export function useFamily() {
  const value = useContext(Context);
  if (!value) throw new Error("useFamily needs FamilyProvider");
  return value;
}

export const LEVELS: Record<Level, { label: string; tone: string }> = {
  home: { label: "Care at home", tone: "green" },
  soon: { label: "Visit advised", tone: "amber" },
  today: { label: "See a doctor today", tone: "amber" },
  emergency: { label: "Emergency advice", tone: "danger" },
};

export const CONDITIONS = [
  { value: "asthma", label: "Asthma" },
  { value: "allergy", label: "Food allergy" },
  { value: "diabetes", label: "Diabetes" },
  { value: "heart", label: "Heart condition" },
  { value: "born_early", label: "Born early" },
  { value: "immunity", label: "Weak immunity" },
];

export const GENDERS = [
  { value: "girl", label: "Girl" },
  { value: "boy", label: "Boy" },
  { value: "unspecified", label: "Prefer not to say" },
];

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
