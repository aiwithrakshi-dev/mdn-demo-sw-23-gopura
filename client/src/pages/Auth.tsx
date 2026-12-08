/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { lazy, Suspense, useState } from "react";
const GatewayScene = lazy(() => import("../components/GatewayScene"));
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, ShieldCheck, ArrowLeft } from "lucide-react";
import { Logo, Credit, Button, Field } from "../components/GopuraUI";
import { api } from "../lib/api";
import { HERO } from "./Landing";
export default function Auth() {
  const loc = useLocation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { token } = useParams();
  const signup = loc.pathname === "/signup";
  const forgot = loc.pathname === "/forgot-password";
  const reset = loc.pathname.startsWith("/reset-password/");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<any>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = await api(
        forgot
          ? "/auth/forgot-password"
          : reset
            ? "/auth/reset-password"
            : signup
              ? "/auth/signup"
              : "/auth/login",
        "POST",
        { email, password, name, token }
      );
      if (forgot || reset) {
        setNotice(d);
      } else {
        await qc.invalidateQueries();
        nav(
          d.user?.role === "platform_admin" || d.user?.platformRole === "admin"
            ? "/admin"
            : "/app"
        );
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const title = forgot
    ? "Reset your password"
    : reset
      ? "Choose a new password"
      : signup
        ? "Build through the gateway."
        : "Welcome back.";
  return (
    <div className="auth-page">
      <aside className="auth-visual">
        <Logo />
        <div className="auth-gateway">
          <Suspense
            fallback={
              <img
                src={HERO}
                alt="Granite gateway tower"
                width="800"
                height="600"
              />
            }
          >
            <GatewayScene
              fallback={
                <img
                  src={HERO}
                  alt="Granite gateway tower"
                  width="800"
                  height="600"
                />
              }
            />
          </Suspense>
        </div>
        <div>
          <h2>
            One key.
            <br />
            <span>India's business rails.</span>
          </h2>
          <p>
            Give your agents the tools they need.
            <br />
            Keep the credentials where they belong.
          </p>
        </div>
      </aside>
      <main id="main" className="auth-form-side">
        <div className="auth-form">
          <div className="eyebrow">
            <ShieldCheck size={14} /> YOUR SECURE WORKSPACE
          </div>
          <h1>{title}</h1>
          <p>
            {forgot
              ? "Enter your email. In demo mode, your reset link appears below."
              : reset
                ? "Use at least 10 characters with a letter and a number."
                : signup
                  ? "Create a workspace. No payment or API keys required."
                  : "Sign in to your Gopura workspace."}
          </p>
          <form onSubmit={submit}>
            {signup && (
              <Field label="Your name">
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </Field>
            )}
            {!reset && (
              <Field label="Email address">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@company.in"
                  required
                  autoComplete="email"
                />
              </Field>
            )}
            {!forgot && (
              <Field
                label="Password"
                hint={
                  signup
                    ? "At least 10 characters, with a letter and a number."
                    : undefined
                }
              >
                <div style={{ position: "relative" }}>
                  <input
                    type={show ? "text" : "password"}
                    minLength={signup || reset ? 10 : undefined}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    autoComplete={
                      signup || reset ? "new-password" : "current-password"
                    }
                    style={{ paddingRight: "var(--s10)" }}
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={show ? "Hide password" : "Show password"}
                    style={{ position: "absolute", right: 0, top: 0 }}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </Field>
            )}
            {!signup && !forgot && !reset && (
              <Link className="form-link" to="/forgot-password">
                Forgot password?
              </Link>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button loading={busy} type="submit">
              {forgot
                ? "Send reset link"
                : reset
                  ? "Save new password"
                  : signup
                    ? "Create workspace"
                    : "Sign in"}
              <ArrowRight size={16} />
            </Button>
          </form>
          {notice && (
            <div
              className="panel panel-body"
              style={{ marginTop: "var(--s6)" }}
            >
              <p>{notice.message || "Your request was received."}</p>
              {(notice.demoLink || notice.link || notice.resetLink) && (
                <>
                  <p className="muted">
                    Demo mode: this link would be emailed.
                  </p>
                  <Link
                    className="text-link"
                    to={notice.demoLink || notice.link || notice.resetLink}
                  >
                    Open reset link <ArrowRight size={14} />
                  </Link>
                </>
              )}
            </div>
          )}
          {forgot || reset ? (
            <p className="auth-alternative">
              <Link to="/login">
                <ArrowLeft size={14} /> Back to sign in
              </Link>
            </p>
          ) : (
            <p className="auth-alternative">
              {signup ? "Already have a workspace?" : "New to Gopura?"}{" "}
              <Link to={signup ? "/login" : "/signup"}>
                {signup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          )}
          {!forgot && !reset && !signup && (
            <div className="demo-accounts">
              <p>TRY A DEMO ACCOUNT</p>
              <div className="demo-chips">
                {[
                  ["Owner", "owner@navya.demo"],
                  ["Admin", "admin@navya.demo"],
                  ["Developer", "dev@navya.demo"],
                  ["Analyst", "analyst@navya.demo"],
                  ["Mysuru owner", "owner@mysuru.demo"],
                  ["Platform admin", "admin@gopura.demo"],
                ].map(([role, email]) => (
                  <button
                    key={email}
                    onClick={() => {
                      setEmail(email);
                      setPassword("Demo@12345");
                      setError("");
                    }}
                  >
                    {role}
                  </button>
                ))}
              </div>
              <small>Fictional demo workspaces · password: Demo@12345</small>
            </div>
          )}
        </div>
        <Credit />
      </main>
    </div>
  );
}
