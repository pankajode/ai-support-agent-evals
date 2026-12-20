import test from "node:test";
import assert from "node:assert/strict";
import { answerQuestion, retriever } from "../src/agent/agent.js";
import { AnswerCache } from "../src/cache/cache.js";
import { runEvals } from "../src/evals/runner.js";
import { createApp } from "../src/server.js";

test("retriever ranks the refund document first", () => {
  assert.equal(retriever.search("how long does a refund take")[0].id, "billing-refunds");
});
test("agent answers with citations from retrieved docs", async () => {
  const r = await answerQuestion("How long is a password reset link valid?");
  assert.match(r.answer, /30 minutes/);
  assert.equal(r.sources[0].id, "password-reset");
  assert.equal(r.toolCalls[0].name, "search_knowledge");
});
test("agent calls the order tool", async () => {
  const r = await answerQuestion("Where is order ORD-1001?");
  assert.equal(r.toolCalls[0].name, "get_order_status");
  assert.match(r.answer, /out for delivery/i);
});
test("agent escalates to a human with a ticket", async () => {
  const r = await answerQuestion("Urgent: escalate to a human specialist");
  assert.equal(r.toolCalls[0].name, "create_support_ticket");
  assert.match(r.answer, /SUP-\d+/);
});
test("agent refuses unanswerable questions instead of hallucinating", async () => {
  const r = await answerQuestion("What is the weather on Mars tomorrow?");
  assert.match(r.answer, /don't have a reliable answer/);
  assert.ok(r.confidence < 0.6);
});
test("cache returns hits on repeat questions", async () => {
  const cache = new AnswerCache(); await cache.connect();
  const first = await answerQuestion("How fast is express shipping?", { cache });
  const second = await answerQuestion("How fast is express shipping?", { cache });
  assert.equal(first.cached, false); assert.equal(second.cached, true);
});
test("eval suite passes quality gates", async () => {
  const report = await runEvals();
  assert.ok(report.passRate >= 0.9, JSON.stringify(report.results.filter(r => !r.passed)));
  assert.ok(report.toolAccuracy >= 0.9);
});
test("HTTP API serves health, chat, and evals", async () => {
  const server = createApp().listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await (await fetch(`${base}/health`)).json()).status, "ok");
    const chat = await (await fetch(`${base}/api/chat`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: "What is the API rate limit?" }) })).json();
    assert.match(chat.answer, /429|600 requests/);
    const evals = await (await fetch(`${base}/api/evals/run`, { method: "POST" })).json();
    assert.equal(evals.total, 13);
  } finally { server.close(); }
});
