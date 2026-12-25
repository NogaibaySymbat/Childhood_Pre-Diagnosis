import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText } from "../api";
import { useCheck } from "../CheckContext";
import { Field, fieldProps } from "../components/Field";
import { Choice, ErrorNote, Loading, PageHead } from "../components/ui";
import { useFamily, type Account } from "../FamilyContext";

const MIN_PASSWORD = 8;

function SignIn() {
  const { reload } = useFamily();
  const navigate = useNavigate();
  const [mode, setMode] = useState("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = mode === "register";

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (isNew && !name.trim()) found.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = "Enter an email, for example name@mail.com.";
    if (isNew && password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (!password) found.password = "Enter the password.";
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const login = { email: email.trim(), password };
      if (isNew) await api("/account", "POST", { ...login, name: name.trim() });
      else await api("/login", "POST", login);
      await reload();
      navigate("/children");
    } catch (reason) {
      setError(errorText(reason));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title={isNew ? "Create your account" : "Welcome back"}>
        Keep all your children in one place and open their records from any browser.
      </PageHead>
      <div className="columns">
        <form className="card panel stack" onSubmit={submit} onChange={() => setErrors({})} noValidate>
          <Choice name="mode" legend="Account" hideLegend value={mode} onChange={(value) => { setMode(value); setError(""); }}
            options={[{ value: "register", label: "Create account" }, { value: "login", label: "Sign in" }]} />
          {isNew && (
            <Field id="name" label="Your name" error={errors.name}>
              <input {...fieldProps("name", errors)} value={name} maxLength={40} autoComplete="name" onChange={(e) => setName(e.target.value)} />
            </Field>
          )}
          <Field id="email" label="Email" error={errors.email}>
            <input {...fieldProps("email", errors)} type="email" value={email} autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field id="password" label={isNew ? `Password (at least ${MIN_PASSWORD} characters)` : "Password"} error={errors.password}>
            <input {...fieldProps("password", errors)} type="password" value={password} maxLength={200}
              autoComplete={isNew ? "new-password" : "current-password"} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <div><button className="button primary" disabled={busy}>{isNew ? "Create account" : "Sign in"}</button></div>
          <ErrorNote text={error} />
        </form>
        <aside className="card lavender bear-card">
          <img src="/images/bear.webp" alt="" />
          <h3>Nothing gets lost</h3>
          <p className="muted">Children, checks and visits that you already saved in this browser will move to your account.</p>
        </aside>
      </div>
    </>
  );
}

function Profile({ account }: { account: Account }) {
  const { family, reload } = useFamily();
  const { reset } = useCheck();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function leave(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      reset();
      await reload();
      navigate("/");
    } catch (reason) {
      setError(errorText(reason));
    }
  }

  return (
    <>
      <PageHead title={account.name}>{account.email}</PageHead>
      <div className="columns">
        <section className="card panel stack">
          <h3>My children</h3>
          {family?.children.length ? (
            <ul className="record-list">
              {family.children.map((c) => (
                <li key={c.id}><strong>{c.name}</strong><Link className="text-link" to={`/children/${c.id}`}>Open record</Link></li>
              ))}
            </ul>
          ) : <p className="muted">You have not added a child yet.</p>}
          <div className="pills">
            <Link className="button primary" to="/children/new">Add a child</Link>
            <button className="button outline" onClick={() => leave(() => api("/logout", "POST"))}>Sign out</button>
          </div>
        </section>
        <aside className="card danger stack">
          <h3>Delete the account</h3>
          <p>This removes your account, all children, checks, chats and visits. It cannot be undone.</p>
          {confirming ? (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); leave(() => api("/account/delete", "POST", { password })); }}>
              <Field id="delete-password" label="Password">
                <input id="delete-password" type="password" value={password} autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <div className="pills">
                <button className="button red" disabled={!password}>Delete everything</button>
                <button type="button" className="button outline" onClick={() => setConfirming(false)}>Keep</button>
              </div>
            </form>
          ) : <div><button className="button outline" onClick={() => setConfirming(true)}>Delete account</button></div>}
        </aside>
        <div className="actions"><ErrorNote text={error} /></div>
      </div>
    </>
  );
}

export function AccountPage() {
  const { family, error, reload } = useFamily();
  if (!family) return error ? <ErrorNote text={error} retry={reload} /> : <Loading />;
  return family.account ? <Profile account={family.account} /> : <SignIn />;
}
