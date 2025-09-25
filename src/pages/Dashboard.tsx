import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useNavigate } from "react-router-dom";
import { Assistant, ChatMessage, apiGet, apiPost, openSSE } from "../api";

type ConvState = {
  sessionId?: string;
  messages: ChatMessage[];
  streaming: boolean;
};

export default function Dashboard() {
  const { user, token, logout } = useAuth();
  const nav = useNavigate();

  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [convs, setConvs] = useState<Record<string, ConvState>>({});
  const [input, setInput] = useState("");

  const active = useMemo(() => assistants.find(a => a.key === activeKey) || null, [assistants, activeKey]);
  const conv = convs[activeKey || ""] || { messages: [], streaming: false };
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) return;
    apiGet<Assistant[]>("/assistants", token).then(setAssistants).catch(() => setAssistants([]));
  }, [token]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 1e9, behavior: "smooth" });
  }, [conv.messages.length, conv.streaming]);

  // select assistant + ensure session + kick off first prompt
  async function selectAssistant(key: string) {
    setActiveKey(key);
    // keep previous messages if already opened
    if (convs[key]?.sessionId) return;
    try {
      const { sessionId } = await apiPost<{ sessionId: string }>("/sessions", { assistantKey: key }, token!);
      setConvs(prev => ({ ...prev, [key]: { sessionId, messages: [], streaming: false } }));
      // auto-kick first message (empty) to start SG flow
      streamToAssistant(key, sessionId, "");
    } catch {
      // ignore
    }
  }

  function pushMsg(key: string, msg: ChatMessage) {
    setConvs(prev => {
      const c = prev[key] || { messages: [], streaming: false };
      return { ...prev, [key]: { ...c, messages: [...c.messages, msg] } };
    });
  }

  function setStreaming(key: string, v: boolean) {
    setConvs(prev => {
      const c = prev[key] || { messages: [], streaming: false };
      return { ...prev, [key]: { ...c, streaming: v } };
    });
  }

  function updateLastAssistantChunk(key: string, chunk: string) {
    setConvs(prev => {
      const c = prev[key] || { messages: [], streaming: false };
      const msgs = [...c.messages];
      if (msgs.length > 0 && msgs[msgs.length - 1].role === "assistant") {
        msgs[msgs.length - 1] = { role: "assistant", content: msgs[msgs.length - 1].content + chunk };
      } else {
        msgs.push({ role: "assistant", content: chunk });
      }
      return { ...prev, [key]: { ...c, messages: msgs } };
    });
  }

  function streamToAssistant(key: string, sessionId: string, q: string) {
    pushMsg(key, { role: "user", content: q });
    setStreaming(key, true);
    openSSE({
      assistantKey: key,
      sessionId,
      q,
      token: token!,
      onToken: (t) => updateLastAssistantChunk(key, t),
      onDone: () => setStreaming(key, false),
      onError: () => setStreaming(key, false),
    });
  }

  async function onSend() {
    if (!activeKey || !input.trim()) return;
    const c = convs[activeKey];
    if (!c?.sessionId) return;
    const q = input.trim();
    setInput("");
    streamToAssistant(activeKey, c.sessionId!, q);
  }

  // choose first available assistant automatically
  useEffect(() => {
    const first = assistants.find(a => a.enabled);
    if (first && !activeKey) selectAssistant(first.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assistants.length]);

  return (
    <div className="console">
      <aside className="side">
        <div className="side-title">Assistant Console</div>
        <div className="side-list">
          {assistants.map(a => {
            const isActive = a.key === activeKey;
            const pill = a.enabled ? <span className="pill ok">Available</span> : <span className="pill">Coming soon</span>;
            return (
              <button
                key={a.key}
                className={`assistant-card${isActive ? " active" : ""}`}
                disabled={!a.enabled}
                onClick={() => selectAssistant(a.key)}
              >
                <div className="assistant-name">{a.name}</div>
                {pill}
                <div className="assistant-desc">{a.description || ""}</div>
              </button>
            );
          })}
        </div>
      </aside>

      <main className="main">
        <header className="main-header">
          <div className="mh-left">
            <strong>{active?.name || "Select an assistant"}</strong>
          </div>
          <div className="mh-right">
            <img src="/ulink-logo.png" alt="logo" />
            <button
              className="button ghost"
              onClick={() => { logout(); nav("/login"); }}
              title="Back to the login page"
            >
              Switch account (Back to login)
            </button>
          </div>
        </header>

        <div className="chat-scroll" ref={scrollRef}>
          {conv.messages
            .filter(m => m.content && m.content.trim())
            .map((m, i) => (
              <div key={i} className={`bubble ${m.role}`}>
                {m.content.split("\n").map((line, k) => <p key={k} style={{ margin: "4px 0" }}>{line}</p>)}
              </div>
            ))}
          {conv.streaming && <div className="bubble assistant"><em>…</em></div>}
        </div>

        <div className="composer">
          <input
            className="input"
            placeholder="Type a message…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey ? (e.preventDefault(), onSend()) : null}
          />
          <button className="button primary" onClick={onSend} disabled={!activeKey || conv.streaming || !input.trim()}>
            Send
          </button>
        </div>
      </main>
    </div>
  );
}