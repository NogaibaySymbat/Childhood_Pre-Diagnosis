import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, errorText, getCatalog, type Question } from "../api";
import { useCheck } from "../CheckContext";
import { Icon } from "../components/icons";
import { Stepper } from "../components/Stepper";
import { ErrorNote, Loading, MultiChoice, PageHead } from "../components/ui";
import { useLoad } from "../useLoad";

export function SymptomsStep() {
  const { check, update } = useCheck();
  const { data: catalog, error: loadError, reload } = useLoad(getCatalog);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { child, symptoms } = check;
  if (!child) return <Navigate to="/check/child" replace />;

  async function next() {
    if (!symptoms.length) {
      setError("Choose at least one symptom.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const questions = await api<Question[]>("/questions", "POST", { child, symptoms });
      const answers = Object.fromEntries(
        questions.filter((q) => q.id in check.answers).map((q) => [q.id, check.answers[q.id]]),
      );
      update({ questions, answers, result: undefined, savedChildId: undefined });
      navigate("/check/questions");
    } catch (reason) {
      setError(errorText(reason));
      setBusy(false);
    }
  }

  return (
    <>
      <Stepper current={1} />
      <PageHead title={`What do you notice in ${child.name}?`}>Tap everything you see. You can change it later.</PageHead>
      <ErrorNote text={loadError} retry={reload} />
      {!catalog && !loadError && <Loading />}
      {catalog && (
        <div className="columns">
          <div className="card panel stack">
            {catalog.symptom_groups.map((group) => (
              <MultiChoice key={group.title} heading legend={group.title} values={symptoms}
                onChange={(values) => update({ symptoms: values })}
                options={group.symptoms.map((s) => ({ value: s.id, label: s.label }))} />
            ))}
          </div>
          <aside className="card danger danger-card">
            <Icon name="warning" size={36} />
            <h3>Is any of this happening now?</h3>
            <ul>{catalog.danger_signs.map((sign) => <li key={sign.id}>{sign.text}</li>)}</ul>
            <Link className="button red" to="/emergency">Yes, get help now</Link>
          </aside>
          <div className="actions">
            <Link className="button outline" to="/check/child">Back</Link>
            <button className="button primary" onClick={next} disabled={busy}>Continue to questions</button>
            <ErrorNote text={error} />
          </div>
        </div>
      )}
    </>
  );
}
