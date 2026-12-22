import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handle, reserve } from "./assistant.mjs";

const config = JSON.parse(readFileSync(new URL("./wrangler.json", import.meta.url))).vars;
const paper = { slug: "sampling", author_array: [{ first: "Yu", last: "He" }], summary: "Sampling dynamics" };
const library = [paper, { ...paper, slug: "contests", summary: "Contest theory" }];
const question = { question: "Explain the main result", paper: "sampling" };

function request(body, origin = config.SITE_ORIGIN, method = "POST") {
  return new Request("https://example.org/ask", {
    method,
    headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": "192.0.2.1" },
    body: method === "POST" ? JSON.stringify(body) : null,
  });
}

function setup(t, respond) {
  let state;
  const quota = {
    take(visitor) {
      assert.match(visitor, /^[0-9a-f]{64}$/);
      const next = reserve(state, "2026-12-22", visitor, config);
      if (!next) return false;
      state = next;
      return true;
    },
  };
  const env = { ...config, OPENAI_API_KEY: "not-a-real-key", QUOTA: { getByName: () => quota } };
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === config.SITE_ORIGIN + "/assets/research.json") return Response.json(library);
    assert.equal(url, "https://api.openai.com/v1/responses");
    calls.push(JSON.parse(options.body));
    return respond();
  });
  return { env, calls };
}
function success(sources) {
  const text = JSON.stringify({ answer: "Here is the result.", sources });
  return Response.json({ status: "completed", output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text }] }] });
}

test("limits are shared across visitors, with a fresh budget every UTC day", () => {
  const limits = { DAILY_TOTAL: 3, DAILY_PER_IP: 2 };
  let state = reserve(null, "day1", "a", limits);
  state = reserve(state, "day1", "a", limits);
  assert.equal(reserve(state, "day1", "a", limits), null);
  state = reserve(state, "day1", "b", limits);
  assert.equal(reserve(state, "day1", "c", limits), null);
  assert.deepEqual(reserve(state, "day2", "a", limits), { day: "day2", total: 1, counts: { a: 1 } });
});

test("no upstream calls for wrong origin, missing key, preflight, invalid input or unknown paper", async (t) => {
  const { env, calls } = setup(t);
  assert.equal((await handle(request(question, "https://other.example"), env)).status, 403);
  assert.equal((await handle(request(question), config)).status, 503);
  assert.equal((await handle(request(null, undefined, "OPTIONS"), env)).status, 204);
  for (const bad of [{ ...question, paper: "missing" }, { question: "x".repeat(601) }, { question: "" }, { ...question, previous: 23 }])
    assert.equal((await handle(request(bad), env)).status, 400);
  assert.equal(calls.length, 0);
});

test("only server-side model, settings, sources and selected paper reach OpenAI", async (t) => {
  const { env, calls } = setup(t, () => success(["sampling", "sampling"]));
  const res = await handle(request({ ...question, model: "other-model", max_output_tokens: 99999, notes: ["untrusted"] }), env);
  assert.equal(res.headers.get("access-control-allow-origin"), config.SITE_ORIGIN);
  assert.deepEqual(await res.json(), { answer: "Here is the result.", sources: ["sampling"] });
  assert.equal(calls[0].model, config.MODEL);
  assert.equal(calls[0].reasoning.effort, config.REASONING);
  assert.equal(calls[0].max_output_tokens, config.MAX_OUTPUT_TOKENS);
  assert.equal(calls[0].store, false);
  assert.equal(JSON.parse(calls[0].input).notes.length, 1);
  assert.doesNotMatch(calls[0].input, /192\.0|untrusted|Contest theory/);
});

test("invalid sources, partial output and upstream failures trigger fallback without retries or error leaks", async (t) => {
  const outcomes = [success(["contests"]), Response.json({ status: "incomplete" }), new Response("sensitive detail", { status: 429 })];
  const { env, calls } = setup(t, () => outcomes.shift());
  for (let i = 0; i < 3; i++) {
    const response = await handle(request(question), env);
    assert.equal(response.status, 503);
    assert.equal(await response.text(), "");
  }
  assert.equal(calls.length, 3);
});

test("a burst is capped before model calls", async (t) => {
  const { env, calls } = setup(t, () => success(["contests"]));
  const replies = await Promise.all(Array.from({ length: 14 }, () => handle(request({ question: "Which contests?" }), env)));
  assert.equal(calls.length, 10);
  assert.equal(replies.filter((r) => r.status === 429).length, 4);
  assert.equal(replies.filter((r) => r.status === 200).length, 10);
});
