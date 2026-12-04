"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface CatalogItem {
  name: string;
  description: string;
  filename: string;
}

type AnyFields = Record<string, string>;
interface Message { role: "user" | "assistant"; content: string; }

const NDA_EMPTY: AnyFields = {
  party1_company: "", party1_name: "", party1_title: "", party1_address: "",
  party2_company: "", party2_name: "", party2_title: "", party2_address: "",
  purpose: "", effective_date: "", nda_term: "", confidentiality_term: "",
  governing_law: "", jurisdiction: "",
};

function getDocSlug(filename: string): string {
  return filename.replace("templates/", "").replace(".md", "");
}

function isNDASlug(slug: string): boolean {
  return slug === "mutual-nda" || slug === "mutual-nda-coverpage";
}

function fieldCount(f: AnyFields) {
  return Object.values(f).filter(v => v.trim() !== "").length;
}

export default function PlatformPage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [view, setView] = useState<"catalog" | "chat">("catalog");
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [fields, setFields] = useState<AnyFields>({});
  const [totalFields, setTotalFields] = useState(14);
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
  }, [messages, sending]);

  async function fetchRendered(slug: string, f: AnyFields) {
    const isNDA = isNDASlug(slug);
    const url = isNDA ? "/api/document/mutual-nda/render" : `/api/document/${slug}/render`;
    const body = isNDA ? JSON.stringify(f) : JSON.stringify({ fields: f });
    const res = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" }, body,
    });
    const data = await res.json();
    setDocContent(data.content);
    setIsComplete(data.is_complete);
  }

  async function startChat(item: CatalogItem) {
    const slug = getDocSlug(item.filename);
    const isNDA = isNDASlug(slug);
    const initFields: AnyFields = isNDA ? { ...NDA_EMPTY } : {};

    setSelected(item);
    setMessages([]);
    setFields(initFields);
    setTotalFields(isNDA ? 14 : 0);
    setDocContent("");
    setIsComplete(false);
    setView("chat");
    setSending(true);

    try {
      const chatUrl = isNDA ? "/api/chat/mutual-nda" : `/api/chat/${slug}`;
      const initMsg = `Hello, I'd like to draft a ${item.name}.`;
      const res = await fetch(chatUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: initMsg }], fields: initFields }),
      });
      const data = await res.json();
      const nextFields = data.fields ?? initFields;
      setMessages([{ role: "assistant", content: data.reply }]);
      setFields(nextFields);
      setTotalFields(Object.keys(nextFields).length || 14);
      await fetchRendered(slug, nextFields);
    } finally { setSending(false); }
  }

  async function sendMessage() {
    if (!inputText.trim() || sending || !selected) return;
    const slug = getDocSlug(selected.filename);
    const isNDA = isNDASlug(slug);
    const userMsg: Message = { role: "user", content: inputText.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputText("");
    setSending(true);
    try {
      const chatUrl = isNDA ? "/api/chat/mutual-nda" : `/api/chat/${slug}`;
      const res = await fetch(chatUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, fields }),
      });
      const data = await res.json();
      const nextFields = data.fields ?? fields;
      setMessages(prev => [...prev, { role: "assistant", content: data.reply ?? "Sorry, something went wrong. Please try again." }]);
      setFields(nextFields);
      await fetchRendered(slug, nextFields);
    } finally { setSending(false); }
  }

  async function downloadDocument() {
    if (!selected || !docContent) return;
    const slug = getDocSlug(selected.filename);
    const element = document.querySelector(".doc-body") as HTMLElement;
    if (!element) return;
    // @ts-ignore – no type declarations for html2pdf.js
    const html2pdf = (await import("html2pdf.js")).default;
    html2pdf()
      .set({
        margin: [0.75, 0.75, 0.75, 0.75],
        filename: `${slug}-draft.pdf`,
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
      })
      .from(element)
      .save();
  }

  if (view === "chat" && selected) {
    const filled = fieldCount(fields);
    const total = totalFields || Object.keys(fields).length || 14;
    const pct = total > 0 ? Math.round((filled / total) * 100) : 0;

    return (
      <div style={s.shell}>
        <nav style={s.nav}>
          <span style={s.navLogo}>prelegal</span>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button onClick={() => setView("catalog")} style={s.navOutlineBtn}>← Templates</button>
            <button onClick={() => router.push("/")} style={s.navOutlineBtn}>Sign out</button>
          </div>
        </nav>
        <div style={s.chatShell}>
          {/* Chat panel */}
          <div style={s.chatPanel}>
            <div style={s.chatPanelHeader}>
              <div>
                <div style={s.chatDocTitle}>{selected.name}</div>
                <div style={s.chatDocSub}>AI Assistant</div>
              </div>
              <div style={s.progressPill}>
                <div style={{ ...s.progressFill, width: `${pct}%` }} />
              </div>
            </div>
            <div style={s.messageList}>
              {messages.map((m, i) => (
                <div key={i} style={m.role === "user" ? s.userBubbleWrap : s.aiBubbleWrap}>
                  {m.role === "assistant" && <div style={s.aiAvatar}>AI</div>}
                  <div style={m.role === "user" ? s.userBubble : s.aiBubble}>{m.content}</div>
                </div>
              ))}
              {sending && (
                <div style={s.aiBubbleWrap}>
                  <div style={s.aiAvatar}>AI</div>
                  <div style={s.aiBubble}>
                    <span style={s.typingDot} />
                    <span style={{ ...s.typingDot, animationDelay: "0.2s" }} />
                    <span style={{ ...s.typingDot, animationDelay: "0.4s" }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <div style={s.inputArea}>
              <textarea
                style={s.chatTextarea}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Type your message… (Enter to send)"
                disabled={sending}
                rows={2}
              />
              <button onClick={sendMessage} disabled={sending || !inputText.trim()} style={s.sendBtn}>
                Send
              </button>
            </div>
          </div>
          {/* Document panel */}
          <div style={s.docPanel}>
            <div style={s.docPanelHeader}>
              <span style={s.docPanelTitle}>Document Preview</span>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                {isComplete && <span style={s.readyBadge}>Ready to download</span>}
                <button
                  onClick={downloadDocument}
                  disabled={!docContent}
                  style={docContent ? s.downloadBtn : s.downloadBtnDisabled}
                >
                  Download PDF
                </button>
              </div>
            </div>
            <div style={s.disclaimerBanner}>
              This document is a draft only and is subject to legal review before use.
            </div>
            <div style={s.docScroll}>
              {docContent ? (
                <div style={s.docBody} className="doc-body">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{docContent}</ReactMarkdown>
                </div>
              ) : (
                <div style={s.docEmpty}>
                  <div style={s.docEmptyIcon}>📄</div>
                  <div style={s.docEmptyText}>Your document will appear here as the AI collects information from you.</div>
                </div>
              )}
            </div>
          </div>
        </div>
        <style>{`
          @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
          .typing-dot { display:inline-block; width:7px; height:7px; border-radius:50%; background:#209dd7; animation:bounce 1.2s infinite ease-in-out; margin:0 2px; }
          .doc-body h1 { font-size:1.3rem; font-weight:700; color:#032147; margin:0 0 0.5rem; }
          .doc-body h2 { font-size:1rem; font-weight:700; color:#032147; margin:1.25rem 0 0.4rem; border-bottom:1px solid #e8ecf0; padding-bottom:0.3rem; }
          .doc-body h3 { font-size:0.9rem; font-weight:700; color:#032147; margin:1rem 0 0.3rem; }
          .doc-body p { font-size:0.85rem; color:#374151; line-height:1.7; margin:0.3rem 0; }
          .doc-body a { color:#209dd7; }
          .doc-body table { border-collapse:collapse; width:100%; font-size:0.82rem; margin:0.75rem 0; table-layout:fixed; border:1px solid #e2e8f0; border-radius:8px; overflow:hidden; }
          .doc-body thead { display:none; }
          .doc-body td { border:none; border-bottom:1px solid #e2e8f0; padding:0.55rem 0.9rem; text-align:left; vertical-align:top; word-break:break-word; }
          .doc-body td:first-child { width:38%; border-right:1px solid #e2e8f0; font-weight:600; color:#032147; background:#f8fafc; }
          .doc-body tr:last-child td { border-bottom:none; }
          .doc-body tbody tr:nth-child(odd) td:not(:first-child) { background:#fff; }
          .doc-body tbody tr:nth-child(even) td:not(:first-child) { background:#f8fafc; }
          .doc-body tbody tr:hover td { background:#f0f7ff; }
          .doc-body ul,.doc-body ol { padding-left:1.4rem; margin:0.3rem 0; }
          .doc-body li { font-size:0.85rem; color:#374151; line-height:1.7; }
          .doc-body input[type=checkbox] { margin-right:0.4rem; }
          .doc-body em { color:#6b7280; font-style:italic; }
          .doc-body strong { font-weight:600; color:#032147; }
          .doc-body hr { border:none; border-top:1px solid #e8ecf0; margin:1rem 0; }
          .doc-body blockquote { border-left:3px solid #209dd7; padding-left:0.75rem; color:#6b7280; font-size:0.85rem; }
        `}</style>
      </div>
    );
  }

  return (
    <div style={s.shell}>
      <nav style={s.nav}>
        <span style={s.navLogo}>prelegal</span>
        <button onClick={() => router.push("/")} style={s.navOutlineBtn}>Sign out</button>
      </nav>
      <div style={s.catalogPage}>
        <div style={s.catalogHero}>
          <h1 style={s.catalogTitle}>What would you like to draft today?</h1>
          <p style={s.catalogSub}>Choose a document type. Our AI will guide you through the rest.</p>
        </div>
        <div style={s.grid}>
          {catalog.map((item) => (
            <button
              key={item.filename}
              style={s.card}
              onClick={() => startChat(item)}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#209dd7"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(32,157,215,0.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "#e5e7eb"; e.currentTarget.style.boxShadow = "0 1px 4px rgba(3,33,71,0.06)"; }}
            >
              <div style={s.cardName}>{item.name}</div>
              <div style={s.cardDesc}>{item.description}</div>
              <div style={s.cardFooter}>
                <span style={s.cardCta}>Start drafting →</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  shell: { display: "flex", flexDirection: "column", minHeight: "100vh", background: "#f8fafc" },
  nav: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 2rem", height: "56px", background: "#032147",
    flexShrink: 0, borderBottom: "1px solid rgba(255,255,255,0.08)",
  },
  navLogo: { fontSize: "1.35rem", fontWeight: 800, letterSpacing: "-0.5px", color: "#ecad0a" },
  navOutlineBtn: {
    background: "transparent", border: "1.5px solid rgba(255,255,255,0.25)", color: "rgba(255,255,255,0.85)",
    padding: "0.35rem 0.9rem", borderRadius: "6px", fontSize: "0.82rem", cursor: "pointer",
    fontWeight: 500,
  },

  // Catalog
  catalogPage: { flex: 1, padding: "3rem 3rem 4rem", maxWidth: "1140px", margin: "0 auto", width: "100%" },
  catalogHero: { marginBottom: "2.5rem" },
  catalogTitle: { fontSize: "1.9rem", fontWeight: 700, color: "#032147", margin: "0 0 0.5rem" },
  catalogSub: { fontSize: "1rem", color: "#6b7280", margin: 0 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.1rem" },
  card: {
    background: "#fff", borderRadius: "12px", padding: "1.5rem",
    border: "1.5px solid #e5e7eb", boxShadow: "0 1px 4px rgba(3,33,71,0.06)",
    cursor: "pointer", textAlign: "left", display: "flex", flexDirection: "column",
    gap: "0.5rem", transition: "border-color 0.15s, box-shadow 0.15s",
  },
  cardName: { fontSize: "0.92rem", fontWeight: 700, color: "#032147" },
  cardDesc: { fontSize: "0.8rem", color: "#6b7280", lineHeight: 1.55, flex: 1 },
  cardFooter: { marginTop: "0.5rem" },
  cardCta: { fontSize: "0.8rem", color: "#209dd7", fontWeight: 600 },

  // Chat layout
  chatShell: { display: "flex", flex: 1, overflow: "hidden", height: "calc(100vh - 56px)" },
  chatPanel: {
    width: "400px", flexShrink: 0, display: "flex", flexDirection: "column",
    background: "#fff", borderRight: "1px solid #e5e7eb",
  },
  chatPanelHeader: {
    padding: "1.1rem 1.25rem", borderBottom: "1px solid #f0f4f8",
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem",
  },
  chatDocTitle: { fontSize: "0.9rem", fontWeight: 700, color: "#032147" },
  chatDocSub: { fontSize: "0.75rem", color: "#9ca3af", marginTop: "1px" },
  progressPill: {
    width: "80px", height: "6px", background: "#f0f4f8", borderRadius: "99px", overflow: "hidden", flexShrink: 0,
  },
  progressFill: { height: "100%", background: "#209dd7", borderRadius: "99px", transition: "width 0.4s ease" },
  messageList: {
    flex: 1, padding: "1.1rem 1rem", overflowY: "auto",
    display: "flex", flexDirection: "column", gap: "0.9rem",
  },
  aiBubbleWrap: { display: "flex", alignItems: "flex-start", gap: "0.6rem" },
  userBubbleWrap: { display: "flex", justifyContent: "flex-end" },
  aiAvatar: {
    width: "28px", height: "28px", borderRadius: "50%", background: "#209dd7",
    color: "#fff", fontSize: "0.65rem", fontWeight: 700, display: "flex",
    alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px",
  },
  aiBubble: {
    background: "#f1f5f9", color: "#1e293b", padding: "0.65rem 0.9rem",
    borderRadius: "4px 14px 14px 14px", maxWidth: "85%",
    fontSize: "0.875rem", lineHeight: 1.55,
  },
  userBubble: {
    background: "#753991", color: "#fff", padding: "0.65rem 0.9rem",
    borderRadius: "14px 4px 14px 14px", maxWidth: "85%",
    fontSize: "0.875rem", lineHeight: 1.55,
  },
  typingDot: {
    display: "inline-block", width: "7px", height: "7px", borderRadius: "50%",
    background: "#94a3b8", animation: "bounce 1.2s infinite ease-in-out", margin: "0 2px",
  },
  inputArea: {
    padding: "0.75rem", borderTop: "1px solid #f0f4f8",
    display: "flex", gap: "0.5rem", alignItems: "flex-end",
  },
  chatTextarea: {
    flex: 1, padding: "0.6rem 0.85rem", borderRadius: "8px",
    border: "1.5px solid #e5e7eb", fontSize: "0.875rem", outline: "none",
    resize: "none", fontFamily: "inherit", lineHeight: 1.5, color: "#032147",
    background: "#fafafa",
  },
  sendBtn: {
    padding: "0.6rem 1.1rem", background: "#753991", color: "#fff",
    border: "none", borderRadius: "8px", fontSize: "0.875rem", fontWeight: 600,
    cursor: "pointer", whiteSpace: "nowrap",
  },

  // Document panel
  docPanel: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#fafafa" },
  docPanelHeader: {
    padding: "0.85rem 1.75rem", borderBottom: "1px solid #e5e7eb", background: "#fff",
    display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0,
  },
  docPanelTitle: { fontSize: "0.85rem", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" },
  readyBadge: {
    fontSize: "0.75rem", fontWeight: 600, color: "#059669",
    background: "#d1fae5", padding: "0.2rem 0.65rem", borderRadius: "99px",
  },
  downloadBtn: {
    padding: "0.45rem 1rem", background: "#209dd7", color: "#fff",
    border: "none", borderRadius: "6px", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer",
  },
  downloadBtnDisabled: {
    padding: "0.45rem 1rem", background: "#e5e7eb", color: "#9ca3af",
    border: "none", borderRadius: "6px", fontSize: "0.82rem", cursor: "not-allowed",
  },
  disclaimerBanner: {
    padding: "0.5rem 1.75rem", background: "#fefce8", borderBottom: "1px solid #fde68a",
    fontSize: "0.75rem", color: "#78350f", flexShrink: 0,
  },
  docScroll: { flex: 1, overflowY: "auto", padding: "2rem 2.5rem" },
  docBody: { maxWidth: "680px", margin: "0 auto" },
  docEmpty: {
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
    height: "100%", gap: "1rem", paddingBottom: "4rem",
  },
  docEmptyIcon: { fontSize: "2.5rem", opacity: 0.3 },
  docEmptyText: { fontSize: "0.9rem", color: "#9ca3af", textAlign: "center", maxWidth: "280px", lineHeight: 1.6 },
};
