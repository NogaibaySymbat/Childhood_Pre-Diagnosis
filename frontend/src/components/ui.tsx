import type { ReactNode } from "react";
import type { Condition } from "../api";
import { Icon } from "./icons";

interface ChoiceProps {
  name: string;
  value: string | undefined;
  options: { value: string; label: string; disabled?: boolean }[];
  onChange: (value: string) => void;
  legend: string;
  hideLegend?: boolean;
  className?: string;
}

export function Choice({ name, value, options, onChange, legend, hideLegend, className = "" }: ChoiceProps) {
  return (
    <fieldset>
      <legend className={hideLegend ? "visually-hidden" : "label"}>{legend}</legend>
      <div className={`chips ${className}`}>
        {options.map((o) => (
          <label key={o.value} className="chip">
            <input type="radio" name={name} value={o.value} checked={value === o.value}
              disabled={o.disabled} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface MultiChoiceProps {
  legend: string;
  values: string[];
  options: { value: string; label: string }[];
  onChange: (values: string[]) => void;
  heading?: boolean;
}

export function MultiChoice({ legend, values, options, onChange, heading }: MultiChoiceProps) {
  const toggle = (value: string) =>
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
  return (
    <fieldset>
      <legend className={heading ? "group-title" : "label"}>{legend}</legend>
      <div className="chips">
        {options.map((o) => (
          <label key={o.value} className="chip">
            <input type="checkbox" checked={values.includes(o.value)} onChange={() => toggle(o.value)} />
            <span>{values.includes(o.value) && <Icon name="check" size={18} />}{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const MATCH = {
  strong: { label: "Strong match", tone: "green" },
  possible: { label: "Possible", tone: "amber" },
  less_likely: { label: "Less likely", tone: "lavender" },
};

export function MatchRow({ condition }: { condition: Condition }) {
  const match = MATCH[condition.match];
  return (
    <>
      <div className="match-head">
        <h3>{condition.name}</h3>
        <span className="small muted">ICD-10 {condition.icd10}</span>
        <span className={`badge ${match.tone}`}>{match.label}</span>
      </div>
      <div className="bar" aria-hidden="true"><span style={{ width: `${condition.score * 100}%` }} /></div>
    </>
  );
}

export function Bullets({ items }: { items: string[] }) {
  return <ul className="bullets">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="page-head">
      <h1>{title}</h1>
      {children && <p className="lead">{children}</p>}
    </div>
  );
}

export function ErrorNote({ text, retry }: { text: string; retry?: () => void }) {
  if (!text) return null;
  return (
    <p className="error" role="alert">
      {text} {retry && <button type="button" className="link-button" onClick={retry}>Try again</button>}
    </p>
  );
}

export function Loading() {
  return <p className="muted" role="status">Loading…</p>;
}
