import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { capitalize, formatAge, getCatalog } from "../api";
import { useCheck } from "../CheckContext";
import { Stepper } from "../components/Stepper";
import { Choice, ErrorNote, PageHead } from "../components/ui";
import { useLoad } from "../useLoad";

const DURATION = { today: "since today", "2_3": "for 2–3 days", "4_plus": "for 4 days or more" };

export function QuestionsStep() {
  const { check, update } = useCheck();
  const { data: catalog } = useLoad(getCatalog);
  const [showMissing, setShowMissing] = useState(false);
  const navigate = useNavigate();
  const { child, symptoms, questions, answers } = check;
  if (!child) return <Navigate to="/check/child" replace />;
  if (!questions.length) return <Navigate to="/check/symptoms" replace />;

  const missing = questions.filter((q) => !answers[q.id]);
  const names = catalog?.symptom_groups.flatMap((g) => g.symptoms).filter((s) => symptoms.includes(s.id));

  function submit() {
    if (missing.length) {
      setShowMissing(true);
      document.getElementById(`question-${missing[0].id}`)?.scrollIntoView({ block: "center" });
      return;
    }
    navigate("/check/analysis");
  }

  return (
    <>
      <Stepper current={2} />
      <PageHead title="A few details to tell them apart">These questions are chosen from the symptoms you picked.</PageHead>
      <div className="columns">
        <div className="question-list">
          {questions.map((q) => (
            <section key={q.id} id={`question-${q.id}`} className="card panel question">
              <h3>{q.text}</h3>
              <p className="muted">{q.help}</p>
              <Choice name={q.id} legend={q.text} hideLegend value={answers[q.id]} options={q.options}
                onChange={(value) => update({ answers: { ...answers, [q.id]: value }, result: undefined, savedChildId: undefined })} />
              {showMissing && !answers[q.id] && <p className="field-error">Answer this question.</p>}
            </section>
          ))}
        </div>
        <aside className="card sky">
          <h3>What we know so far</h3>
          <dl className="facts">
            <div><dt>Child</dt><dd>{child.name}, {formatAge(child.age_months)}, {child.weight_kg} kg</dd></div>
            <div>
              <dt>Temperature</dt>
              <dd>{child.temperature_c === null ? "Not measured" : `${child.temperature_c} °C`}</dd>
            </div>
            <div><dt>Symptoms</dt><dd>{names && capitalize(names.map((s) => s.text).join(", "))}, {DURATION[child.duration]}</dd></div>
            <div><dt>Danger signs</dt><dd>None reported. <Link className="text-link" to="/emergency">Report one now</Link></dd></div>
          </dl>
        </aside>
        <div className="actions">
          <Link className="button outline" to="/check/symptoms">Back</Link>
          <button className="button primary" onClick={submit}>See the result</button>
          <ErrorNote text={showMissing && missing.length ? "Some questions still need an answer." : ""} />
        </div>
      </div>
    </>
  );
}
