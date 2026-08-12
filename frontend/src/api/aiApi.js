import api from "./axios";

/**
 * Reads an SSE stream from `fetch` and dispatches parsed events.
 * Event payloads are JSON objects with a `type` field: "delta" | "done" | "error".
 */
async function consumeSse(res, { onDelta, onDone, onError }) {
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  if (!res.body) {
    throw new Error("Streaming not supported");
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let dataLines = [];
  let settled = false;

  const flush = () => {
    if (dataLines.length === 0) return;
    const raw = dataLines.join("\n");
    dataLines = [];
    try {
      const obj = JSON.parse(raw);
      if (obj.type === "delta") {
        onDelta?.(obj.text || "");
      } else if (obj.type === "done") {
        settled = true;
        onDone?.(obj);
      } else if (obj.type === "error") {
        settled = true;
        onError?.(new Error(obj.message || "The AI Assistant is temporarily unavailable."));
      }
    } catch {
      // ignore malformed frame
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let sep;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const frame = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      for (const line of frame.split("\n")) {
        if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
      }
      flush();
    }
  }
  // Trailing data without a blank-line terminator
  for (const line of buffer.split("\n")) {
    if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
  }
  flush();

  // The stream closed without a terminal done/error event (emitter timeout,
  // dropped connection, proxy hiccup) — don't leave the UI stuck loading.
  if (!settled) {
    onError?.(new Error("The stream ended unexpectedly. Please try again."));
  }
}

export const aiApi = {
  chat: (payload) => api.post("/ai/chat", payload),
  /** Streaming chat via SSE. Returns a promise resolving when the stream ends. */
  chatStream: (payload, { onDelta, onDone, onError } = {}) => {
    const token = localStorage.getItem("token");
    const base = import.meta.env.VITE_API_URL || "/api";
    return fetch(`${base}/ai/chat/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    }).then((res) => consumeSse(res, { onDelta, onDone, onError }));
  },
  history: (sessionId) => api.get("/ai/history", { params: { sessionId } }),
  clear: (sessionId) => api.post("/ai/clear", null, { params: { sessionId } }),
};
