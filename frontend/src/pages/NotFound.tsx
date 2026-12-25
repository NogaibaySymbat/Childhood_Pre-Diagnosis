import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <section className="page-head">
      <h1>This page does not exist</h1>
      <Link className="button primary" to="/">Back to home</Link>
    </section>
  );
}
