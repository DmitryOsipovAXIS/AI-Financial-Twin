# AI Financial Twin

Prototype stack for a **bank-style “financial twin”**: customer transaction data lives in your systems, while **LLMs interact only through a narrow, auditable interface**—the **Model Context Protocol (MCP)**—instead of receiving database credentials, full exports, or ad-hoc SQL.

This README describes **what the project is for**, how it relates to **privacy and GDPR-oriented design**, and **how to run everything** (API + MCP server).

---

## Purpose

- **Financial twin for banks (and similar institutions)**  
  The backend stores and serves **structured transaction data** (PostgreSQL via Prisma) with a documented **REST API**.

- **MCP as a control layer for LLMs**  
  An MCP server exposes **tools** (health, list/create/update/delete transactions, monthly summaries, OpenAPI resource) that call that API over HTTP. The model does not need direct DB access; it issues **discrete, logged-shaped operations** rather than open-ended data dumps.

- **Stronger structure for LLM workflows**  
  Tools have **clear names, parameters, and responses** (JSON with `ok`, `status_code`, `data`). That encourages **predictable** agent behaviour compared to pasting raw tables or unstructured files into a chat.

---

## GDPR and data protection (design intent)

This repository is **not legal advice**. It implements **technical patterns** that teams often use when aligning with GDPR-style requirements:

| Principle (high level) | How this stack supports it |
|------------------------|----------------------------|
| **Data minimization** | The LLM sees only what each **tool call** returns, not the whole database. |
| **Purpose limitation** | Access is channelled through **defined API operations**, not arbitrary queries. |
| **Separation of duties** | The **database** stays behind the REST API; the **MCP process** talks HTTP to a **base URL** you control (e.g. internal network only). |
| **Accountability / logging** | MCP hosts (e.g. Cursor) and your API layer can log **who called which tool** and **when**; extend with your org’s audit requirements. |

**You remain responsible** for lawful basis, retention, DPA with processors, hosting location, anonymisation where required, and security hardening (TLS, auth, network policies). MCP reduces **accidental over-sharing** in the LLM layer; it does not by itself make processing lawful.

---

## Repository layout

```
AI-Financial-Twin/
├── backend/                 # Express + Prisma + PostgreSQL REST API
│   ├── src/
│   ├── prisma/
│   └── .env.example
└── mcp-server/              # Python MCP server (stdio) → HTTP API
    ├── pyproject.toml
    └── src/ai_financial_twin_mcp/
        └── server.py
```

---

## Backend API (Node.js)

**Stack:** Express 5, Prisma, PostgreSQL, Zod validation, Swagger UI.

### Prerequisites

- Node.js (LTS recommended)
- PostgreSQL reachable from your machine

### Setup

```bash
cd backend
cp .env.example .env
# Edit .env: set DATABASE_URL (and PORT if needed)
npm install
npm run db:migrate
npm run build
```

### Environment (`backend/.env`)

| Variable | Meaning |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `PORT` | HTTP port (default **3000** if unset) |

### Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Run API in dev mode (`ts-node-dev`, hot reload) |
| `npm run build` | `prisma generate` + TypeScript compile |
| `npm start` | Run compiled `dist/server.js` |
| `npm run db:migrate` | Prisma migrate (dev) |
| `npm run db:deploy` | Apply migrations (e.g. production) |
| `npm run db:generate` | Regenerate Prisma Client |

### HTTP surface (summary)

Base path **`/api`**:

- `GET /api/health` — health check  
- `GET /api/transactions` — list with optional filters (`month`, `category`, `account`, `direction`, `minAmount`, `maxAmount`)  
- `GET /api/transactions/:id` — one transaction  
- `POST /api/transactions` — create  
- `PUT /api/transactions/:id` — partial update  
- `DELETE /api/transactions/:id` — delete  
- `GET /api/transactions-summary/monthly` — monthly aggregates  

**Docs:** `GET /openapi.json`, UI at **`/api-docs`**.

---

## MCP server (Python + uv)

**Role:** stdio MCP server that **proxies** the REST API with **httpx**. LLM hosts spawn this process and call **tools**; it never embeds your DB URL.

### Prerequisites

- [uv](https://docs.astral.sh/uv/) installed
- Python **≥ 3.12** (managed by uv for this project)

### Setup

```bash
cd mcp-server
uv sync
```

### Environment

| Variable | Meaning |
|----------|---------|
| `AI_FINANCIAL_TWIN_API_BASE` | API root URL (default **`http://127.0.0.1:3000`**) |

### Run locally (stdio)

From `mcp-server`:

```bash
uv run ai-financial-twin-mcp
```

Equivalent:

```bash
uv run python -m ai_financial_twin_mcp.server
```

```bash
uv run python src/ai_financial_twin_mcp/server.py
```

**Note:** stdio servers wait for an MCP client; use your host’s MCP UI or **MCP Inspector** for interactive tests:

```bash
uv run mcp dev src/ai_financial_twin_mcp/server.py
```

### Exposed MCP tools (summary)

| Tool | Maps to |
|------|---------|
| `api_health_check` | `GET /api/health` |
| `list_transactions` | `GET /api/transactions` (maps `min_amount` / `max_amount` → query `minAmount` / `maxAmount`) |
| `get_transaction` | `GET /api/transactions/{id}` |
| `create_transaction` | `POST /api/transactions` |
| `update_transaction` | `PUT /api/transactions/{id}` |
| `delete_transaction` | `DELETE /api/transactions/{id}` |
| `monthly_transactions_summary` | `GET /api/transactions-summary/monthly` |

**Resource:** `financial-twin://openapi` — fetches `/openapi.json` from the configured base URL.

Tool results are JSON strings: `{ "ok", "status_code", "data" }`.

### Cursor / IDE MCP configuration (example)

Point the host at the **project virtualenv** (or `uv run` with **`cwd`** set to `mcp-server`) so `httpx` and the package resolve correctly. Example pattern:

```json
{
  "mcpServers": {
    "financial-twin": {
      "command": "C:\\path\\to\\mcp-server\\.venv\\Scripts\\python.exe",
      "args": ["-m", "ai_financial_twin_mcp.server"],
      "cwd": "C:\\path\\to\\mcp-server"
    }
  }
}
```

Adjust paths for your OS. If you use `uv run`, set `cwd` to the folder that contains `pyproject.toml` (and ensure the folder name matches the path on disk).

---

## Typical local workflow

1. Start PostgreSQL and apply migrations (`backend`).  
2. Start the API: `cd backend && npm run dev` (or `npm start` after build).  
3. Start or attach the MCP server with your LLM host, with `AI_FINANCIAL_TWIN_API_BASE` pointing at the API if not on `http://127.0.0.1:3000`.

---

## License

See package metadata in `backend/package.json` and `mcp-server/pyproject.toml` if specified.
