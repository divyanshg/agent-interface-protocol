import { useState, type FormEvent } from "react";
import { useAgentAction } from "agent-interface-protocol/react";
import { loginAction } from "./actions";
import { login, type Credentials } from "./authStore";

export function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const loginWithAgent = useAgentAction<Credentials>(loginAction, login);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try { await loginWithAgent({ username, password }); }
    catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { setPassword(""); setSubmitting(false); }
  }

  return <section style={{ maxWidth: 480, width: "100%", margin: "2rem auto", padding: 16, boxSizing: "border-box" }}>
    <h1>Sign in</h1>
    <p>Sign in to manage demo requests. An agent can also sign in using the connected bridge below.</p>
    <form onSubmit={(event) => void submit(event)} style={{ display: "grid", gap: 16, marginTop: 24, textAlign: "left" }}>
      <label>Username<input name="username" autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} style={{ display: "block", width: "100%", boxSizing: "border-box" }} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} style={{ display: "block", width: "100%", boxSizing: "border-box" }} /></label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
    </form>
    <p style={{ marginTop: 16 }}>Demo credentials only. Do not use a real password.</p>
  </section>;
}
