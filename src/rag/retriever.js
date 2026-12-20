const STOP = new Set("a an and are as at be by can do does for from how i if in is it my of on or the to what when where who why with you your".split(" "));

export function tokenize(text = "") {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/)
    .map(t => t.replace(/^-+|-+$/g, ""))
    .filter(t => t.length > 2 && !STOP.has(t))
    .map(stem);
}
function stem(word) {
  return word.replace(/(ing|edly|edly|ed|es|s)$/, m => word.length > 5 ? "" : m);
}

/** Small, dependency-free TF-IDF retriever. Swap this class for pgvector/OpenSearch in production. */
export class Retriever {
  constructor(documents) {
    this.documents = documents;
    this.df = new Map();
    this.vectors = documents.map(doc => {
      const counts = new Map();
      // Title terms are weighted because support questions usually name the topic.
      for (const t of [...tokenize(doc.title), ...tokenize(doc.title), ...tokenize(doc.category), ...tokenize(doc.body)]) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
      for (const t of counts.keys()) this.df.set(t, (this.df.get(t) || 0) + 1);
      return counts;
    });
  }
  idf(term) { return Math.log(1 + this.documents.length / (1 + (this.df.get(term) || 0))) + 1; }
  search(query, limit = 3) {
    const q = new Map();
    for (const t of tokenize(query)) q.set(t, (q.get(t) || 0) + 1);
    if (!q.size) return [];
    const qNorm = Math.sqrt([...q].reduce((s, [t, n]) => s + (n * this.idf(t)) ** 2, 0)) || 1;
    return this.documents.map((doc, i) => {
      const vec = this.vectors[i];
      let dot = 0, norm = 0;
      for (const [t, n] of vec) { const w = (1 + Math.log(n)) * this.idf(t); norm += w * w; }
      for (const [t, n] of q) if (vec.has(t)) dot += n * this.idf(t) * (1 + Math.log(vec.get(t))) * this.idf(t);
      const score = dot / (qNorm * (Math.sqrt(norm) || 1));
      return { ...doc, score: Number(score.toFixed(4)) };
    }).filter(d => d.score > 0.03).sort((a, b) => b.score - a.score).slice(0, limit);
  }
}
