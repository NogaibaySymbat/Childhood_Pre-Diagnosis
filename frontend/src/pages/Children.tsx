import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText, formatAge } from "../api";
import { useCheck } from "../CheckContext";
import { ErrorNote, Loading, PageHead } from "../components/ui";
import { formatDate, LEVELS, useFamily, type ChildSummary } from "../FamilyContext";
import { formatDay } from "./Booked";

function ChildCard({ child }: { child: ChildSummary }) {
  const navigate = useNavigate();
  const { startFor } = useCheck();
  const { last_check: check, last_reading: reading, next_visit: visit } = child;
  const status = check ? LEVELS[check.level] : { label: "No checks yet", tone: "lavender" };
  return (
    <article className="card panel child-card">
      <div className="section-head">
        <div><h2>{child.name}</h2><p className="muted">{formatAge(child.age_months)}, {child.weight_kg} kg</p></div>
        <span className={`badge ${status.tone}`}>{status.label}</span>
      </div>
      <dl className="facts">
        <div><dt>Last check</dt><dd>{check ? `${check.title}, ${formatDate(check.created_at)}` : "None saved"}</dd></div>
        <div><dt>Last temperature</dt><dd>{reading ? `${reading.temperature_c.toFixed(1)} °C, ${formatDate(reading.created_at)}` : "None saved"}</dd></div>
        <div><dt>Next visit</dt><dd>{visit ? `${visit.doctor_name}, ${formatDay(visit.day)}, ${visit.time}` : "None booked"}</dd></div>
      </dl>
      <div className="pills">
        <Link className="button primary" to={`/children/${child.id}`}>Open record</Link>
        <button className="button outline" onClick={() => { startFor(child); navigate("/check/child"); }}>Start a check</button>
      </div>
    </article>
  );
}

export function Children() {
  const { family, error: loadError, reload } = useFamily();
  const { reset } = useCheck();
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function run(path: string) {
    setError("");
    try {
      await api(path, "DELETE");
      await reload();
      return true;
    } catch (reason) {
      setError(errorText(reason));
      return false;
    }
  }

  if (!family) return <><PageHead title="My children" /><ErrorNote text={loadError} retry={reload} />{!loadError && <Loading />}</>;
  const { account, children, otherVisits } = family;
  return (
    <>
      <PageHead title="My children">How each child is doing, with checks, temperature and visits in one place.</PageHead>
      {!account && (
        <section className="card blue guest-note">
          <div><h3>Save this for good</h3><p>Without an account, the records stay only in this browser.</p></div>
          <Link className="button white" to="/account">Create an account</Link>
        </section>
      )}
      <ErrorNote text={error || loadError} />
      <div className="child-cards">
        {children.map((child) => <ChildCard key={child.id} child={child} />)}
        <Link className="card lavender add-child" to="/children/new">
          <span aria-hidden="true">+</span><h3>Add a child</h3><p className="muted">Name, birth date and weight</p>
        </Link>
      </div>
      {otherVisits.length > 0 && (
        <section className="card panel other-visits">
          <h3>Other visits</h3>
          <ul className="record-list">
            {otherVisits.map((v) => (
              <li key={v.id}>
                <div><strong>{v.doctor_name}</strong><span className="small muted">{formatDay(v.day)}, {v.time} · {v.child_name}</span></div>
                <button className="link-button" onClick={() => run(`/visits/${v.id}`)}>Cancel visit</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!account && (children.length > 0 || otherVisits.length > 0) && (
        <div className="delete-data">
          {confirming ? (
            <>
              <p>Delete all children, checks, chats and visits in this browser? This cannot be undone.</p>
              <div className="pills">
                <button className="button red" onClick={async () => { if (await run("/record")) { reset(); setConfirming(false); } }}>Delete everything</button>
                <button className="button outline" onClick={() => setConfirming(false)}>Keep</button>
              </div>
            </>
          ) : <button className="link-button" onClick={() => setConfirming(true)}>Delete all data</button>}
        </div>
      )}
    </>
  );
}
