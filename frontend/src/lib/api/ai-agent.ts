import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, API_BASE_URL } from "./client";

/**
 * Client for the workspace-owned AI agent.
 *
 * Chat uses Server-Sent Events so the bubble can show each operation as it
 * happens. Configuration and testing go through the ordinary JSON client.
 */

export type AiProviderOption = {
  key: "openai" | "anthropic" | "google" | "nvidia" | "openrouter" | "groq" | "deepseek" | "mistral" | "together" | "zenmux" | "ollama" | "custom";
  label: string;
  baseUrl: string;
  model: string;
  docs: string;
};

export type AiToolInfo = { name: string; label: string; description: string };

export type AiAgentConfigDto = {
  enabled: boolean;
  label: string;
  provider: AiProviderOption["key"];
  providerLabel: string;
  model: string;
  baseUrl: string;
  temperature: number;
  maxSteps: number;
  allowWrites: boolean;
  allowExternalMessages: boolean;
  hasApiKey: boolean;
  apiKey: string;
  /** Where the active key comes from — the workspace or the server environment. */
  source?: "workspace" | "server" | "none";
  providers: AiProviderOption[];
  tools: AiToolInfo[];
};

export type AiAgentStatus = {
  configured: boolean;
  enabled: boolean;
  label: string;
  provider: AiProviderOption["key"];
  providerLabel: string;
  model: string;
  source: "workspace" | "server" | "none";
  allowWrites: boolean;
  allowExternalMessages: boolean;
  tools: AiToolInfo[];
};

export type AiStep = {
  id: string;
  tool: string;
  label: string;
  status: "done" | "failed" | "awaiting_confirmation";
  summary: string;
  at: string;
};

export type AiAction = { type: "navigate"; to: string; label: string };

export type AiPending = {
  token: string;
  label: string;
  preview: string[];
  expiresAt: string;
};

export type AiChatResponse = {
  conversationId: string;
  reply: string;
  steps: AiStep[];
  actions: AiAction[];
  live: boolean;
  configured: boolean;
  model: string;
  provider: string;
  blocked?: boolean;
  pending?: AiPending;
};

export type AiChatMessageDto = {
  id: string;
  role: "user" | "assistant";
  content: string;
  model: string | null;
  createdAt: string;
};

export function useAiAgentStatus() {
  return useQuery({
    queryKey: ["ai-agent", "status"],
    queryFn: () => api.get<AiAgentStatus>("/ai-agent/status"),
    staleTime: 30_000,
  });
}

export function useAiAgentConfig(enabled = true) {
  return useQuery({
    queryKey: ["ai-agent", "config"],
    queryFn: () => api.get<AiAgentConfigDto>("/ai-agent/config"),
    enabled,
  });
}

export function useUpdateAiAgentConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      api.put<AiAgentConfigDto>("/ai-agent/config", input),
    onSuccess: (data) => {
      queryClient.setQueryData(["ai-agent", "config"], data);
      void queryClient.invalidateQueries({ queryKey: ["ai-agent", "status"] });
      void queryClient.invalidateQueries({ queryKey: ["organization"] });
    },
  });
}

export function useTestAiAgent() {
  return useMutation({
    mutationFn: () =>
      api.post<{ ok: boolean; latencyMs: number; model: string; reply: string }>(
        "/ai-agent/test",
        {},
        { timeoutMs: 60_000 },
      ),
  });
}

export function fetchAiMessages(conversationId: string) {
  return api.get<AiChatMessageDto[]>("/ai-agent/messages", { query: { conversationId } });
}

export function clearAiConversation(conversationId: string) {
  return api.delete<{ cleared: number }>(
    `/ai-agent/conversation/${encodeURIComponent(conversationId)}`,
  );
}

export function sendAiMessage(input: { message: string; conversationId: string }) {
  return api.post<AiChatResponse>("/ai-agent/chat", input, { timeoutMs: 180_000 });
}

export function confirmAiAction(input: { token: string; conversationId: string }) {
  return api.post<AiChatResponse>("/ai-agent/confirm", input, { timeoutMs: 120_000 });
}

/* ── Streaming ─────────────────────────────────────────────────────────── */

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const token = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("csrf_token="))
    ?.slice("csrf_token=".length);
  return token ? decodeURIComponent(token) : null;
}

/** Asks the API for a double-submit token; a fresh page has not been issued one yet. */
async function issueCsrfToken(): Promise<string | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: "include" });
    const payload = (await response.json()) as { data?: { csrfToken?: string } };
    return payload?.data?.csrfToken ?? readCsrfCookie();
  } catch {
    return readCsrfCookie();
  }
}

async function csrfHeaders(force = false): Promise<Record<string, string>> {
  const token = !force ? readCsrfCookie() : await issueCsrfToken();
  const final = token ?? (await issueCsrfToken());
  return final ? { "x-csrf-token": final } : {};
}

type StreamHandlers = {
  onStep?: (step: AiStep) => void;
  onAction?: (action: AiAction) => void;
  onOpen?: () => void;
  signal?: AbortSignal;
};

/**
 * Streams one assistant turn. Resolves with the same final payload the plain
 * endpoint returns, so the chat can redraw from a single source of truth.
 */
export async function streamAiMessage(
  input: { message: string; conversationId: string },
  handlers: StreamHandlers = {},
): Promise<AiChatResponse> {
  const url = `${API_BASE_URL}/ai-agent/chat/stream`;
  const buildInit = (csrf: Record<string, string>): RequestInit => ({
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "text/event-stream",
      ...csrf,
    },
    credentials: "include",
    body: JSON.stringify(input),
    ...(handlers.signal ? { signal: handlers.signal } : {}),
  });

  let response = await fetch(url, buildInit(await csrfHeaders()));

  // An expired access cookie is refreshed by the normal API client; reuse it
  // here rather than failing the chat after fifteen idle minutes.
  if (response.status === 401) {
    try {
      await api.get("/auth/me");
    } catch {
      // Fall through to the signed-out response below.
    }
    response = await fetch(url, buildInit(await csrfHeaders()));
  }

  // A CSRF cookie can outlive the token it holds; fetch a fresh one and replay.
  if (response.status === 403) {
    response = await fetch(url, buildInit(await csrfHeaders(true)));
  }

  if (!response.ok || !response.body) {
    let message = `The assistant request failed (${response.status}).`;
    try {
      const payload = (await response.json()) as { error?: { message?: string } };
      if (payload.error?.message) message = payload.error.message;
    } catch {
      // Keep the status-based sentence.
    }
    throw new Error(message);
  }

  handlers.onOpen?.();

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let final: AiChatResponse | null = null;

  const handleBlock = (block: string) => {
    let event = "message";
    const dataLines: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith(":")) continue;
      if (line.startsWith("event:")) event = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) return;
    let payload: unknown;
    try {
      payload = JSON.parse(dataLines.join("\n"));
    } catch {
      return;
    }
    if (event === "step") handlers.onStep?.(payload as AiStep);
    else if (event === "action") handlers.onAction?.(payload as AiAction);
    else if (event === "error") {
      const message = (payload as { message?: string }).message;
      throw new Error(message || "The assistant could not finish that request.");
    } else if (event === "done") {
      final = payload as AiChatResponse;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      handleBlock(block);
      boundary = buffer.indexOf("\n\n");
    }
  }
  if (buffer.trim()) handleBlock(buffer);

  if (!final) {
    throw new Error("The assistant connection closed before the task finished. Please try again.");
  }
  return final;
}
