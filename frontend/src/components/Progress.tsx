import { useEffect, useState } from "react";
import { Icon } from "./icons";

const STEP_MS = 600;

/** Reveal the finished steps one by one, then call onDone. */
export function useProgress(total: number, ready: boolean, onDone: () => void) {
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => (done < total ? setDone(done + 1) : onDone()), STEP_MS);
    return () => clearTimeout(timer);
  });
  return done;
}

export function ProgressSteps({ steps, done }: { steps: string[]; done: number }) {
  return (
    <ul className="progress-steps">
      {steps.map((step, i) => (
        <li key={step} className={i < done ? "done" : ""}>
          <span><Icon name="check" size={16} /></span>{step}
        </li>
      ))}
    </ul>
  );
}
