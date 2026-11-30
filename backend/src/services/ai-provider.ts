import type { AiAgentConfig } from "./ai-config";
import { assertSafeProviderUrl } from "./ai-config";

/**
 * One thin adapter over the three tool-calling protocols a customer is likely
 * to bring: OpenAI-compatible, Anthropic and Google Gemini.
 *
 * The rest of the codebase only sees `ProviderMessage` and `ProviderTurn`, so
 * adding an operator does not depend on which vendor the workspace chose.
 */

export type ToolSpec = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type ProviderToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
};

export type ProviderMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: ProviderToolCall[] }
  | { role: "tool"; toolCallId: string; toolName: string; content: string };

export type ProviderTurn = {
  text: string;
  toolCalls: ProviderToolCall[];
  model: string;
};

export class AiProviderError extends Error {
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = "AiProviderError";
    this.status = status;
  }
}

const MAX_TURNS_TOKENS = 2048;

function endpoint(baseUrl: string, suffix: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  if (base.endsWith(suffix)) return base;
  return `${base}${suffix}`;
}

async function readError(response: Response): Promise<string> {
  const raw = await response.text().catch(() => "");
  let message = raw.slice(0, 500);
  try {
    const parsed = JSON.parse(raw) as {
      error?: { message?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === "string") message = parsed.error;
    else if (parsed.error?.message) message = parsed.error.message;
    else if (parsed.message) message = parsed.message;
  } catch {
    // Keep the raw text; it is usually the provider's own sentence.
  }
  if (response.status === 401 || response.status === 403) {
    return `The AI provider rejected the API key (${response.status}). Check the key in Settings → AI agent.`;
  }
  if (response.status === 404) {
    return `The AI provider could not find that model or endpoint (404). ${message}`;
  }
  if (response.status === 429) {
    return `The AI provider is rate limiting this key (429). ${message}`;
  }
  return message || `The AI provider returned ${response.status}`;
}

async function requestJson<T>(url: string, init: RequestInit, signal?: AbortSignal): Promise<T> {
  let response: Response;
  const timeout = AbortSignal.timeout(60_000);
  const combined = signal ? AbortSignal.any([timeout, signal]) : timeout;
  try {
    response = await fetch(url, { ...init, signal: combined });
  } catch (error) {
    if (signal?.aborted) throw new AiProviderError("Stopped by the user", 499);
    const reason = error instanceof Error ? error.message : "network error";
    throw new AiProviderError(`Could not reach the AI provider: ${reason}`, 0);
  }
  if (!response.ok) throw new AiProviderError(await readError(response), response.status);
  try {
    return (await response.json()) as T;
  } catch {
    throw new AiProviderError("The AI provider returned a response that was not JSON", response.status);
  }
}

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/* ── OpenAI-compatible ─────────────────────────────────────────────────── */

type OpenAiMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
};

function toOpenAiMessages(messages: ProviderMessage[]): OpenAiMessage[] {
  return messages.map((message) => {
    if (message.role === "tool") {
      return {
        role: "tool",
        content: message.content,
        tool_call_id: message.toolCallId,
      };
    }
    if (message.role === "assistant" && message.toolCalls?.length) {
      return {
        role: "assistant",
        content: message.content || null,
        tool_calls: message.toolCalls.map((call) => ({
          id: call.id,
          type: "function" as const,
          function: { name: call.name, arguments: JSON.stringify(call.arguments) },
        })),
      };
    }
    return { role: message.role, content: message.content };
  });
}

