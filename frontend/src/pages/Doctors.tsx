import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError, errorText } from "../api";
import { requestFrom, useCheck } from "../CheckContext";
import { Choice, ErrorNote, Loading, PageHead } from "../components/ui";
import { useLoad } from "../useLoad";

interface Doctor { id: string; name: string; role: string; years: number; recommended: boolean }
export interface Visit {
  id: number;
  doctor_name: string;
  day: string;
  time: string;
  format: "video" | "clinic" | "home";
  child_name: string;
  has_check: boolean;
}

const BOOKING_DAYS = 30;

/** Dates follow the clinic's time in Kazakhstan, as the server does. */
function clinicDay(offset: number) {
  const date = new Date(Date.now() + offset * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Etc/GMT-5" }).format(date);
}

export function Doctors() {
  const [params] = useSearchParams();
  const { check } = useCheck();
  const navigate = useNavigate();
  const request = check.result ? requestFrom(check) : null;
  const condition = params.get("condition") ?? check.result?.conditions[0]?.id ?? "";

  const loadDoctors = useCallback(
    () => api<Doctor[]>(`/doctors${condition ? `?condition=${encodeURIComponent(condition)}` : ""}`),
    [condition],
  );
  const { data: doctors, error: loadError, reload } = useLoad(loadDoctors);

  const [chosenDoctor, setDoctor] = useState(params.get("doctor") ?? "");
  const [dayChoice, setDayChoice] = useState("tomorrow");
  const [laterDay, setLaterDay] = useState(clinicDay(2));
  const [times, setTimes] = useState<{ all: string[]; free: string[] }>();
  const [time, setTime] = useState<string>();
  const [format, setFormat] = useState("clinic");
  const [name, setName] = useState(check.child?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const doctor = doctors?.find((d) => d.id === chosenDoctor) ?? doctors?.find((d) => d.recommended);
  const doctorId = doctor?.id;
  const day = dayChoice === "today" ? clinicDay(0) : dayChoice === "tomorrow" ? clinicDay(1) : laterDay;

  useEffect(() => {
    if (!doctorId || !day) return;
    let active = true;
    setTimes(undefined);
    setTime(undefined);
    api<{ all: string[]; free: string[] }>(`/doctors/${doctorId}/times?day=${day}`).then(
      (value) => active && setTimes(value),
      (reason) => active && setError(errorText(reason)),
    );
    return () => {
      active = false;
    };
  }, [doctorId, day, refresh]);

  async function book() {
    if (!name.trim()) return setError("Enter the child’s name.");
    if (!time) return setError("Choose a time.");
    setBusy(true);
    setError("");
    try {
      const visit = await api<Visit>("/visits", "POST", {
        doctor_id: doctorId, day, time, format, child_name: name.trim(), check: request,
      });
      navigate("/booked", { state: visit });
    } catch (reason) {
      setError(errorText(reason));
      if (reason instanceof ApiError) setRefresh((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title={check.child ? `Who should see ${check.child.name}?` : "Who should see your child?"}>
        {request ? "Your answers are attached to the booking, so you do not have to repeat them."
          : "Choose a doctor and a time. You can run a symptom check first to attach your answers."}
      </PageHead>
      <ErrorNote text={loadError} retry={reload} />
      {!doctors && !loadError && <Loading />}
      {doctors && (
        <div className="columns">
          <div className="booking-main">
            <fieldset className="card panel">
              <legend className="visually-hidden">Choose a doctor</legend>
              <h3 aria-hidden="true">Choose a doctor</h3>
              <div className="doctor-list">
                {doctors.map((d) => (
                  <label key={d.id} className="doctor-option">
                    <input type="radio" name="doctor" checked={d.id === doctorId} onChange={() => setDoctor(d.id)} />
                    <img src={`/images/avatar-${d.id}.webp`} alt="" />
                    <span><strong>{d.name}</strong><span className="muted">{d.role}, {d.years} years of practice</span></span>
                    {d.recommended && <span className="badge green">Recommended</span>}
                  </label>
                ))}
              </div>
            </fieldset>
            <section className="card lavender">
              <h3>How would you like to meet?</h3>
              <Choice name="format" legend="Visit format" hideLegend value={format} onChange={setFormat} options={[
                { value: "video", label: "Video call" }, { value: "clinic", label: "At the clinic" },
                { value: "home", label: "Home visit" },
              ]} />
            </section>
          </div>
          <aside className="card sky time-card">
            <h3>Choose a time</h3>
            <Choice name="day" legend="Day" hideLegend value={dayChoice} onChange={setDayChoice} options={[
              { value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" },
              { value: "later", label: "Later" },
            ]} />
            {dayChoice === "later" && (
              <label className="input">
                <span className="visually-hidden">Date</span>
                <input type="date" value={laterDay} min={clinicDay(2)} max={clinicDay(BOOKING_DAYS)}
                  onChange={(e) => setLaterDay(e.target.value)} />
              </label>
            )}
            {times ? (
              <>
                <Choice name="time" legend="Time" hideLegend className="times" value={time} onChange={setTime}
                  options={times.all.map((t) => ({ value: t, label: t, disabled: !times.free.includes(t) }))} />
                {!times.free.length && <p>No free times on this day. Choose another day.</p>}
              </>
            ) : <Loading />}
            {!check.child && (
              <div>
                <label className="label" htmlFor="visit-name">Child’s name</label>
                <div className="input">
                  <input id="visit-name" value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} />
                </div>
              </div>
            )}
            {request && (
              <p className="muted">
                Saved with the booking: symptoms, answers, temperature and the child’s details.
              </p>
            )}
            <button className="button primary" onClick={book} disabled={busy || !times}>Confirm the visit</button>
            <ErrorNote text={error} />
          </aside>
          <div className="actions">
            {check.result ? <Link className="button outline" to="/check/result">Back to the result</Link>
              : <Link className="button outline" to="/">Back to home</Link>}
          </div>
        </div>
      )}
    </>
  );
}
