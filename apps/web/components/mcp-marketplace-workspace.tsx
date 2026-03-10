"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { apiClient } from "@/lib/api-client";
import type { MCPConnection } from "@/lib/types";

export function MCPMarketplaceWorkspace() {
  const [connections, setConnections] = useState<MCPConnection[]>([]);
  const [name, setName] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [authType, setAuthType] = useState<"oauth2" | "api_key" | "none">("api_key");
  const [token, setToken] = useState("");
  const [scopeText, setScopeText] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function loadConnections() {
    try {
      const rows = await apiClient.listMcpConnections();
      setConnections(rows);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load MCP connections");
    }
  }

  useEffect(() => {
    void loadConnections();
  }, []);

  async function createConnection() {
    setError(null);
    try {
      await apiClient.createMcpConnection({
        name,
        base_url: baseUrl,
        auth_type: authType,
        auth_data: token ? { token } : {},
        scopes: scopeText
          .split(",")
          .map((scope) => scope.trim())
          .filter(Boolean)
      });
      setName("");
      setBaseUrl("");
      setToken("");
      setScopeText("");
      await loadConnections();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to create MCP connection");
    }
  }

  async function checkHealth(connectionId: string) {
    setError(null);
    try {
      await apiClient.checkMcpHealth(connectionId);
      await loadConnections();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Health check failed");
    }
  }

  return (
    <section>
      <PageHeader
        title="MCP Marketplace"
        description="Connect MCP servers, validate health, and make them available to execution runs."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Connected MCPs</h3>
          <div className="mt-3 space-y-3">
            {connections.length === 0 && <p className="text-sm muted">No MCP servers connected.</p>}
            {connections.map((connection) => (
              <div
                key={connection.id}
                className="rounded-xl border border-[#e6decf] bg-white p-3 text-sm"
              >
                <div className="flex items-center justify-between">
                  <strong>{connection.name}</strong>
                  <StatusPill value={connection.status} />
                </div>
                <p className="mt-1 text-xs muted">{connection.base_url}</p>
                <p className="mt-2 text-xs">Scopes: {connection.scopes.join(", ") || "none"}</p>
                <button
                  className="mt-3 rounded-lg bg-[#0f766e] px-3 py-2 text-xs font-semibold text-white"
                  onClick={() => void checkHealth(connection.id)}
                >
                  Check Health
                </button>
              </div>
            ))}
          </div>
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Add MCP Server</h3>
          <form
            className="mt-3 space-y-3 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              void createConnection();
            }}
          >
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              placeholder="Server name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              placeholder="Base URL (example: https://tools.example.com)"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
            <select
              className="w-full rounded-lg border border-[#e6decf] p-2"
              value={authType}
              onChange={(event) => setAuthType(event.target.value as typeof authType)}
            >
              <option value="api_key">api_key</option>
              <option value="oauth2">oauth2</option>
              <option value="none">none</option>
            </select>
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              placeholder="API token (optional)"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              placeholder="Scopes comma-separated"
              value={scopeText}
              onChange={(event) => setScopeText(event.target.value)}
            />
            <button
              type="submit"
              className="rounded-lg bg-[#f97316] px-3 py-2 font-semibold text-white"
            >
              Connect MCP
            </button>
            {error && <p className="text-xs text-[#b91c1c]">{error}</p>}
          </form>
        </article>
      </div>
    </section>
  );
}