async function callOpenAi(
  config: AiAgentConfig,
  messages: ProviderMessage[],
  tools: ToolSpec[],
  signal?: AbortSignal,
): Promise<ProviderTurn> {
  const url = endpoint(config.baseUrl, "/chat/completions");
  const payload = await requestJson<{
    model?: string;
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: Array<{
          id?: string;
          function?: { name?: string; arguments?: string };
        }>;
      };
    }>;
  }>(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: toOpenAiMessages(messages),
      temperature: config.temperature,
      max_tokens: MAX_TURNS_TOKENS,
      ...(tools.length
        ? {
            tools: tools.map((tool) => ({
              type: "function",
              function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.parameters,
              },
            })),
            tool_choice: "auto",
          }
        : {}),
    }),
  }, signal);

  const message = payload.choices?.[0]?.message;
  const toolCalls: ProviderToolCall[] = [];
  (message?.tool_calls ?? []).forEach((call, index) => {
    const name = call.function?.name;
    if (!name) return;
    let args: Record<string, unknown> = {};
    try {
      args = asRecord(JSON.parse(call.function?.arguments || "{}"));
    } catch {
      args = {};
    }
    toolCalls.push({ id: call.id || `call_${index}`, name, arguments: args });
  });

  return {
    text: (message?.content ?? "").trim(),
    toolCalls,
    model: payload.model ?? config.model,
  };
}

/* ── Anthropic ─────────────────────────────────────────────────────────── */

type AnthropicBlock =
  | { type: "text"; text: string }
  | { type: "tool_use"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; tool_use_id: string; content: string };

type AnthropicMessage = { role: "user" | "assistant"; content: string | AnthropicBlock[] };

function toAnthropic(messages: ProviderMessage[]): {
  system: string;
  messages: AnthropicMessage[];
} {
  const system = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");

  const rest: AnthropicMessage[] = [];
  for (const message of messages) {
    if (message.role === "system") continue;
    if (message.role === "tool") {
      const block: AnthropicBlock = {
        type: "tool_result",
        tool_use_id: message.toolCallId,
        content: message.content,
      };
      // Anthropic expects one user turn carrying every tool result; separate
      // user turns for parallel calls are rejected as an invalid transcript.
      const last = rest[rest.length - 1];
      if (last?.role === "user") {
        last.content = Array.isArray(last.content)
          ? [...last.content, block]
          : [{ type: "text", text: last.content }, block];
      } else {
        rest.push({ role: "user", content: [block] });
      }
      continue;
    }
    if (message.role === "assistant") {
      const blocks: AnthropicBlock[] = [];
      if (message.content.trim()) blocks.push({ type: "text", text: message.content });
      for (const call of message.toolCalls ?? []) {
        blocks.push({ type: "tool_use", id: call.id, name: call.name, input: call.arguments });
      }
      rest.push({ role: "assistant", content: blocks.length ? blocks : message.content });
      continue;
    }
    rest.push({ role: "user", content: message.content });
  }
  return { system, messages: rest };
}

async function callAnthropic(
  config: AiAgentConfig,
  messages: ProviderMessage[],
  tools: ToolSpec[],
  signal?: AbortSignal,
): Promise<ProviderTurn> {
  const { system, messages: body } = toAnthropic(messages);
  const url = endpoint(config.baseUrl, "/messages");
  const payload = await requestJson<{
    model?: string;
    content?: Array<{
      type?: string;
      text?: string;
      id?: string;
      name?: string;
      input?: unknown;
    }>;
  }>(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: MAX_TURNS_TOKENS,
      temperature: config.temperature,
      ...(system ? { system } : {}),
      messages: body,
      ...(tools.length
        ? {
            tools: tools.map((tool) => ({
              name: tool.name,
              description: tool.description,
              input_schema: tool.parameters,
            })),
          }
        : {}),
    }),
  }, signal);

  let text = "";
  const toolCalls: ProviderToolCall[] = [];
  (payload.content ?? []).forEach((block, index) => {
    if (block.type === "text" && block.text) text += block.text;
    if (block.type === "tool_use" && block.name) {
      toolCalls.push({
        id: block.id || `tool_${index}`,
        name: block.name,
        arguments: asRecord(block.input),
      });
    }
  });

  return { text: text.trim(), toolCalls, model: payload.model ?? config.model };
}

/* ── Google Gemini ─────────────────────────────────────────────────────── */

type GeminiPart =
  | { text: string }
  | { functionCall: { name: string; args: Record<string, unknown> } }
  | { functionResponse: { name: string; response: Record<string, unknown> } };

type GeminiContent = { role: "user" | "model"; parts: GeminiPart[] };

