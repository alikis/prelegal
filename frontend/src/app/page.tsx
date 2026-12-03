"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push("/platform");
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>prelegal</div>
        <p style={styles.tagline}>Draft legal agreements with AI assistance</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label} htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              style={styles.input}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label} htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={styles.input}
            />
          </div>
          <button type="submit" style={styles.button}>Sign In</button>
        </form>
        <p style={styles.signup}>
          Don&apos;t have an account?{" "}
          <a href="#" style={styles.link}>Sign up</a>
        </p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #032147 0%, #209dd7 100%)",
    padding: "1rem",
  },
  card: {
    background: "#ffffff",
    borderRadius: "12px",
    padding: "2.5rem",
    width: "100%",
    maxWidth: "400px",
    boxShadow: "0 20px 60px rgba(3, 33, 71, 0.2)",
  },
  logo: {
    fontSize: "2rem",
    fontWeight: 800,
    color: "#032147",
    letterSpacing: "-0.5px",
    marginBottom: "0.25rem",
  },
  tagline: {
    color: "#888888",
    fontSize: "0.875rem",
    marginBottom: "2rem",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.25rem",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "0.4rem",
  },
  label: {
    fontSize: "0.875rem",
    fontWeight: 600,
    color: "#032147",
  },
  input: {
    padding: "0.65rem 0.875rem",
    borderRadius: "8px",
    border: "1.5px solid #e2e8f0",
    fontSize: "0.95rem",
    color: "#032147",
    outline: "none",
    transition: "border-color 0.15s",
  },
  button: {
    marginTop: "0.5rem",
    padding: "0.75rem",
    background: "#753991",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontSize: "1rem",
    fontWeight: 600,
    cursor: "pointer",
    transition: "background 0.15s",
  },
  signup: {
    marginTop: "1.5rem",
    textAlign: "center",
    fontSize: "0.875rem",
    color: "#888888",
  },
  link: {
    color: "#209dd7",
    textDecoration: "none",
    fontWeight: 600,
  },
};
