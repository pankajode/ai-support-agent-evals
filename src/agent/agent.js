import { documents } from "../knowledge/documents.js";
import { Retriever } from "../rag/retriever.js";
import { createTools } from "./tools.js";

const retriever = new Retriever(documents);
const tools = createTools(retriever);

function sentences(text) {
  return text.replace(/\b([ap])\.m\./gi, "$1m").match(/[^.!?]+[.!?]+/g)?.map(s => s.trim().replace(/\b([ap])m\b/gi, "$1.m.")) || [text];
}
function groundedAnswer(docs) {
  const [top, second] = docs;
  const lines = sentences(top.body).slice(0, 4);
  let answer = lines.join(" ");
  if (second && second.score > top.score * 0.65) answer += ` Related: ${sentences(second.body)[0]}`;
  return answer;
}

/** Optional OpenAI generation. The agent is fully functional without a key. */
async function maybeGenerateWithOpenAI(question, docs) {
  if (!process.env.OPENAI_API_KEY || process.env.USE_OPENAI !== "true") return null;
  try {
    const context = docs.map((d, i) => `[${i + 1}] ${d.title}: ${d.body}`).join("\n\n");
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", temperature: 0.1, messages: [
        { role: "system", content: "Answer only from the supplied support context. Be concise, include steps, and cite sources as [1], [2]. If context is insufficient, say so." },
        { role: "user", content: `Context:\n${context}\n\nQuestion: ${question}` }
      ] })
    });
    if (!res.ok) return null;
    return (await res.json()).choices?.[0]?.message?.content || null;
  } catch { return null; }
}

export async function answerQuestion(rawQuestion, { cache } = {}) {
  const started = performance.now();
  const question = String(rawQuestion || "").trim();
  if (!question) throw new Error("question is required");
  if (cache) { const hit = await cache.get(question); if (hit) return { ...hit, cached: true, latencyMs: Math.round(performance.now() - started) }; }

  const lower = question.toLowerCase();
  const toolCalls = [];
  let answer, sources = [], confidence = 0.9;

  const orderId = question.match(/ORD-\d{4}/i)?.[0]?.toUpperCase();
  if (orderId || /\border (status|tracking)\b/.test(lower)) {
    const result = tools.get_order_status({ orderId: orderId || "unknown" });
    toolCalls.push({ name: "get_order_status", arguments: { orderId: orderId || null }, result });
    answer = orderId
      ? `Order ${result.orderId} is ${result.status.toLowerCase()}. Carrier: ${result.carrier || "pending"}. ETA: ${result.eta}.${result.tracking ? ` Tracking: ${result.tracking}.` : ""}`
      : "I can check that for you — please share the order ID, for example ORD-1001.";
    confidence = orderId ? 0.98 : 0.75;
  } else if (/\b(status|outage|down|incident|operational)\b/.test(lower) && /\b(system|service|api|platform|site)\b/.test(lower)) {
    const result = tools.get_system_status();
    toolCalls.push({ name: "get_system_status", arguments: {}, result });
    sources = tools.search_knowledge({ query: question });
    answer = `${result.note} No active incidents are reported. ${sources[0] ? sentences(sources[0].body)[1] || "" : ""}`.trim();
    confidence = 0.95;
  } else if (/\b(human|agent|escalate|ticket|specialist|talk to someone)\b/.test(lower)) {
    const priority = /\b(urgent|production|down|critical)\b/.test(lower) ? "high" : "normal";
    const result = tools.create_support_ticket({ summary: question, priority });
    toolCalls.push({ name: "create_support_ticket", arguments: { summary: question, priority }, result });
    sources = tools.search_knowledge({ query: "support hours escalation" });
    answer = `I've escalated this to a human specialist. Ticket ${result.ticketId} is ${result.status} with ${priority} priority; ${result.sla}. Live support is available Monday to Friday, 9 a.m. to 6 p.m. Eastern Time.`;
    confidence = 0.96;
  } else {
    sources = tools.search_knowledge({ query: question });
    toolCalls.push({ name: "search_knowledge", arguments: { query: question }, result: sources.map(s => ({ id: s.id, score: s.score })) });
    if (!sources.length || sources[0].score < 0.08) {
      answer = "I don't have a reliable answer for that in the support documentation. I can create a ticket for a human specialist — just ask me to escalate.";
      confidence = 0.35;
    } else {
      answer = (await maybeGenerateWithOpenAI(question, sources)) || groundedAnswer(sources);
      confidence = Math.min(0.97, 0.55 + sources[0].score);
    }
  }

  const result = {
    question, answer,
    sources: sources.map((s, i) => ({ ref: i + 1, id: s.id, title: s.title, category: s.category, score: s.score })),
    toolCalls, confidence: Number(confidence.toFixed(2)),
    model: process.env.USE_OPENAI === "true" && process.env.OPENAI_API_KEY ? (process.env.OPENAI_MODEL || "gpt-4o-mini") : "local-extractive-rag",
    cached: false, latencyMs: Math.round(performance.now() - started)
  };
  if (cache && confidence >= 0.6) await cache.set(question, result);
  return result;
}

export { retriever, documents };
