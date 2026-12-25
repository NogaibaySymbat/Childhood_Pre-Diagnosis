const STEPS = ["Child", "Symptoms", "Questions", "Result"];

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="stepper" aria-label="Steps">
      {STEPS.map((step, i) => (
        <li key={step} className={i <= current ? "done" : ""} aria-current={i === current ? "step" : undefined}>
          {step}
        </li>
      ))}
    </ol>
  );
}
