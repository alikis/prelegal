"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface CatalogItem {
  name: string;
  description: string;
  filename: string;
}

interface NDAFields {
  party1_company: string;
  party1_name: string;
  party1_title: string;
  party1_address: string;
  party2_company: string;
  party2_name: string;
  party2_title: string;
  party2_address: string;
  purpose: string;
  effective_date: string;
  nda_term: string;
  confidentiality_term: string;
  governing_law: string;
  jurisdiction: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

const EMPTY_FIELDS: NDAFields = {
  party1_company: "", party1_name: "", party1_title: "", party1_address: "",
  party2_company: "", party2_name: "", party2_title: "", party2_address: "",
  purpose: "", effective_date: "", nda_term: "", confidentiality_term: "",
  governing_law: "", jurisdiction: "",
};

export default function PlatformPage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [view, setView] = useState<"catalog" | "chat">("catalog");
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [fields, setFields] = useState<NDAFields>(EMPTY_FIELDS);
  const [docContent, setDocContent] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/catalog").then(r => r.json()).then(setCatalog).catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function fetchRendered(f: NDAFields) {
    const res = await fetch("/api/document/mutual-nda/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(f),
    });
    const data = await res.json();
    setDocContent(data.content);
    setIsComplete(data.is_complete);
  }

  async function startChat(item: CatalogItem) {
    setSelected(item);
    setMessages([]);
    setFields(EMPTY_FIELDS);
    setDocContent("");
    setIsComplete(false);
    setView("chat");

    setSending(true);
    try {
      const res = await fetch("/api/chat/mutual-nda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: "Hello, I'd like to create a Mutual NDA." }], fields: EMPTY_FIELDS }),
      });
      const data = await res.json();
      setMessages([{ role: "assistant", content: data.reply }]);
      setFields(data.fields);
      await fetchRendered(data.fields);
    } finally {
      setSending(false);
    }
  }

  async function sendMessage() {
    if (!inputText.trim() || sending) return;
    const userMsg: Message = { role: "user", content: inputText.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    setSending(true);

    try {
      const res = await fetch("/api/chat/mutual-nda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, fields }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
      setFields(data.fields);
      await fetchRendered(data.fields);
    } finally {
      setSending(false);
    }
  }

  function downloadDocument() {
    const blob = new Blob([docContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mutual-nda-draft.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (view === "chat" && selected) {
    return (
      <div style={s.shell}>
        <nav style={s.nav}>
          <span style={s.navLogo}>prelegal</span>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <button onClick={() => setView("catalog")} style={s.navBtn}>Back to Templates</button>
            <button onClick={() => router.push("/")} style={s.navBtn}>Sign out</button>
          </div>
        </nav>
        <div style={s.chatShell}>
          {/* Chat panel */}
          <div style={s.chatPanel}>
            <div style={s.chatHeader}>
              <strong style={{ color: "#032147" }}>{selected.name}</strong>
              <span style={{ fontSize: "0.8rem", color: "#888" }}>AI Assistant</span>
            </div>
            <div style={s.disclaimer}>
              These documents are drafts for review purposes only and are subject to legal review.
            </div>
            <div style={s.messageList}>
              {messages.map((m, i) => (
                <div key={i} style={m.role === "user" ? s.userBubble : s.aiBubble}>
                  {m.content}
                </div>
              ))}
              {sending && <div style={s.aiBubble}>...</div>}
              <div ref={messagesEndRef} />
            </div>
            <div style={s.inputRow}>
              <input
                style={s.chatInput}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder="Type your message..."
                disabled={sending}
              />
              <button onClick={sendMessage} disabled={sending || !inputText.trim()} style={s.sendBtn}>
                Send
              </button>
            </div>
          </div>
          {/* Document preview panel */}
          <div style={s.docPanel}>
            <div style={s.docHeader}>
              <span style={{ fontWeight: 600, color: "#032147" }}>Document Preview</span>
              <button
                onClick={downloadDocument}
                disabled={!docContent}
                style={isComplete ? s.downloadBtnActive : s.downloadBtnDisabled}
              >
                {isComplete ? "Download (Ready)" : "Download Draft"}
              </button>
            </div>
            <div style={s.docContent}>
              {docContent ? (
                <pre style={s.docPre}>{docContent}</pre>
              ) : (
                <p style={{ color: "#888", textAlign: "center", marginTop: "4rem" }}>
                  Your document will appear here as you chat.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={s.shell}>
      <nav style={s.nav}>
        <span style={s.navLogo}>prelegal</span>
        <button onClick={() => router.push("/")} style={s.navBtn}>Sign out</button>
      </nav>
      <div style={s.catalogShell}>
        <div style={s.catalogHeader}>
          <h1 style={s.catalogTitle}>Choose a Document Template</h1>
          <p style={s.catalogSub}>Select a template to begin drafting with AI assistance.</p>
        </div>
        <div style={s.grid}>
          {catalog.map((item) => (
            <div
              key={item.filename}
              style={s.card}
              onClick={() => startChat(item)}
              onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 8px 32px rgba(32,157,215,0.18)")}
              onMouseLeave={e => (e.currentTarget.style.boxShadow = s.card.boxShadow as string)}
            >
              <div style={s.cardName}>{item.name}</div>
              <div style={s.cardDesc}>{item.description}</div>
              <div style={s.cardCta}>Start drafting &rarr;</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  shell: { display: "flex", flexDirection: "column", minHeight: "100vh", background: "#f5f7fa" },
  nav: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 2rem", height: "58px", background: "#032147", color: "#fff", flexShrink: 0,
  },
  navLogo: { fontSize: "1.4rem", fontWeight: 800, letterSpacing: "-0.5px", color: "#ecad0a" },
  navBtn: {
    background: "transparent", border: "1.5px solid rgba(255,255,255,0.3)", color: "#fff",
    padding: "0.35rem 0.9rem", borderRadius: "6px", fontSize: "0.85rem", cursor: "pointer",
  },
  catalogShell: { flex: 1, padding: "3rem 2rem", maxWidth: "1200px", margin: "0 auto", width: "100%" },
  catalogHeader: { marginBottom: "2rem" },
  catalogTitle: { fontSize: "1.75rem", fontWeight: 700, color: "#032147", margin: 0 },
  catalogSub: { color: "#888", marginTop: "0.4rem" },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: "1.25rem",
  },
  card: {
    background: "#fff", borderRadius: "10px", padding: "1.5rem",
    boxShadow: "0 2px 8px rgba(3,33,71,0.07)", cursor: "pointer",
    border: "1.5px solid #e8ecf0", transition: "box-shadow 0.15s",
    display: "flex", flexDirection: "column", gap: "0.5rem",
  },
  cardName: { fontSize: "0.95rem", fontWeight: 700, color: "#032147" },
  cardDesc: { fontSize: "0.82rem", color: "#555", lineHeight: 1.5, flex: 1 },
  cardCta: { fontSize: "0.82rem", color: "#209dd7", fontWeight: 600, marginTop: "0.5rem" },

  chatShell: { display: "flex", flex: 1, overflow: "hidden", height: "calc(100vh - 58px)" },
  chatPanel: {
    width: "420px", flexShrink: 0, display: "flex", flexDirection: "column",
    background: "#fff", borderRight: "1px solid #e2e8f0",
  },
  chatHeader: {
    padding: "1rem 1.25rem", borderBottom: "1px solid #e8ecf0",
    display: "flex", flexDirection: "column", gap: "0.15rem",
  },
  disclaimer: {
    padding: "0.5rem 1.25rem", background: "#fff8e1",
    borderBottom: "1px solid #ffe082", fontSize: "0.75rem", color: "#6d4c00",
  },
  messageList: { flex: 1, padding: "1rem 1.25rem", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.75rem" },
  userBubble: {
    alignSelf: "flex-end", background: "#753991", color: "#fff",
    padding: "0.6rem 0.9rem", borderRadius: "14px 14px 2px 14px",
    maxWidth: "80%", fontSize: "0.9rem", lineHeight: 1.5,
  },
  aiBubble: {
    alignSelf: "flex-start", background: "#f0f4f8", color: "#032147",
    padding: "0.6rem 0.9rem", borderRadius: "14px 14px 14px 2px",
    maxWidth: "80%", fontSize: "0.9rem", lineHeight: 1.5,
  },
  inputRow: { display: "flex", padding: "0.75rem 1rem", gap: "0.5rem", borderTop: "1px solid #e8ecf0" },
  chatInput: {
    flex: 1, padding: "0.6rem 0.85rem", borderRadius: "8px",
    border: "1.5px solid #e2e8f0", fontSize: "0.9rem", outline: "none",
  },
  sendBtn: {
    padding: "0.6rem 1.1rem", background: "#753991", color: "#fff",
    border: "none", borderRadius: "8px", fontSize: "0.9rem", fontWeight: 600,
    cursor: "pointer",
  },
  docPanel: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
  docHeader: {
    padding: "0.85rem 1.5rem", borderBottom: "1px solid #e8ecf0", background: "#fff",
    display: "flex", alignItems: "center", justifyContent: "space-between",
  },
  downloadBtnActive: {
    padding: "0.45rem 1rem", background: "#209dd7", color: "#fff",
    border: "none", borderRadius: "6px", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer",
  },
  downloadBtnDisabled: {
    padding: "0.45rem 1rem", background: "#e2e8f0", color: "#888",
    border: "none", borderRadius: "6px", fontSize: "0.85rem", cursor: "pointer",
  },
  docContent: { flex: 1, overflowY: "auto", padding: "1.5rem 2rem" },
  docPre: {
    whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "inherit",
    fontSize: "0.85rem", lineHeight: 1.7, color: "#2d3748", margin: 0,
  },
};
