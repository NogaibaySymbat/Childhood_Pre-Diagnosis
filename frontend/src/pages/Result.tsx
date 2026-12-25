import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api, capitalize, errorText } from "../api";
import { requestFrom, useCheck } from "../CheckContext";
import { Stepper } from "../components/Stepper";
import { Bullets, ErrorNote, MatchRow, PageHead } from "../components/ui";
import { useFamily } from "../FamilyContext";

export function Result() {
  const { check, update } = useCheck();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { result, savedChildId } = check;
  const { reload } = useFamily();
  const request = requestFrom(check);
  if (!result || !request) return <Navigate to="/check/child" replace />;
  if (result.urgency.level === "emergency") return <Navigate to="/emergency" replace />;

  async function save() {
    setBusy(true);
    setError("");
    try {
      const { child_id } = await api<{ child_id: number }>("/record/checks", "POST", request);
      update({ savedChildId: child_id });
      reload();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  const { urgency, conditions } = result;
  const top = conditions[0];
  return (
    <>
      <Stepper current={3} />
      <PageHead title={result.title}>{result.summary}</PageHead>
      <div className="columns result">
        <div className="result-main">
          <section className="card panel">
            <h3>What it could be</h3>
            {conditions.length ? (
              <ol className="condition-list">
                {conditions.map((c) => (
                  <li key={c.id}><MatchRow condition={c} /><p className="muted">{c.explanation}</p></li>
                ))}
              </ol>
            ) : (
              <p className="condition-empty">
                These answers do not fit the conditions that this demo covers. Follow the urgency advice and
                ask a doctor if you are worried.
              </p>
            )}
          </section>
          <section className="card sky"><h3>What helps at home</h3><Bullets items={result.home_advice} /></section>
          <section className="card amber"><h3>See a doctor sooner if</h3><Bullets items={result.see_doctor_if} /></section>
        </div>
        <aside className="result-side">
          <section className={`card urgency ${urgency.level === "today" ? "urgent" : "blue"}`}>
            <p>How urgent</p>
            <h2>{urgency.title}</h2>
            <p>{urgency.text}</p>
            <Link className="button white" to={`/doctors${top ? `?condition=${top.id}` : ""}`}>Book a visit</Link>
          </section>
          <section className="card lavender">
            <h3>Why this result</h3>
            <dl className="facts">
              {conditions.slice(0, 2).map((c) => (
                <div key={c.id}><dt>Points to {c.name.charAt(0).toLowerCase() + c.name.slice(1)}</dt><dd>{capitalize(c.supporting.join(", "))}</dd></div>
              ))}
              {urgency.reasons.length > 0 && <div><dt>Raises the urgency</dt><dd>{urgency.reasons.join(", ")}</dd></div>}
              <div><dt>Lowers the risk</dt><dd>{capitalize(result.lowers_risk.join(", "))}</dd></div>
            </dl>
          </section>
        </aside>
        <div className="actions start">
          <Link className="button outline" to="/check/questions">Change answers</Link>
          {savedChildId ? (
            <Link className="button outline" to={`/children/${savedChildId}`}>Saved. Open health record</Link>
          ) : (
            <button className="button outline" onClick={save} disabled={busy}>Save to health record</button>
          )}
          <ErrorNote text={error} />
        </div>
      </div>
    </>
  );
}
