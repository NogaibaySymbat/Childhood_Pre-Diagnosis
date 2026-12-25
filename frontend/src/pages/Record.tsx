import { useCallback, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, errorText, formatAge, type Child, type Level } from "../api";
import { useCheck } from "../CheckContext";
import { TemperatureChart, type Reading } from "../components/TemperatureChart";
import { ErrorNote, Loading, PageHead } from "../components/ui";
import { useLoad } from "../useLoad";
import { formatDay } from "./Booked";

interface SavedCheck { id: number; created_at: string; source: "check" | "photo"; title: string; details: string; level: Level }
interface HealthRecord {
  child: Child | null;
  checks: SavedCheck[];
  readings: Reading[];
  visits: { id: number; doctor_name: string; day: string; time: string; child_name: string }[];
}

const CONDITIONS: Record<string, string> = {
  asthma: "Asthma", diabetes: "Diabetes", heart: "Heart condition", born_early: "Born early", immunity: "Weak immunity",
};
const LEVEL: Record<Level, { label: string; tone: string }> = {
  home: { label: "Care at home", tone: "green" },
  soon: { label: "Visit advised", tone: "amber" },
  today: { label: "See a doctor today", tone: "amber" },
  emergency: { label: "Emergency advice", tone: "danger" },
};
const MAX_POINTS = 7;
const WEEK_MS = 7 * 86_400_000;

function trend(readings: Reading[]) {
  if (readings.length < 2) return null;
  const change = readings[readings.length - 1].temperature_c - readings[readings.length - 2].temperature_c;
  if (change <= -0.2) return { label: "Coming down", tone: "green" };
  if (change >= 0.2) return { label: "Going up", tone: "amber" };
  return { label: "Steady", tone: "lavender" };
}

export function Record() {
  const load = useCallback(() => api<HealthRecord>("/record"), []);
  const { data: record, error: loadError, reload } = useLoad(load);
  const { reset } = useCheck();
  const [temperature, setTemperature] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      reload();
      return true;
    } catch (reason) {
      setError(errorText(reason));
      return false;
    }
  }

  async function addReading(event: FormEvent) {
    event.preventDefault();
    const value = Number(temperature.replace(",", "."));
    if (!temperature.trim() || !(value >= 30 && value <= 43)) {
      setError("Enter a temperature from 30 to 43 °C.");
      return;
    }
    if (await run(() => api("/record/readings", "POST", { temperature_c: value }))) setTemperature("");
  }

  async function deleteAll() {
    if (await run(() => api("/record", "DELETE"))) {
      reset();
      setConfirming(false);
    }
  }

  if (!record) return <><PageHead title="Health record" /><ErrorNote text={loadError} retry={reload} />{!loadError && <Loading />}</>;

  const { child, checks, visits } = record;
  const readings = record.readings
    .filter((r) => Date.now() - Date.parse(r.created_at) < WEEK_MS).slice(-MAX_POINTS);
  const direction = trend(readings);
  const known = child?.conditions.filter((c) => c !== "allergy").map((c) => CONDITIONS[c]).join(", ");
  const isEmpty = !child && !checks.length && !record.readings.length && !visits.length;

  return (
    <>
      <PageHead title={child ? `${child.name}’s health record` : "Health record"}>
        Every check, temperature reading and visit in one place.
      </PageHead>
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
                    ? { label: "Saved from chat", tone: "amber" } : LEVEL[c.level];
                  return (
                    <li key={c.id}>
                      <div><strong>{c.title}</strong><span className="small muted">{c.details} · {new Date(c.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span></div>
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
                    <div><strong>{v.doctor_name}</strong><span className="small muted">{formatDay(v.day)}, {v.time} · {v.child_name}</span></div>
                    <button className="link-button" onClick={() => run(() => api(`/visits/${v.id}`, "DELETE"))}>Cancel visit</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="result-side">
          {child && (
            <section className="card lavender">
              <h2 className="child-name">{child.name}</h2>
              <dl className="child-facts">
                <div><dt>Age</dt><dd>{formatAge(child.age_months)}</dd></div>
                <div><dt>Weight</dt><dd>{child.weight_kg} kg</dd></div>
                <div><dt>Known conditions</dt><dd>{known || "None"}</dd></div>
                <div><dt>Allergies</dt><dd>{child.conditions.includes("allergy") ? "Food allergy" : "None recorded"}</dd></div>
              </dl>
            </section>
          )}
          <section className="card blue promo">
            <h3>Feeling different today?</h3>
            <p>Run a new check and compare it with the last one.</p>
            <Link className="button white" to="/check/child">Start a new check</Link>
          </section>
          <section className="card sky promo">
            <h3>Need a visit?</h3>
            <p className="muted">Choose a pediatrician and a time.</p>
            <Link className="button primary" to="/doctors">Book a doctor</Link>
          </section>
          {!isEmpty && (
            <div className="delete-data">
              {confirming ? (
                <>
                  <p>Delete this record, all chats and booked visits? This cannot be undone.</p>
                  <button className="button red" onClick={deleteAll}>Delete everything</button>{" "}
                  <button className="button outline" onClick={() => setConfirming(false)}>Keep</button>
                </>
              ) : <button className="link-button" onClick={() => setConfirming(true)}>Delete all data</button>}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
