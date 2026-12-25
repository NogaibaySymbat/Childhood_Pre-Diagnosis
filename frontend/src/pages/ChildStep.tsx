import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { Duration, Sex } from "../api";
import { useCheck } from "../CheckContext";
import { Field, fieldProps, toNumber } from "../components/Field";
import { Stepper } from "../components/Stepper";
import { Choice, MultiChoice, PageHead } from "../components/ui";
import { CONDITIONS, GENDERS, useFamily, type Profile } from "../FamilyContext";

export function ChildStep() {
  const { check, update } = useCheck();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { family } = useFamily();
  const children = family?.children ?? [];
  // A draft wins over the profile, so that going back keeps the typed values.
  const saved = check.child ?? check.profile;
  const [name, setName] = useState(saved?.name ?? "");
  const [years, setYears] = useState(saved ? String(Math.floor(saved.age_months / 12)) : "");
  const [months, setMonths] = useState(saved ? String(saved.age_months % 12) : "");
  const [weight, setWeight] = useState(saved ? String(saved.weight_kg) : "");
  const [temperature, setTemperature] = useState(check.child?.temperature_c != null ? String(check.child.temperature_c) : "");
  const [sex, setSex] = useState<Sex>(saved?.sex ?? "unspecified");
  const [duration, setDuration] = useState<Duration | undefined>(check.child?.duration);
  const [conditions, setConditions] = useState(saved?.conditions ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function choose(profile: Profile) {
    setName(profile.name);
    setYears(String(Math.floor(profile.age_months / 12)));
    setMonths(String(profile.age_months % 12));
    setWeight(String(profile.weight_kg));
    setSex(profile.sex);
    setConditions(profile.conditions);
    setErrors({});
  }

  const chosen = children.find((c) => c.name.toLowerCase() === name.trim().toLowerCase());

  function submit(event: FormEvent) {
    event.preventDefault();
    const y = years.trim() ? toNumber(years) : 0;
    const m = months.trim() ? toNumber(months) : 0;
    const kg = toNumber(weight);
    const celsius = temperature.trim() ? toNumber(temperature) : null;
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = "Enter a name or nickname.";
    if (!years.trim() && !months.trim()) found.age = "Enter the age.";
    else if (!Number.isInteger(y) || !Number.isInteger(m) || y < 0 || y > 17 || m < 0 || m > 11) {
      found.age = "Enter 0 to 17 years and 0 to 11 months.";
    }
    if (!(kg > 0.5 && kg <= 150)) found.weight = "Enter a weight from 1 to 150 kg.";
    if (celsius !== null && !(celsius >= 30 && celsius <= 43)) {
      found.temperature = "Enter a temperature from 30 to 43 °C.";
    }
    if (!duration) found.duration = "Choose how long it has lasted.";
    setErrors(found);
    if (Object.keys(found).length || !duration) {
      const first = ["name", "age", "weight", "temperature"].find((key) => found[key]);
      if (first) document.getElementById(first)?.focus();
      return;
    }
    const topic = params.get("symptom");
    const symptoms = topic && !check.symptoms.includes(topic) ? [...check.symptoms, topic] : check.symptoms;
    update({
      child: {
        name: name.trim(), age_months: y * 12 + m, weight_kg: kg, temperature_c: celsius,
        sex, duration, conditions,
      },
      symptoms, result: undefined, savedChildId: undefined,
    });
    navigate("/check/symptoms");
  }

  const describe = (id: string) => fieldProps(id, errors);

  return (
    <form onSubmit={submit} onChange={() => Object.keys(errors).length && setErrors({})} noValidate>
      <Stepper current={0} />
      <PageHead title="Who feels unwell?">Age and weight change what a symptom means, so we start here.</PageHead>
      <div className="columns">
        <div className="card panel stack">
          {children.length > 0 && (
            <Choice name="profile" legend="My children" value={chosen ? String(chosen.id) : undefined}
              onChange={(id) => choose(children.find((c) => String(c.id) === id)!)}
              options={children.map((c) => ({ value: String(c.id), label: c.name }))} />
          )}
          <div className="fields">
            <Field id="name" label="Child’s name" error={errors.name}>
              <input {...describe("name")} value={name} maxLength={40} autoComplete="off"
                onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field id="age" label="Age" error={errors.age}>
              <input {...describe("age")} className="short" inputMode="numeric" aria-label="Age, years" placeholder="0" value={years}
                onChange={(e) => setYears(e.target.value)} /> years
              <input className="short" inputMode="numeric" aria-label="Age, months" placeholder="0" value={months}
                onChange={(e) => setMonths(e.target.value)} /> months
            </Field>
            <Field id="weight" label="Weight" error={errors.weight}>
              <input {...describe("weight")} inputMode="decimal" value={weight}
                onChange={(e) => setWeight(e.target.value)} /> kg
            </Field>
            <Field id="temperature" label="Temperature now (if measured)" error={errors.temperature}>
              <input {...describe("temperature")} inputMode="decimal" value={temperature}
                onChange={(e) => setTemperature(e.target.value)} /> °C
            </Field>
          </div>
          <Choice name="sex" legend="Gender" value={sex} onChange={(v) => setSex(v as Sex)} options={GENDERS} />
          <div>
            <Choice name="duration" legend="How long has it lasted?" value={duration}
              onChange={(v) => setDuration(v as Duration)} options={[
                { value: "today", label: "Since today" }, { value: "2_3", label: "2–3 days" },
                { value: "4_plus", label: "4 days or more" },
              ]} />
            {errors.duration && <p className="field-error" role="alert">{errors.duration}</p>}
          </div>
          <MultiChoice legend="Known conditions (tap any that apply)" values={conditions}
            onChange={setConditions} options={CONDITIONS} />
        </div>
        <aside className="card lavender bear-card">
          <img src="/images/bear.webp" alt="" />
          <h3>Under 3 months?</h3>
          <p className="muted">
            A baby under 3 months with a temperature of 38{"\u00a0"}°C or more needs urgent medical help. Do not
            wait for the result here.
          </p>
        </aside>
        <div className="actions">
          <Link className="button outline" to="/">Back to home</Link>
          <button className="button primary">Continue to symptoms</button>
        </div>
      </div>
    </form>
  );
}
