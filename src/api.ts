export type Assistant = { key: string; name: string; description?: string; enabled?: boolean };
export type ChatMessage = { role: "user" | "assistant"; content: string };

const API_BASE = import.meta.env.VITE_API_BASE || "";

export async function apiGet<T>(path: string, token: string): Promise<T> {
  const r = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json() as Promise<T>;
}

export async function apiPost<T>(path: string, body: any, token: string): Promise<T> {
  const r = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json() as Promise<T>;
}

export function openSSE(opts: {
  assistantKey: string;
  sessionId: string;
  q: string;
  token: string;
  onToken: (t: string) => void;
  onDone: () => void;
  onError: (err: any) => void;
}) {
  const url = new URL(`${API_BASE}/messages/stream`);
  url.searchParams.set("assistantKey", opts.assistantKey);
  url.searchParams.set("sessionId", opts.sessionId);
  url.searchParams.set("q", opts.q);
  url.searchParams.set("token", opts.token); // EventSource can't set headers

  const es = new EventSource(url.toString());
  es.onmessage = (e) => {
    try {
      const { token } = JSON.parse(e.data);
      if (token) opts.onToken(token);
    } catch { /* ignore */ }
  };
  es.addEventListener("done", () => { es.close(); opts.onDone(); });
  es.onerror = (e) => { es.close(); opts.onError(e); };
  return es;
}