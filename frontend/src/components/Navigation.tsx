import { Link, NavLink } from "react-router-dom";

export function Navigation() {
  return (
    <header className="navigation">
      <nav aria-label="Main">
        <NavLink to="/check/child">Symptom check</NavLink>
        <NavLink to="/assistant">AI assistant</NavLink>
        <NavLink to="/doctors">Doctors</NavLink>
        <NavLink to="/record">Health record</NavLink>
      </nav>
      <Link className="logo" to="/">PreDiagnose</Link>
      <Link className="button primary" to="/check/child">Start a check</Link>
    </header>
  );
}
