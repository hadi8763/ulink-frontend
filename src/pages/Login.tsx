import React, { FormEvent, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Login() {
  const { login, token, user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const from = loc?.state?.from?.pathname || "/";

  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!u.trim() || !p) { setErr("Please enter username and password."); return; }
    setBusy(true);
    const ok = await login(u.trim(), p);
    setBusy(false);
    if (!ok) { setErr("Invalid credentials."); return; }
    nav(from, { replace: true });
  };

  return (
    <div className="center-screen">
      <div className="card">
        <div className="logo-ring">
          <img src="/ulink-logo.png" alt="Ulink Assist" />
        </div>

        {!token ? (
          <>
            <div className="form-title">Welcome to Ulink Assist</div>
            <div className="form-sub">Sign in to continue</div>
            <form className="stack" onSubmit={submit}>
              <label>
                <div style={{ fontSize: 12, marginBottom: 6, color: "var(--muted)" }}>Username</div>
                <input className="input" value={u} onChange={(e) => setU(e.target.value)} autoFocus />
              </label>
              <label>
                <div style={{ fontSize: 12, marginBottom: 6, color: "var(--muted)" }}>Password</div>
                <input className="input" type="password" value={p} onChange={(e) => setP(e.target.value)} />
              </label>

              {err && <div style={{ color: "#ff9b9b", fontSize: 13 }}>{err}</div>}

              <button className="button primary" disabled={busy} type="submit">
                {busy ? "Signing in…" : "Sign in"}
              </button>
              <div className="row" style={{ fontSize: 12, color: "var(--muted)", width: "100%" }}>
                <span>Demo: <code>admin</code> / <code>password123</code></span>
                <Link to="/" style={{ opacity: .9 }}>Go home</Link>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="form-title">You're signed in</div>
            <div className="form-sub">User: <b>{user?.username}</b></div>
            <div className="stack">
              <Link to="/" className="button ghost" style={{ justifyContent: "center" }}>Go to Dashboard</Link>
              <button className="button primary" onClick={() => { logout(); nav("/login", { replace: true }); }}>
                Sign out & switch account
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}