import test from "node:test";
import assert from "node:assert/strict";
import { generate, providerSchema } from "../src/providers";
import { modelCatalog } from "../src/model-catalog";
import { credentialsSchema } from "../src/provider-credentials";
import { providerIds, providerLabel } from "../src/provider-list";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AISettings } from "../src/ai-settings";

const credentials = { provider: "anthropic" as const, apiKey: "sk-ant-mock-only-key" };

test("Anthropic is a known provider with a label and a credentials schema", () => {
  assert.ok(providerSchema.safeParse("anthropic").success);
  assert.ok(providerIds.includes("anthropic"));
  assert.equal(providerLabel("anthropic"), "Anthropic API");
  assert.ok(credentialsSchema.safeParse(credentials).success);
  assert.ok(!credentialsSchema.safeParse({ provider: "anthropic", apiKey: "x" }).success);
});

test("Anthropic Messages request carries the key, system prompt and token limit", async () => {
  const original = globalThis.fetch;
  let url = "", headers: any, body: any;
  globalThis.fetch = async (u, options) => {
    url = String(u);
    headers = options?.headers;
    body = JSON.parse(options?.body as string);
    return Response.json({
      id: "msg_1",
      model: "claude-test",
      stop_reason: "end_turn",
      content: [
        { type: "text", text: '{"ok":' },
        { type: "thinking", thinking: "skipped" },
        { type: "text", text: "true}" },
      ],
      usage: { input_tokens: 8, output_tokens: 4 },
    });
  };
  try {
    const r = await generate("anthropic", "claude-test", "Return JSON", 100, credentials, { systemPrompt: "Be brief" });
    assert.equal(url, "https://api.anthropic.com/v1/messages");
    assert.equal(headers["x-api-key"], credentials.apiKey);
    assert.equal(headers["anthropic-version"], "2023-06-01");
    assert.equal(body.model, "claude-test");
    assert.equal(body.max_tokens, 100);
    assert.equal(body.system, "Be brief");
    assert.equal("temperature" in body, false);
    assert.equal(r.text, '{"ok":true}');
    assert.equal((r.usage as any).output_tokens, 4);
    assert.equal((r.usage as any).requestId, "msg_1");
    await generate("anthropic", "claude-test", "x", 10, credentials, { temperature: 0.2 });
    assert.equal(body.temperature, 0.2);
  } finally {
    globalThis.fetch = original;
  }
});

test("Anthropic truncation and API errors fail with a clear message and no key leak", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      Response.json({ stop_reason: "max_tokens", content: [{ type: "text", text: "{" }] });
    await assert.rejects(() => generate("anthropic", "claude-test", "x", 10, credentials), /truncated/);
    globalThis.fetch = async () =>
      Response.json({ error: { message: "model: not_found" } }, { status: 404 });
    await assert.rejects(
      () => generate("anthropic", "claude-test", "x", 10, credentials),
      (e: Error) => /404/.test(e.message) && /not_found/.test(e.message) && !e.message.includes(credentials.apiKey),
    );
    await assert.rejects(
      () => generate("anthropic", "claude-test", "x", 10, { provider: "openrouter", apiKey: "mock-only-key" }),
      /do not match/,
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("Anthropic model catalog lists models by display name and rejects a bad key", async () => {
  const original = globalThis.fetch;
  let url = "", headers: any;
  try {
    globalThis.fetch = async (u, options) => {
      url = String(u);
      headers = options?.headers;
      return Response.json({
        data: [
          { id: "claude-b", display_name: "Beta" },
          { id: "claude-a", display_name: "Alpha" },
          { id: "claude-c" },
        ],
      });
    };
    const result = await modelCatalog("anthropic", credentials);
    assert.ok(url.startsWith("https://api.anthropic.com/v1/models"));
    assert.equal(headers["x-api-key"], credentials.apiKey);
    assert.deepEqual(result.models.map((m) => m.id), ["claude-a", "claude-b", "claude-c"]);
    globalThis.fetch = async () => new Response("{}", { status: 401 });
    await assert.rejects(() => modelCatalog("anthropic", credentials), /rejected the saved API key/);
  } finally {
    globalThis.fetch = original;
  }
});

test("Admin AI settings offer Anthropic and ask for its API key", () => {
  const html = renderToStaticMarkup(
    React.createElement(AISettings as any, {
      saved: { provider: "anthropic", model: "claude-test" },
      configured: { openrouter: false, bedrock: false, anthropic: false },
      refresh: async () => {},
    }),
  );
  assert.match(html, /<option value="anthropic"[^>]*>Anthropic API<\/option>/);
  assert.match(html, /Anthropic API<\/strong>|Anthropic API key/);
});