function toGemini(messages: ProviderMessage[]): {
  system: string;
  contents: GeminiContent[];
} {
  const system = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n");

  const contents: GeminiContent[] = [];
  for (const message of messages) {
    if (message.role === "system") continue;
    if (message.role === "tool") {
      const part: GeminiPart = {
        functionResponse: {
          name: message.toolName,
          response: { result: message.content },
        },
      };
      // Parallel tool calls come back as consecutive tool messages; Gemini
      // wants them in the parts of one user turn.
      const last = contents[contents.length - 1];
      const onlyToolResults =
        last?.role === "user" && last.parts.every((entry) => "functionResponse" in entry);
      if (last?.role === "user" && onlyToolResults) last.parts.push(part);
      else contents.push({ role: "user", parts: [part] });
      continue;
    }
    if (message.role === "assistant") {
      const parts: GeminiPart[] = [];
      if (message.content.trim()) parts.push({ text: message.content });
      for (const call of message.toolCalls ?? []) {
        parts.push({ functionCall: { name: call.name, args: call.arguments } });
      }
      contents.push({ role: "model", parts: parts.length ? parts : [{ text: message.content }] });
      continue;
    }
    contents.push({ role: "user", parts: [{ text: message.content }] });
  }
  return { system, contents };
}

async function callGemini(
  config: AiAgentConfig,
  messages: ProviderMessage[],
  tools: ToolSpec[],
  signal?: AbortSignal,
): Promise<ProviderTurn> {
  const { system, contents } = toGemini(messages);
  const base = config.baseUrl.replace(/\/+$/, "");
  const url = `${base}/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  const payload = await requestJson<{
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
          functionCall?: { name?: string; args?: unknown };
        }>;
      };
    }>;
  }>(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents,
      generationConfig: { temperature: config.temperature, maxOutputTokens: MAX_TURNS_TOKENS },
      ...(tools.length
        ? {
            tools: [
              {
                functionDeclarations: tools.map((tool) => ({
                  name: tool.name,
                  description: tool.description,
                  parameters: tool.parameters,
                })),
              },
            ],
          }
        : {}),
    }),
  }, signal);

  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  let text = "";
  const toolCalls: ProviderToolCall[] = [];
  parts.forEach((part, index) => {
    if (part.text) text += part.text;
    if (part.functionCall?.name) {
      toolCalls.push({
        id: `gemini_${index}_${part.functionCall.name}`,
        name: part.functionCall.name,
        arguments: asRecord(part.functionCall.args),
      });
    }
  });

  return { text: text.trim(), toolCalls, model: config.model };
}

/* ── Public API ────────────────────────────────────────────────────────── */

export async function runProviderTurn(
  config: AiAgentConfig,
  messages: ProviderMessage[],
  tools: ToolSpec[],
  signal?: AbortSignal,
): Promise<ProviderTurn> {
  if (!config.apiKey) {
    throw new AiProviderError("No AI provider key is configured. Open Settings → AI agent and connect one.", 400);
  }
  assertSafeProviderUrl(config.baseUrl);
  if (signal?.aborted) throw new AiProviderError("Stopped by the user", 499);

  switch (config.provider) {
    case "anthropic":
      return callAnthropic(config, messages, tools, signal);
    case "google":
      return callGemini(config, messages, tools, signal);
    case "openai":
    case "nvidia":
    case "openrouter":
    case "groq":
    case "deepseek":
    case "mistral":
    case "together":
    case "zenmux":
    case "ollama":
    case "custom":
    default:
      return callOpenAi(config, messages, tools, signal);
  }
}

/** A one-shot health check used by the "Test connection" button. */
export async function testProvider(config: AiAgentConfig): Promise<{ model: string; reply: string }> {
  const turn = await runProviderTurn(
    { ...config, temperature: 0 },
    [
      {
        role: "system",
        content: "You are a connectivity check. Reply with exactly: OK",
      },
      { role: "user", content: "Reply with exactly: OK" },
    ],
    [],
  );
  return { model: turn.model, reply: turn.text };
}
