import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { answerQuestion, documents, retriever } from "./agent/agent.js";
import { toolDefinitions } from "./agent/tools.js";
import { AnswerCache } from "./cache/cache.js";
import { runEvals } from "./evals/runner.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const cache = new AnswerCache();
export const metrics = { requests: 0, cacheHits: 0, toolCalls: 0, totalLatencyMs: 0 };

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));
  app.use(express.static(path.join(__dirname, "../public")));

  app.get("/health", (_req, res) => res.json({ status: "ok", cache: cache.mode, documents: documents.length, uptimeSeconds: Math.round(process.uptime()) }));
  app.get("/api/docs", (_req, res) => res.json(documents.map(({ id, title, category }) => ({ id, title, category }))));
  app.get("/api/tools", (_req, res) => res.json(toolDefinitions));
  app.get("/api/metrics", (_req, res) => res.json({ ...metrics, avgLatencyMs: metrics.requests ? Math.round(metrics.totalLatencyMs / metrics.requests) : 0, cacheMode: cache.mode }));

  app.get("/api/search", (req, res) => {
    const q = String(req.query.q || "");
    if (!q) return res.status(400).json({ error: "q is required" });
    res.json(retriever.search(q, 5).map(({ id, title, category, score }) => ({ id, title, category, score })));
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const result = await answerQuestion(req.body?.question, { cache });
      metrics.requests++; metrics.toolCalls += result.toolCalls.length; metrics.totalLatencyMs += result.latencyMs;
      if (result.cached) metrics.cacheHits++;
      res.json(result);
    } catch (err) { res.status(400).json({ error: err.message }); }
  });

  app.post("/api/evals/run", async (_req, res) => res.json(await runEvals()));
  app.use((_req, res) => res.status(404).json({ error: "not found" }));
  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 3000;
  await cache.connect();
  createApp().listen(port, () => console.log(`AI Support Agent listening on http://localhost:${port} (cache: ${cache.mode})`));
}
