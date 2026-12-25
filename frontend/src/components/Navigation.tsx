import { Link, NavLink, useLocation } from "react-router-dom";

export function Navigation() {
  const inCheck = useLocation().pathname.startsWith("/check");
  return (
    <header className="navigation">
      <nav aria-label="Main">
        <Link to="/check/child" className={inCheck ? "active" : ""}>Symptom check</Link>
        <NavLink to="/assistant">AI assistant</NavLink>
        <NavLink to="/doctors">Doctors</NavLink>
        <NavLink to="/record">Health record</NavLink>
      </nav>
      <Link className="logo" to="/">PreDiagnose</Link>
      <Link className="button primary" to="/check/child">Start a check</Link>
    </header>
  );
}
