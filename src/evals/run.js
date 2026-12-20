import { runEvals } from "./runner.js";
const report = await runEvals();
console.log(`AI Support Agent evals: ${report.passed}/${report.total} passed (${Math.round(report.passRate * 100)}%)`);
console.log(`citation recall ${report.citationRecall} | tool accuracy ${report.toolAccuracy} | keyword coverage ${report.avgKeywordCoverage} | avg latency ${report.avgLatencyMs}ms`);
for (const r of report.results) console.log(`${r.passed ? "PASS" : "FAIL"} ${r.id} keywords=${r.keywordScore} citation=${r.citationOk} tool=${r.toolOk}${r.missingKeywords.length ? ` missing=${r.missingKeywords.join(", ")}` : ""}`);
if (report.passRate < 0.9) process.exit(1);
