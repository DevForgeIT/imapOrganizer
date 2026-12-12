import { getConfig } from "../config.js";

export type OllamaChatMessage = {
  role: string;
  content: string;
};

export async function ollamaChat(
  messages: OllamaChatMessage[],
): Promise<string> {
  const cfg = getConfig();
  const base = cfg.OLLAMA_BASE_URL.replace(/\/$/, "");
  const url = `${base}/api/chat`;
  const model = cfg.OLLAMA_MODEL.trim();

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        messages,
      }),
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`Ollama non raggiungibile su ${base}: ${detail}`);
  }

  const raw = await res.text();
  if (!res.ok) {
    const snippet = raw.slice(0, 200);
    if (res.status === 404) {
      throw new Error(
        `Ollama modello assente o endpoint non trovato (${model}). Verifica OLLAMA_MODEL e prova: ollama pull ${model}. HTTP ${res.status}: ${snippet}`,
      );
    }
    throw new Error(
      `Ollama HTTP ${res.status} su ${url}: ${snippet || res.statusText}`,
    );
  }

  let data: unknown;
  try {
    data = JSON.parse(raw) as unknown;
  } catch {
    throw new Error(
      `Ollama risposta non JSON: ${raw.slice(0, 200)}`,
    );
  }

  const content = (data as { message?: { content?: unknown } })?.message
    ?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Ollama risposta senza message.content");
  }
  return content;
}