"use client";

import { useRouter } from "next/navigation";

export default function PlatformPage() {
  const router = useRouter();

  function handleSignOut() {
    router.push("/");
  }

  return (
    <div style={styles.shell}>
      <nav style={styles.nav}>
        <span style={styles.navLogo}>prelegal</span>
        <button onClick={handleSignOut} style={styles.signOut}>Sign out</button>
      </nav>
      <div style={styles.body}>
        <aside style={styles.sidebar}>
          <div style={styles.sidebarItem}>Documents</div>
          <div style={styles.sidebarItem}>Templates</div>
          <div style={styles.sidebarItem}>Settings</div>
        </aside>
        <main style={styles.main}>
          <h1 style={styles.heading}>Welcome to Prelegal</h1>
          <p style={styles.sub}>Your AI-powered legal agreement platform is coming soon.</p>
        </main>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  shell: {
    display: "flex",
    flexDirection: "column",
    minHeight: "100vh",
    background: "#f5f7fa",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 2rem",
    height: "60px",
    background: "#032147",
    color: "#ffffff",
  },
  navLogo: {
    fontSize: "1.4rem",
    fontWeight: 800,
    letterSpacing: "-0.5px",
    color: "#ecad0a",
  },
  signOut: {
    background: "transparent",
    border: "1.5px solid rgba(255,255,255,0.3)",
    color: "#ffffff",
    padding: "0.4rem 1rem",
    borderRadius: "6px",
    fontSize: "0.875rem",
    cursor: "pointer",
  },
  body: {
    display: "flex",
    flex: 1,
  },
  sidebar: {
    width: "220px",
    background: "#ffffff",
    borderRight: "1px solid #e2e8f0",
    padding: "1.5rem 0",
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
  },
  sidebarItem: {
    padding: "0.65rem 1.5rem",
    fontSize: "0.9rem",
    fontWeight: 500,
    color: "#032147",
    cursor: "pointer",
    borderRadius: "0 8px 8px 0",
    marginRight: "0.75rem",
  },
  main: {
    flex: 1,
    padding: "3rem",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  heading: {
    fontSize: "2rem",
    fontWeight: 700,
    color: "#032147",
    marginBottom: "0.75rem",
    textAlign: "center",
  },
  sub: {
    fontSize: "1.1rem",
    color: "#888888",
    textAlign: "center",
  },
};
