"""MCP server (stdio) that proxies the AI Financial Twin REST API."""

from __future__ import annotations

import json
import os
from typing import Any

import httpx
from mcp.server.fastmcp import FastMCP

DEFAULT_BASE_URL = "http://127.0.0.1:3000"
ENV_BASE = "AI_FINANCIAL_TWIN_API_BASE"


def base_url() -> str:
    return os.environ.get(ENV_BASE, DEFAULT_BASE_URL).rstrip("/")


mcp = FastMCP(
    "AI Financial Twin",
    instructions=(
        "Proxies the AI Financial Twin HTTP API: transaction CRUD, filters, health, "
        "and monthly summaries. Configure the backend URL with AI_FINANCIAL_TWIN_API_BASE "
        f"(default {DEFAULT_BASE_URL}). JSON bodies use ISO 8601 for timestamps."
    ),
)


def _format_response(status_code: int, body: Any) -> str:
    return json.dumps(
        {"ok": 200 <= status_code < 300, "status_code": status_code, "data": body},
        ensure_ascii=False,
        indent=2,
        default=str,
    )


async def _request(
    method: str,
    path: str,
    *,
    params: dict[str, Any] | None = None,
    json_body: Any | None = None,
) -> str:
    url = f"{base_url()}{path}"
    async with httpx.AsyncClient(timeout=60.0) as client:
        r = await client.request(method, url, params=params, json=json_body)
        if r.status_code == 204:
            return _format_response(r.status_code, None)
        try:
            data = r.json()
        except Exception:
            data = r.text
        return _format_response(r.status_code, data)


@mcp.tool()
async def api_health_check() -> str:
    """Check backend health (GET /api/health)."""
    return await _request("GET", "/api/health")


@mcp.tool()
async def list_transactions(
    month: str | None = None,
    category: str | None = None,
    account: str | None = None,
    direction: str | None = None,
    min_amount: float | None = None,
    max_amount: float | None = None,
) -> str:
    """List transactions with optional filters (GET /api/transactions)."""
    params: dict[str, Any] = {}
    if month is not None:
        params["month"] = month
    if category is not None:
        params["category"] = category
    if account is not None:
        params["account"] = account
    if direction is not None:
        params["direction"] = direction
    if min_amount is not None:
        params["minAmount"] = min_amount
    if max_amount is not None:
        params["maxAmount"] = max_amount
    return await _request("GET", "/api/transactions", params=params or None)


@mcp.tool()
async def get_transaction(transaction_id: str) -> str:
    """Fetch one transaction by id (GET /api/transactions/{id})."""
    return await _request("GET", f"/api/transactions/{transaction_id}")


@mcp.tool()
async def create_transaction(transaction: dict[str, Any]) -> str:
    """Create a transaction (POST /api/transactions). Body matches backend TransactionCreate."""
    return await _request("POST", "/api/transactions", json_body=transaction)


@mcp.tool()
async def update_transaction(transaction_id: str, patch: dict[str, Any]) -> str:
    """Partial update (PUT /api/transactions/{id})."""
    return await _request("PUT", f"/api/transactions/{transaction_id}", json_body=patch)


@mcp.tool()
async def delete_transaction(transaction_id: str) -> str:
    """Delete a transaction (DELETE /api/transactions/{id})."""
    return await _request("DELETE", f"/api/transactions/{transaction_id}")


@mcp.tool()
async def monthly_transactions_summary() -> str:
    """Per-month totals and transaction counts (GET /api/transactions-summary/monthly)."""
    return await _request("GET", "/api/transactions-summary/monthly")


@mcp.resource("financial-twin://openapi")
async def fetch_openapi_document() -> str:
    """OpenAPI 3 document from the backend (/openapi.json)."""
    url = f"{base_url()}/openapi.json"
    async with httpx.AsyncClient(timeout=60.0) as client:
        r = await client.get(url)
        if r.is_error:
            return json.dumps(
                {"error": "failed to fetch openapi", "status_code": r.status_code, "detail": r.text},
                ensure_ascii=False,
                indent=2,
            )
        return r.text


def main() -> None:
    mcp.run()


if __name__ == "__main__":
    main()
