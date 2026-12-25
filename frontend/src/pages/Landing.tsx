import { Link } from "react-router-dom";
import { Icon, type IconName } from "../components/icons";

const steps: { icon: IconName; title: string; text: string; tone: string }[] = [
  { icon: "child", title: "Child", text: "Age, weight and known conditions set the starting point.", tone: "panel" },
  { icon: "thermometer", title: "Symptoms", text: "Pick what you see. Danger signs are checked first.", tone: "lavender" },
  { icon: "sparkle", title: "Questions", text: "The system asks only what helps separate similar illnesses.", tone: "sky" },
  { icon: "shield", title: "Result", text: "Possible causes, urgency and a doctor you can book.", tone: "blue" },
];

const topics = [
  { id: "fever", label: "Fever", text: "When to wait and when to call a doctor", symptoms: "fever" },
  { id: "tummy", label: "Tummy ache", text: "Pain, vomiting and signs of dehydration", symptoms: "tummy_pain" },
  { id: "rash", label: "Rash and skin", text: "Allergy, infection or irritation: what the spots, itch and timing can suggest", symptoms: "rash" },
  { id: "cough", label: "Cough and breathing", text: "From a common cold to breathing that needs help today", symptoms: "cough" },
];

const doctors = [
  { id: "aigerim", name: "Dr. Aigerim Sadykova", role: "Pediatrician, 12 years of practice" },
  { id: "daniyar", name: "Dr. Daniyar Omarov", role: "Children’s ENT, 18 years of practice" },
  { id: "elena", name: "Dr. Elena Voronina", role: "Children’s pulmonologist, 24 years of practice" },
];

const photo = (name: string) => ({ backgroundImage: `url(/images/${name}.webp)` });

export function Landing() {
  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1 className="display">Know what to do when your child feels unwell</h1>
          <p className="lead">
            Answer a few questions about the symptoms. PreDiagnose shows what they may point to, how
            urgent it is and which doctor to see.
          </p>
          <Link className="button primary" to="/check/child">Start a symptom check</Link>
        </div>
        <div className="hero-cards">
          <div className="photo-card hero-main" style={photo("hero")}>
            <div className="pills">
              <span className="button white">Not sure what it is?</span>
              <Link className="button glass" to="/check/child">Check symptoms <Icon name="arrow" size={18} /></Link>
            </div>
          </div>
          <Link className="photo-card hero-small" style={photo("laptop")} to="/assistant">
            <h3>From home,<br />at any hour</h3>
          </Link>
          <Link className="photo-card hero-small hero-doctors" to="/doctors">
            <svg className="ribbon" viewBox="0 0 326 272" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
              <path d="M182-20c26 104 92 76 108 148 8 38 28 48 60 58" fill="none" stroke="#fff" strokeWidth="40" />
            </svg>
            <span className="avatars">
              {doctors.map((d) => <img key={d.id} src={`/images/avatar-${d.id}.webp`} alt="" />)}
            </span>
            <h3>Then a real<br />pediatrician</h3>
          </Link>
        </div>
      </section>

      <section className="why">
        <p className="eyebrow">– Why parents start here</p>
        <h2 className="why-title">A clear next step,<br /><span>not a search page</span></h2>
        <article className="note lavender why-age"><h3>Asks by age</h3><p>Questions for a baby differ from questions for a teenager</p></article>
        <article className="note panel why-danger"><h3>Spots danger signs</h3><p>Urgent symptoms lead straight to emergency advice</p></article>
        <img className="why-bear" src="/images/bear.webp" alt="" />
        <img className="why-visit" src="/images/visit.webp" alt="A doctor plays with a young patient" />
        <article className="note sky why-explains"><h3>Explains itself</h3><p>Each result lists the answers that led to it</p></article>
        <h2 className="why-care">Care for every age,<br />newborn to teen</h2>
      </section>

      <Link className="button primary wide" to="/check/child">Start a symptom check now</Link>

      <section>
        <div className="topics">
          <h2>What parents<br />ask about most</h2>
          {topics.map((t) => (
            <Link key={t.id} className={`photo-card topic topic-${t.id}`} style={photo(t.id)}
              to={`/check/child?symptom=${t.symptoms}`}>
              <span className="button glass">{t.label} <Icon name="arrow" size={18} /></span>
              <p>{t.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2>Four short steps<br /><span className="muted">to an answer</span></h2>
        <ol className="steps">
          {steps.map((s) => (
            <li key={s.title} className={s.tone}>
              <Icon name={s.icon} size={36} />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <div className="doctors-head">
          <h2>Our doctors<br /><span className="muted">review what you send</span></h2>
          <p>Your answers go to the pediatrician before the visit, so you do not have to start the story again.</p>
        </div>
        <img className="team" src="/images/team.webp" alt="Six doctors standing in a row" />
        <div className="doctor-cards">
          {doctors.map((d) => (
            <Link key={d.id} to={`/doctors?doctor=${d.id}`}>
              <div className="photo-card doctor" style={photo(`doctor-${d.id}`)}>
                <span className="button white">{d.name}</span>
                <span className="round-glass"><Icon name="arrow" size={20} /></span>
              </div>
              <p>{d.role}</p>
            </Link>
          ))}
        </div>
      </section>

      <footer>
        <div>
          <strong>PreDiagnose</strong>
          <p>Student demo. All names, doctors and results are fictional. PreDiagnose gives preliminary
            guidance and does not replace a doctor’s examination.</p>
        </div>
        <div>
          <p>In an emergency</p>
          <span className="footer-call">Call <a href="tel:103">103</a> or <a href="tel:112">112</a></span>
        </div>
      </footer>
    </div>
  );
}
