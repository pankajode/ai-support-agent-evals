# AI Support Agent with Evals

![CI](https://img.shields.io/badge/CI-tests%20%2B%20evals-brightgreen) ![Node](https://img.shields.io/badge/node-%3E%3D20-339933) ![Docker](https://img.shields.io/badge/docker-ready-2496ED) ![License](https://img.shields.io/badge/license-MIT-blue)

A production-style AI customer-support agent built by **Pankaj Ode**. It answers from a support knowledge base with **cited RAG retrieval**, calls **tools** (order lookup, system status, human escalation), caches confident answers in **Redis**, and — the part most demos skip — ships a **labelled eval suite** that measures answer quality in CI.

**Runs with zero configuration and no API key.** An OpenAI model can be enabled optionally for generation; retrieval, tools, caching, and evals work either way.

![Dashboard](docs/dashboard.svg)

## Why this project

Hiring teams building AI agents (support automation, agent platforms, applied AI) look for three things: grounded answers instead of hallucinations, reliable tool use, and evidence the system is measured. This repo demonstrates all three in one small, readable codebase.

## Features

- **RAG document search** — dependency-free TF-IDF retriever over 12 support articles, title-weighted, returning ranked passages with scores and citations `[1] [2]`.
- **Tool calling** — intent router selects `search_knowledge`, `get_order_status`, `get_system_status`, or `create_support_ticket`; every response includes the tool trace.
- **Grounded answers + refusal** — answers are composed only from retrieved passages; unanswerable questions get an honest refusal and an escalation offer instead of a hallucination.
- **Redis caching** — confident answers cached with TTL when `REDIS_URL` is set; automatic in-memory fallback for local dev and tests.
- **Optional OpenAI generation** — set `USE_OPENAI=true` and `OPENAI_API_KEY` to generate from retrieved context with citations; falls back to extractive answers on any error.
- **Evals** — 13 labelled cases scoring citation recall, tool accuracy, keyword coverage (completeness), refusal correctness, and latency. CI fails below a 90% pass rate.
- **Dashboard** — chat UI showing sources, tool used, confidence, latency, cache hits, live metrics, and a one-click eval run.
- **Docker + Compose** — app + Redis with healthcheck; GitHub Actions runs tests and evals on every push.

## Quick start

```bash
npm install
npm start          # http://localhost:3000
npm test           # 8 tests
npm run eval       # answer-quality report
```

With Docker (includes Redis):

```bash
docker compose up --build
```

Try: *"How long does a refund take?"* · *"Where is order ORD-1001?"* · *"What happens when I hit the API rate limit?"* · *"Escalate this urgent issue to a human"*

## Eval results

```
AI Support Agent evals: 13/13 passed (100%)
citation recall 1.0 | tool accuracy 1.0 | keyword coverage 1.0 | avg latency ~1ms
```

Each case declares the expected source document, expected tool, and required answer keywords, so regressions in retrieval, routing, or completeness fail loudly. See [`src/evals/dataset.js`](src/evals/dataset.js).

## Architecture

```mermaid
flowchart LR
  UI[Dashboard] --> API[Express API]
  API --> Cache{Redis cache}
  Cache -- hit --> UI
  API --> Router[Intent router]
  Router --> RAG[TF-IDF retriever<br/>12 support docs]
  Router --> Tools[Tools: orders · status · tickets]
  RAG --> Gen[Grounded answer<br/>extractive or OpenAI]
  Gen --> UI
  Evals[Eval suite<br/>13 labelled cases] --> Router
```

| Layer | Implementation | Production swap |
|---|---|---|
| Retrieval | TF-IDF cosine, title-weighted | pgvector / OpenSearch embeddings |
| Generation | Extractive (default) or OpenAI | Any LLM with citation prompting |
| Cache | Redis TTL, memory fallback | Redis Cluster |
| Tools | In-memory order/ticket services | Real order, status, and CRM APIs |
| Evals | Deterministic labelled cases in CI | + LLM-as-judge, online feedback |

Details: [`docs/architecture.md`](docs/architecture.md)

## API

| Endpoint | Description |
|---|---|
| `POST /api/chat` `{ "question": "..." }` | Answer with sources, tool trace, confidence, latency |
| `GET /api/search?q=refund` | Ranked knowledge-base results |
| `POST /api/evals/run` | Run the eval suite, return metrics |
| `GET /api/docs` · `GET /api/tools` · `GET /api/metrics` · `GET /health` | Introspection |

```bash
curl -X POST localhost:3000/api/chat -H 'content-type: application/json' \
  -d '{"question":"Where is order ORD-1001?"}'
```

## Configuration

Copy `.env.example`. All variables are optional: `PORT`, `REDIS_URL`, `USE_OPENAI`, `OPENAI_API_KEY`, `OPENAI_MODEL`.

## Project structure

```
src/agent/      intent router, tool definitions + implementations
src/rag/        TF-IDF retriever
src/cache/      Redis / in-memory answer cache
src/knowledge/  support articles
src/evals/      labelled dataset, runner, CLI report
src/server.js   Express API + dashboard hosting
public/         dashboard (HTML/CSS/JS, no build step)
tests/          node:test suite (retrieval, tools, refusal, cache, API, evals)
```

## Roadmap

- Embedding retrieval with pgvector and hybrid BM25 + vector ranking
- Streaming responses and conversation memory with summarisation
- LLM-as-judge evals plus human-feedback capture in the dashboard
- Auth, per-workspace knowledge bases, and rate limiting

## Author

**Pankaj Ode** — backend/full-stack engineer (Node.js, Python, Redis, AWS, Docker), MS Computer Science candidate. [GitHub](https://github.com/pankajode) · [LinkedIn](https://www.linkedin.com/in/pankajode)

## License

MIT
