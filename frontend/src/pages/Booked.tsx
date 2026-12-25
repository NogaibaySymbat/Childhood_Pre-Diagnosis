import { Link, Navigate, useLocation } from "react-router-dom";
import { Bullets } from "../components/ui";
import type { Visit } from "./Doctors";

const FORMAT = { video: "by video call", clinic: "at the clinic", home: "at your home" };
const ADVICE = [
  "Write down the temperature morning and evening",
  "Note any new symptoms",
  "Bring a list of medicines already given",
  "Run the check again if something changes",
];

export const formatDay = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export function Booked() {
  const visit = useLocation().state as Visit | null;
  if (!visit) return <Navigate to="/record" replace />;
  return (
    <div className="columns booked">
      <section className="card blue">
        <h1>The visit is booked</h1>
        <p className="lead">
          {visit.doctor_name} will see {visit.child_name} on {formatDay(visit.day)} at {visit.time},{" "}
          {FORMAT[visit.format]}.{visit.has_check && " Your answers are saved with the booking."}
        </p>
        <img src="/images/bear.webp" alt="" />
        <div className="pills">
          <Link className="button white" to="/record">Open health record</Link>
          <Link className="button white" to="/">Back to home</Link>
        </div>
      </section>
      <aside className="card sky"><h3>Before the visit</h3><Bullets items={ADVICE} /></aside>
    </div>
  );
}
