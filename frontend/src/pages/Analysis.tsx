import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api, errorText, type CheckResult } from "../api";
import { requestFrom, useCheck } from "../CheckContext";
import { ProgressSteps, useProgress } from "../components/Progress";
import { ErrorNote } from "../components/ui";

const STEPS = ["Danger signs checked", "Symptoms matched to age and duration", "Possible causes ranked"];

export function Analysis() {
  const { check, update } = useCheck();
  const [result, setResult] = useState<CheckResult>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();
  const request = requestFrom(check);

  useEffect(() => {
    if (!request) return;
    let active = true;
    setError("");
    api<CheckResult>("/checks", "POST", request).then(
      (value) => {
        if (!active) return;
        update({ result: value });
        // An emergency must not wait for the progress animation.
        if (value.urgency.level === "emergency") navigate("/emergency", { replace: true });
        else setResult(value);
      },
      (reason) => active && setError(errorText(reason)),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  const done = useProgress(STEPS.length, Boolean(result), () => navigate("/check/result", { replace: true }));
  if (!request) return <Navigate to="/check/child" replace />;

  return (
    <section className="analysis">
      <img src="/images/bear.webp" alt="" />
      <h1>Comparing {request.child.name}’s answers</h1>
      <div className="bar" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={done}>
        <span style={{ width: `${(done / STEPS.length) * 100}%` }} />
      </div>
      <ProgressSteps steps={STEPS} done={done} />
      <ErrorNote text={error} retry={() => setAttempt((n) => n + 1)} />
    </section>
  );
}
