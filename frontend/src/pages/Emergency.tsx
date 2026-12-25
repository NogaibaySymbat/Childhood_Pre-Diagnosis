import { useNavigate } from "react-router-dom";
import { useCheck } from "../CheckContext";
import { Bullets } from "../components/ui";

const ADVICE = [
  "Stay with your child and keep calm",
  "Let them sit in the position that makes breathing easiest",
  "Do not give food, drink or medicine unless the operator tells you to",
  "During a seizure, lay them on their side and put nothing in the mouth",
  "Keep the door unlocked and have a list of medicines and allergies ready",
];

export function Emergency() {
  const navigate = useNavigate();
  const { result } = useCheck().check;
  const reasons = result?.urgency.level === "emergency" ? result.urgency.reasons : [];
  return (
    <div className="emergency">
      <section className="card">
        <h1>Call an ambulance now</h1>
        {reasons.length > 0 && <p className="lead">Reason: {reasons.join(", ")}</p>}
        <div>
          <a className="emergency-number" href="tel:103" aria-label="Call 103">103</a>
          <p className="lead">or <a href="tel:112">112</a> from any phone. Do not wait for the online result.</p>
        </div>
      </section>
      <section className="card danger">
        <h2>While help is on the way</h2>
        <Bullets items={ADVICE} />
        <button className="button outline" onClick={() => navigate(-1)}>Go back</button>
      </section>
    </div>
  );
}
