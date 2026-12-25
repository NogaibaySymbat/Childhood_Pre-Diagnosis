import type { ReactNode } from "react";

interface Props { id: string; label: string; error?: string; children: ReactNode }

export function Field({ id, label, error, children }: Props) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>{label}</label>
      <div className={`input ${error ? "invalid" : ""}`}>{children}</div>
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

/** Attributes that connect an input to its Field label and error. */
export const fieldProps = (id: string, errors: Record<string, string>) => ({
  id, "aria-invalid": Boolean(errors[id]), "aria-describedby": errors[id] ? `${id}-error` : undefined,
});

export const toNumber = (text: string) => (text.trim() === "" ? NaN : Number(text.replace(",", ".")));
