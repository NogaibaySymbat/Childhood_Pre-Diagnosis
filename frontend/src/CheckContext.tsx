import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CheckRequest, CheckResult, Child, Question } from "./api";
import type { Profile } from "./FamilyContext";

interface CheckState {
  /** The profile that fills in the first step. */
  profile?: Profile;
  child?: Child;
  symptoms: string[];
  questions: Question[];
  answers: Record<string, string>;
  result?: CheckResult;
  savedChildId?: number;
}

const EMPTY: CheckState = { symptoms: [], questions: [], answers: {} };
const KEY = "check";

interface Value {
  check: CheckState;
  update: (changes: Partial<CheckState>) => void;
  startFor: (profile: Profile) => void;
  reset: () => void;
}

const Context = createContext<Value | null>(null);

// The draft stays in this browser tab, so a page refresh does not lose the answers.
function load(): CheckState {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}

export function CheckProvider({ children }: { children: ReactNode }) {
  const [check, setCheck] = useState(load);
  useEffect(() => sessionStorage.setItem(KEY, JSON.stringify(check)), [check]);
  return (
    <Context value={{
      check,
      update: (changes) => setCheck((current) => ({ ...current, ...changes })),
      startFor: (profile) => setCheck({ ...EMPTY, profile }),
      reset: () => setCheck(EMPTY),
    }}>
      {children}
    </Context>
  );
}

export function useCheck() {
  const value = useContext(Context);
  if (!value) throw new Error("useCheck needs CheckProvider");
  return value;
}

export function requestFrom(check: CheckState): CheckRequest | null {
  if (!check.child || !check.symptoms.length) return null;
  return { child: check.child, symptoms: check.symptoms, answers: check.answers };
}
