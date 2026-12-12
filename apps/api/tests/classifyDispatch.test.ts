import { afterEach, describe, expect, it, vi } from "vitest";
import { resetConfigCache } from "../src/config.js";

vi.mock("../src/llm/ollama.js", () => ({
  ollamaChat: vi.fn(async () =>
    '{"folderSlug":"invoices","reason":"from-ollama"}',
  ),
}));

import {
  classifyMessageWithOllama,
  resolveClassifyProvider,
} from "../src/llm/classify.js";
import { ollamaChat } from "../src/llm/ollama.js";

function seed(provider: "pi" | "ollama") {
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/test";
  process.env.JWT_SECRET = "dev-jwt-secret-xx";
  process.env.IMAP_SECRET = "0123456789abcdef0123456789abcdef";
  process.env.WEB_ORIGIN = "http://localhost:3000";
  process.env.LLM_PROVIDER = provider;
  process.env.OLLAMA_MODEL = "qwen3.5:4b";
  resetConfigCache();
}

afterEach(() => {
  vi.clearAllMocks();
  resetConfigCache();
});

describe("classifyMessageWithOllama", () => {
  it("parses ollama JSON via shared parser", async () => {
    seed("ollama");

    const r = await classifyMessageWithOllama({
      folders: [
        {
          name: "Fatture",
          slug: "invoices",
          description: "invoices",
          source: "user",
        },
      ],
      message: {
        subject: "Invoice 1",
        from: "a@b.c",
        date: "2026-01-01T00:00:00.000Z",
        bodyText: "Please pay",
      },
    });
    expect(r.folderSlug).toBe("invoices");
    expect(ollamaChat).toHaveBeenCalled();
  });
});

describe("resolveClassifyProvider", () => {
  it("resolveClassifyProvider reads env", () => {
    seed("ollama");
    expect(resolveClassifyProvider()).toBe("ollama");

    seed("pi");
    expect(resolveClassifyProvider()).toBe("pi");
  });
});
