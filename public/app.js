const messages = document.querySelector("#messages");
const add = (text, who, meta = "") => { const d = document.createElement("div"); d.className = `msg ${who}`; d.textContent = text; if (meta) { const m = document.createElement("div"); m.className = "meta"; m.innerHTML = meta; d.appendChild(m); } messages.appendChild(d); messages.scrollTop = messages.scrollHeight; };
async function ask(question) {
  add(question, "user");
  const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question }) });
  const r = await res.json();
  const sources = r.sources?.length ? `<span class="sources">Sources: ${r.sources.map(s => `[${s.ref}] ${s.title}`).join(" · ")}</span><br>` : "";
  add(r.answer || r.error, "bot", `${sources}Tool: ${r.toolCalls?.map(t => t.name).join(", ") || "—"} · confidence ${r.confidence} · ${r.latencyMs}ms${r.cached ? " · cached" : ""}`);
  refreshMetrics();
}
document.querySelector("#form").addEventListener("submit", e => { e.preventDefault(); const i = document.querySelector("#input"); ask(i.value); i.value = ""; });
document.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => ask(b.dataset.q)));
document.querySelector("#runEvals").addEventListener("click", async () => {
  const out = document.querySelector("#evalOut"); out.innerHTML = "<p class='muted'>Running…</p>";
  const r = await (await fetch("/api/evals/run", { method: "POST" })).json();
  out.innerHTML = [["Pass rate", `${r.passed}/${r.total}`], ["Citation recall", r.citationRecall], ["Tool accuracy", r.toolAccuracy], ["Keyword coverage", r.avgKeywordCoverage], ["Avg latency", `${r.avgLatencyMs}ms`]]
    .map(([k, v]) => `<div class="stat"><b>${v}</b>${k}</div>`).join("");
});
async function refreshMetrics() { const m = await (await fetch("/api/metrics")).json(); document.querySelector("#metrics").textContent = `Requests ${m.requests} · cache hits ${m.cacheHits} (${m.cacheMode}) · tool calls ${m.toolCalls} · avg ${m.avgLatencyMs}ms`; }
fetch("/health").then(r => r.json()).then(h => document.querySelector("#health").textContent = `● ${h.status} · ${h.documents} docs · cache: ${h.cache}`);
refreshMetrics();
