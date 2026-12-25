import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { api, errorText, type Sex } from "../api";
import { Field, fieldProps, toNumber } from "../components/Field";
import { Choice, ErrorNote, Loading, MultiChoice, PageHead } from "../components/ui";
import { CONDITIONS, GENDERS, useFamily, type Profile } from "../FamilyContext";

const isoDay = (date: Date) => new Intl.DateTimeFormat("en-CA").format(date);

function Form({ child }: { child?: Profile }) {
  const { reload } = useFamily();
  const navigate = useNavigate();
  const [name, setName] = useState(child?.name ?? "");
  const [birthDate, setBirthDate] = useState(child?.birth_date ?? "");
  const [weight, setWeight] = useState(child ? String(child.weight_kg) : "");
  const [sex, setSex] = useState<Sex>(child?.sex ?? "unspecified");
  const [conditions, setConditions] = useState(child?.conditions ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const today = new Date();
  const earliest = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate() + 1);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const kg = toNumber(weight);
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = "Enter a name or nickname.";
    if (!birthDate || birthDate > isoDay(today) || birthDate < isoDay(earliest)) {
      found.birth = "Enter a birth date for a child from 0 to 17 years old.";
    }
    if (!(kg > 0.5 && kg <= 150)) found.weight = "Enter a weight from 1 to 150 kg.";
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const saved = await api<Profile>(child ? `/children/${child.id}` : "/children", child ? "PUT" : "POST",
        { name: name.trim(), birth_date: birthDate, weight_kg: kg, sex, conditions });
      await reload();
      navigate(`/children/${saved.id}`);
    } catch (reason) {
      setError(errorText(reason));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setErrors({})} noValidate>
      <PageHead title={child ? `Edit ${child.name}` : "Add a child"}>The age updates by itself from the birth date.</PageHead>
      <div className="columns">
        <div className="card panel stack">
          <div className="fields">
            <Field id="name" label="Child’s name" error={errors.name}>
              <input {...fieldProps("name", errors)} value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field id="birth" label="Birth date" error={errors.birth}>
              <input {...fieldProps("birth", errors)} type="date" value={birthDate} min={isoDay(earliest)} max={isoDay(today)} onChange={(e) => setBirthDate(e.target.value)} />
            </Field>
            <Field id="weight" label="Weight" error={errors.weight}>
              <input {...fieldProps("weight", errors)} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} /> kg
            </Field>
          </div>
          <Choice name="sex" legend="Gender" value={sex} onChange={(v) => setSex(v as Sex)} options={GENDERS} />
          <MultiChoice legend="Known conditions (tap any that apply)" values={conditions} onChange={setConditions} options={CONDITIONS} />
        </div>
        <aside className="card lavender bear-card">
          <img src="/images/bear.webp" alt="" />
          <h3>Why we ask</h3>
          <p className="muted">Age, weight and known conditions fill in each symptom check for you.</p>
        </aside>
        <div className="actions">
          <Link className="button outline" to={child ? `/children/${child.id}` : "/children"}>Cancel</Link>
          <button className="button primary" disabled={busy}>{child ? "Save changes" : "Add child"}</button>
          <ErrorNote text={error} />
        </div>
      </div>
    </form>
  );
}

export function ChildForm() {
  const { id } = useParams();
  const { family, error, reload } = useFamily();
  if (!family) return error ? <ErrorNote text={error} retry={reload} /> : <Loading />;
  if (!id) return <Form />;
  const child = family.children.find((c) => c.id === Number(id));
  return child ? <Form child={child} /> : <Navigate to="/children" replace />;
}
