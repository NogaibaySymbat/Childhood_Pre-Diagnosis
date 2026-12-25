import { useCallback, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText, formatAge } from "../api";
import { useCheck } from "../CheckContext";
import { toNumber } from "../components/Field";
import { TemperatureChart, type Reading } from "../components/TemperatureChart";
import { ErrorNote, Loading, PageHead } from "../components/ui";
import { CONDITIONS, formatDate, LEVELS, useFamily, type Profile, type SavedCheck, type SavedVisit } from "../FamilyContext";
import { useLoad } from "../useLoad";
import { formatDay } from "./Booked";

interface HealthRecord { child: Profile; checks: SavedCheck[]; readings: Reading[]; visits: SavedVisit[] }

const MAX_POINTS = 7;
const WEEK_MS = 7 * 86_400_000;

function trend(readings: Reading[]) {
  if (readings.length < 2) return null;
  const change = readings[readings.length - 1].temperature_c - readings[readings.length - 2].temperature_c;
  if (change <= -0.2) return { label: "Coming down", tone: "green" };
  if (change >= 0.2) return { label: "Going up", tone: "amber" };
  return { label: "Steady", tone: "lavender" };
}

export function ChildRecord() {
  const { id } = useParams();
  // The key starts a fresh page when the parent switches to another child.
  return <RecordPage key={id} id={id!} />;
}

function RecordPage({ id }: { id: string }) {
  const load = useCallback(() => api<HealthRecord>(`/children/${encodeURIComponent(id)}`), [id]);
  const { data: record, error: loadError, reload } = useLoad(load);
  const { family, reload: reloadFamily } = useFamily();
  const { startFor } = useCheck();
  const navigate = useNavigate();
  const [temperature, setTemperature] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      reloadFamily();
      return true;
    } catch (reason) {
      setError(errorText(reason));
      return false;
    }
  }

  async function addReading(event: FormEvent) {
    event.preventDefault();
    const value = toNumber(temperature);
    if (!(value >= 30 && value <= 43)) {
      setError("Enter a temperature from 30 to 43 °C.");
      return;
    }
    if (await run(() => api(`/children/${id}/readings`, "POST", { temperature_c: value }))) {
      setTemperature("");
      reload();
    }
  }

  async function cancelVisit(visitId: number) {
    if (await run(() => api(`/visits/${visitId}`, "DELETE"))) reload();
  }

  async function deleteChild() {
    if (await run(() => api(`/children/${id}`, "DELETE"))) navigate("/children");
  }

  if (!record) {
    return (
      <>
        <PageHead title="Health record" />
        <ErrorNote text={loadError} retry={reload} />
        {loadError ? <Link className="button outline" to="/children">My children</Link> : <Loading />}
      </>
    );
  }

  const { child, checks, visits } = record;
  const readings = record.readings.filter((r) => Date.now() - Date.parse(r.created_at) < WEEK_MS).slice(-MAX_POINTS);
  const direction = trend(readings);
  const known = CONDITIONS.filter((c) => c.value !== "allergy" && child.conditions.includes(c.value)).map((c) => c.label).join(", ");

  return (
    <>
      {family && family.children.length > 1 && (
        <nav className="chips switcher" aria-label="Children">
          {family.children.map((c) => (
            <Link key={c.id} className={`button ${c.id === child.id ? "primary" : "outline"}`} to={`/children/${c.id}`}
              aria-current={c.id === child.id ? "page" : undefined}>{c.name}</Link>
          ))}
        </nav>
      )}
      <PageHead title={`${child.name}’s health record`}>Every check, temperature reading and visit in one place.</PageHead>
      <ErrorNote text={error || loadError} />
      <div className="columns">
        <div className="record-main">
          <section className="card panel">
            <div className="section-head">
              <h3>Temperature this week</h3>
              {direction && <span className={`badge ${direction.tone}`}>{direction.label}</span>}
            </div>
            {readings.length ? <TemperatureChart readings={readings} />
              : <p className="empty">No readings this week. Add the first one below.</p>}
            <form className="reading-form" onSubmit={addReading} noValidate>
              <label htmlFor="reading">New reading</label>
              <div className="input">
                <input id="reading" inputMode="decimal" value={temperature} onChange={(e) => setTemperature(e.target.value)} /> °C
              </div>
              <button className="button outline">Add</button>
            </form>
          </section>
          <section className="card panel">
            <h3>Past checks</h3>
            {checks.length ? (
              <ul className="record-list">
                {checks.map((c) => {
                  const status = c.source === "photo" && c.level === "home"
                    ? { label: "Saved from chat", tone: "amber" } : LEVELS[c.level];
                  return (
                    <li key={c.id}>
                      <div><strong>{c.title}</strong><span className="small muted">{c.details} · {formatDate(c.created_at)}</span></div>
                      <span className={`badge ${status.tone}`}>{status.label}</span>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="empty">Nothing saved yet. Choose “Save to health record” on a result.</p>}
          </section>
          {visits.length > 0 && (
            <section className="card panel">
              <h3>Visits</h3>
              <ul className="record-list">
                {visits.map((v) => (
                  <li key={v.id}>
                    <div><strong>{v.doctor_name}</strong><span className="small muted">{formatDay(v.day)}, {v.time}</span></div>
                    <button className="link-button" onClick={() => cancelVisit(v.id)}>Cancel visit</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="result-side">
          <section className="card lavender">
            <div className="section-head"><h2 className="child-name">{child.name}</h2><Link className="text-link" to={`/children/${id}/edit`}>Edit</Link></div>
            <dl className="child-facts">
              <div><dt>Age</dt><dd>{formatAge(child.age_months)}</dd></div>
              <div><dt>Weight</dt><dd>{child.weight_kg} kg</dd></div>
              <div><dt>Known conditions</dt><dd>{known || "None"}</dd></div>
              <div><dt>Allergies</dt><dd>{child.conditions.includes("allergy") ? "Food allergy" : "None recorded"}</dd></div>
            </dl>
          </section>
          <section className="card blue promo">
            <h3>Feeling different today?</h3>
            <p>Run a new check and compare it with the last one.</p>
            <button className="button white" onClick={() => { startFor(child); navigate("/check/child"); }}>Start a new check</button>
          </section>
          <section className="card sky promo">
            <h3>Need a visit?</h3>
            <p className="muted">Choose a pediatrician and a time.</p>
            <Link className="button primary" to={`/doctors?child=${child.id}`}>Book a doctor</Link>
          </section>
          <div className="delete-data">
            {confirming ? (
              <>
                <p>Delete {child.name}’s profile, checks, readings and visits? This cannot be undone.</p>
                <div className="pills">
                  <button className="button red" onClick={deleteChild}>Delete</button>
                  <button className="button outline" onClick={() => setConfirming(false)}>Keep</button>
                </div>
              </>
            ) : <button className="link-button" onClick={() => setConfirming(true)}>Delete this child</button>}
          </div>
        </aside>
      </div>
    </>
  );
}
