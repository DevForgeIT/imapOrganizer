import { afterEach, describe, expect, it, vi } from "vitest";
import { ollamaChat } from "../src/llm/ollama.js";
import { getConfig, resetConfigCache } from "../src/config.js";

const required = {
  MONGODB_URI: "mongodb://127.0.0.1:27017/test",
  JWT_SECRET: "dev-jwt-secret-xx",
  IMAP_SECRET: "0123456789abcdef0123456789abcdef",
  WEB_ORIGIN: "http://localhost:3000",
  LLM_PROVIDER: "ollama",
  OLLAMA_MODEL: "qwen3.5:4b",
  OLLAMA_BASE_URL: "http://127.0.0.1:11434",
};

function seedEnv() {
  for (const [k, v] of Object.entries(required)) process.env[k] = v;
  resetConfigCache();
  getConfig();
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetConfigCache();
});

describe("ollamaChat", () => {
  it("returns message.content on success", async () => {
    seedEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            message: {
              role: "assistant",
              content: '{"folderSlug":"invoices","reason":"ok"}',
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    const text = await ollamaChat([
      { role: "system", content: "sys" },
      { role: "user", content: "user" },
    ]);
    expect(text).toContain("folderSlug");
    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:11434/api/chat",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("maps connection errors", async () => {
    seedEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    await expect(
      ollamaChat([{ role: "user", content: "x" }]),
    ).rejects.toThrow(/Ollama non raggiungibile/i);
  });

  it("maps missing model HTTP errors", async () => {
    seedEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("model not found", {
            status: 404,
            statusText: "Not Found",
          }),
      ),
    );
    await expect(
      ollamaChat([{ role: "user", content: "x" }]),
    ).rejects.toThrow(/qwen3\.5:4b|ollama pull/i);
  });
});