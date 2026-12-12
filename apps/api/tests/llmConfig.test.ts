import { afterEach, describe, expect, it } from "vitest";
import { getConfig, resetConfigCache } from "../src/config.js";

const required = {
  MONGODB_URI: "mongodb://127.0.0.1:27017/test",
  JWT_SECRET: "dev-jwt-secret-xx",
  IMAP_SECRET: "0123456789abcdef0123456789abcdef",
  WEB_ORIGIN: "http://localhost:3000",
};

function withEnv(extra: Record<string, string | undefined>) {
  const keys = [
    ...Object.keys(required),
    "LLM_PROVIDER",
    "OLLAMA_BASE_URL",
    "OLLAMA_MODEL",
    "OLLAMA_TIMEOUT_MS",
    "PI_AUTH_PATH",
  ];
  const prev: Record<string, string | undefined> = {};
  for (const k of keys) prev[k] = process.env[k];
  for (const [k, v] of Object.entries(required)) process.env[k] = v;
  for (const [k, v] of Object.entries(extra)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  resetConfigCache();
  return () => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    resetConfigCache();
  };
}

afterEach(() => {
  resetConfigCache();
});

describe("LLM config", () => {
  it("defaults to pi", () => {
    const restore = withEnv({
      LLM_PROVIDER: undefined,
      OLLAMA_BASE_URL: undefined,
      OLLAMA_MODEL: undefined,
      OLLAMA_TIMEOUT_MS: undefined,
    });
    try {
      const cfg = getConfig();
      expect(cfg.LLM_PROVIDER).toBe("pi");
      expect(cfg.OLLAMA_BASE_URL).toBe("http://127.0.0.1:11434");
      expect(cfg.OLLAMA_TIMEOUT_MS).toBe(120_000);
    } finally {
      restore();
    }
  });

  it("accepts ollama with model", () => {
    const restore = withEnv({
      LLM_PROVIDER: "ollama",
      OLLAMA_MODEL: "qwen3.5:4b",
      OLLAMA_BASE_URL: "http://10.0.0.1:11434",
    });
    try {
      const cfg = getConfig();
      expect(cfg.LLM_PROVIDER).toBe("ollama");
      expect(cfg.OLLAMA_MODEL).toBe("qwen3.5:4b");
      expect(cfg.OLLAMA_BASE_URL).toBe("http://10.0.0.1:11434");
    } finally {
      restore();
    }
  });

  it("rejects ollama without model", () => {
    const restore = withEnv({
      LLM_PROVIDER: "ollama",
      OLLAMA_MODEL: "",
    });
    try {
      expect(() => getConfig()).toThrow(/OLLAMA_MODEL|Invalid config/i);
    } finally {
      restore();
    }
  });
});