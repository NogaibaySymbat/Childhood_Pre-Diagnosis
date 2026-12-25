import { Link, NavLink, useLocation } from "react-router-dom";
import { useFamily } from "../FamilyContext";

export function Navigation() {
  const { family } = useFamily();
  const inCheck = useLocation().pathname.startsWith("/check");
  return (
    <header className="navigation">
      <nav aria-label="Main">
        <Link to="/check/child" className={inCheck ? "active" : ""}>Symptom check</Link>
        <NavLink to="/assistant">AI assistant</NavLink>
        <NavLink to="/doctors">Doctors</NavLink>
        <NavLink to="/children">My children</NavLink>
      </nav>
      <Link className="logo" to="/">PreDiagnose</Link>
      <div className="nav-actions">
        <NavLink className="account-link" to="/account">{family?.account?.name ?? "Sign in"}</NavLink>
        <Link className="button primary" to="/check/child">Start a check</Link>
      </div>
    </header>
  );
}
