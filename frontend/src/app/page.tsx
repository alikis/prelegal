"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signin");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => router.push("/platform"), 600);
  }

  return (
    <div style={s.page}>
      <div style={s.left}>
        <div style={s.brand}>prelegal</div>
        <h1 style={s.headline}>Draft legal agreements<br />in minutes, not days.</h1>
        <p style={s.sub}>AI-guided document drafting for NDAs, service agreements, partnerships, and more. Built on Common Paper standard templates.</p>
        <div style={s.bullets}>
          {["12 document types supported", "AI chat fills in every field", "Download ready-to-sign drafts"].map(t => (
            <div key={t} style={s.bullet}>
              <span style={s.bulletDot} />
              {t}
            </div>
          ))}
        </div>
      </div>
      <div style={s.right}>
        <div style={s.card}>
          <div style={s.tabs}>
            <button onClick={() => setTab("signin")} style={tab === "signin" ? s.tabActive : s.tab}>Sign in</button>
            <button onClick={() => setTab("signup")} style={tab === "signup" ? s.tabActive : s.tab}>Create account</button>
          </div>
          <form onSubmit={handleSubmit} style={s.form}>
            {tab === "signup" && (
              <div style={s.field}>
                <label style={s.label}>Full name</label>
                <input style={s.input} type="text" placeholder="Alex Johnson" required />
              </div>
            )}
            <div style={s.field}>
              <label style={s.label}>Email</label>
              <input style={s.input} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required />
            </div>
            <div style={s.field}>
              <label style={s.label}>Password</label>
              <input style={s.input} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button type="submit" disabled={loading} style={loading ? s.btnLoading : s.btn}>
              {loading ? "Signing in…" : tab === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
          <p style={s.disclaimer}>
            Documents generated are drafts only and subject to legal review.
          </p>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh", display: "flex",
    background: "#f8fafc",
  },
  left: {
    flex: 1, background: "#032147", color: "#fff",
    padding: "4rem 5rem", display: "flex", flexDirection: "column",
    justifyContent: "center",
  },
  brand: {
    fontSize: "1.5rem", fontWeight: 800, color: "#ecad0a",
    letterSpacing: "-0.5px", marginBottom: "3rem",
  },
  headline: {
    fontSize: "2.5rem", fontWeight: 700, lineHeight: 1.2,
    color: "#fff", margin: "0 0 1.25rem",
  },
  sub: {
    fontSize: "1rem", color: "rgba(255,255,255,0.65)",
    lineHeight: 1.7, maxWidth: "420px", margin: "0 0 2.5rem",
  },
  bullets: { display: "flex", flexDirection: "column", gap: "0.75rem" },
  bullet: {
    display: "flex", alignItems: "center", gap: "0.75rem",
    fontSize: "0.95rem", color: "rgba(255,255,255,0.8)",
  },
  bulletDot: {
    width: "8px", height: "8px", borderRadius: "50%",
    background: "#ecad0a", flexShrink: 0,
  },
  right: {
    width: "480px", display: "flex", alignItems: "center",
    justifyContent: "center", padding: "3rem 2rem",
    background: "#f8fafc",
  },
  card: {
    background: "#fff", borderRadius: "14px", padding: "2.5rem",
    width: "100%", maxWidth: "380px",
    boxShadow: "0 4px 24px rgba(3,33,71,0.09), 0 1px 4px rgba(3,33,71,0.05)",
  },
  tabs: {
    display: "flex", borderBottom: "2px solid #f0f4f8", marginBottom: "1.75rem",
  },
  tab: {
    flex: 1, padding: "0.6rem", background: "none", border: "none",
    fontSize: "0.9rem", fontWeight: 500, color: "#888", cursor: "pointer",
    borderBottom: "2px solid transparent", marginBottom: "-2px",
  },
  tabActive: {
    flex: 1, padding: "0.6rem", background: "none", border: "none",
    fontSize: "0.9rem", fontWeight: 600, color: "#032147", cursor: "pointer",
    borderBottom: "2px solid #032147", marginBottom: "-2px",
  },
  form: { display: "flex", flexDirection: "column", gap: "1.1rem" },
  field: { display: "flex", flexDirection: "column", gap: "0.35rem" },
  label: { fontSize: "0.82rem", fontWeight: 600, color: "#374151", letterSpacing: "0.01em" },
  input: {
    padding: "0.65rem 0.875rem", borderRadius: "8px",
    border: "1.5px solid #e5e7eb", fontSize: "0.9rem", color: "#032147",
    outline: "none", background: "#fff",
  },
  btn: {
    marginTop: "0.5rem", padding: "0.75rem",
    background: "#753991", color: "#fff", border: "none",
    borderRadius: "8px", fontSize: "0.95rem", fontWeight: 600,
    cursor: "pointer",
  },
  btnLoading: {
    marginTop: "0.5rem", padding: "0.75rem",
    background: "#9b59b6", color: "#fff", border: "none",
    borderRadius: "8px", fontSize: "0.95rem", fontWeight: 600,
    cursor: "not-allowed", opacity: 0.75,
  },
  disclaimer: {
    marginTop: "1.5rem", fontSize: "0.75rem", color: "#9ca3af",
    textAlign: "center", lineHeight: 1.5,
  },
};
