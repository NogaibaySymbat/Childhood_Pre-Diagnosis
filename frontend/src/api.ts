export type Sex = "girl" | "boy" | "unspecified";
export type Duration = "today" | "2_3" | "4_plus";
export type Level = "home" | "soon" | "today" | "emergency";
export type Match = "strong" | "possible" | "less_likely";

export interface Child {
  name: string;
  age_months: number;
  weight_kg: number;
  temperature_c: number | null;
  sex: Sex;
  duration: Duration;
  conditions: string[];
}
export interface Question {
  id: string;
  text: string;
  help: string;
  options: { value: string; label: string }[];
}
export interface CheckRequest {
  child: Child;
  symptoms: string[];
  answers: Record<string, string>;
}
export interface Condition {
  id: string;
  name: string;
  icd10: string;
  score: number;
  match: Match;
}
export interface CheckResult {
  title: string;
  summary: string;
  conditions: (Condition & { supporting: string[]; explanation: string })[];
  urgency: { level: Level; title: string; text: string; reasons: string[] };
  lowers_risk: string[];
  home_advice: string[];
  see_doctor_if: string[];
}
export interface Catalog {
  symptom_groups: { title: string; symptoms: { id: string; label: string; text: string }[] }[];
  danger_signs: { id: string; text: string }[];
  skin_features: { id: string; label: string; options: [string, string][] }[];
}

export class ApiError extends Error {
  constructor(message: string, readonly fields: Record<string, string> = {}) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("The server is not responding. Check your connection and try again.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = typeof data?.detail === "string" ? data.detail : null;
    const fallback = data?.errors ? "Some answers need to be corrected." : "Something went wrong. Try again.";
    throw new ApiError(detail ?? fallback, data?.errors);
  }
  if (data === null) throw new ApiError("The server sent an unexpected answer. Try again.");
  return data as T;
}

let catalog: Promise<Catalog> | undefined;
export function getCatalog() {
  catalog ??= api<Catalog>("/catalog").catch((error) => {
    catalog = undefined;
    throw error;
  });
  return catalog;
}

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";

export function formatAge(months: number) {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const part = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (!years) return part(rest, "month");
  return rest ? `${part(years, "year")} ${part(rest, "month")}` : part(years, "year");
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
