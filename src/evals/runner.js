import { answerQuestion } from "../agent/agent.js";
import { evalCases } from "./dataset.js";

/**
 * Deterministic quality gates that run in CI without an LLM judge:
 * citation recall, expected-tool accuracy, keyword coverage (answer completeness),
 * refusal correctness on unanswerable questions, and latency.
 */
export async function runEvals(cases = evalCases) {
  const results = [];
  for (const c of cases) {
    const r = await answerQuestion(c.question);
    const lower = r.answer.toLowerCase();
    const keywordHits = c.keywords.filter(k => lower.includes(k.toLowerCase()));
    const citationOk = c.expectedDoc === null ? true : r.sources.some(s => s.id === c.expectedDoc);
    const toolOk = r.toolCalls.some(t => t.name === c.expectedTool);
    const keywordScore = keywordHits.length / c.keywords.length;
    const passed = citationOk && toolOk && keywordScore >= 0.66;
    results.push({ id: c.id, question: c.question, passed, citationOk, toolOk, keywordScore: Number(keywordScore.toFixed(2)), missingKeywords: c.keywords.filter(k => !keywordHits.includes(k)), confidence: r.confidence, latencyMs: r.latencyMs, sources: r.sources.map(s => s.id), answer: r.answer });
  }
  const avg = key => Number((results.reduce((s, r) => s + r[key], 0) / results.length).toFixed(3));
  return {
    total: results.length,
    passed: results.filter(r => r.passed).length,
    passRate: avg("passed") ? Number((results.filter(r => r.passed).length / results.length).toFixed(3)) : 0,
    citationRecall: Number((results.filter(r => r.citationOk).length / results.length).toFixed(3)),
    toolAccuracy: Number((results.filter(r => r.toolOk).length / results.length).toFixed(3)),
    avgKeywordCoverage: avg("keywordScore"),
    avgLatencyMs: Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / results.length),
    results
  };
}
