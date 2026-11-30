import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { maskValue } from "../lib/redact";

/**
 * The workspace's own AI agent.
 *
 * Every organisation brings its own provider key (OpenAI-compatible, Anthropic
 * or Google Gemini) and the operator inside the CRM uses that. Nothing here is
 * shared between tenants: the key lives on the organisation row, is write-only
 * on the API, and is never returned to a browser.
 */
export type AiProviderKey =
  | "openai"
  | "anthropic"
  | "google"
  | "nvidia"
  | "openrouter"
  | "groq"
  | "deepseek"
  | "mistral"
  | "together"
  | "zenmux"
  | "ollama"
  | "custom";

export type AiAgentConfig = {
  enabled: boolean;
  label: string;
  provider: AiProviderKey;
  model: string;
  baseUrl: string;
  apiKey: string;
  temperature: number;
  maxSteps: number;
  /** When false the agent can read and answer but never writes a record. */
  allowWrites: boolean;
  /** When false WhatsApp/email sends need a human to do them. */
  allowExternalMessages: boolean;
};

export type AiAgentSource = "workspace" | "server" | "none";

export type ResolvedAiAgent = {
  config: AiAgentConfig;
  source: AiAgentSource;
  configured: boolean;
};

export const AI_PROVIDER_DEFAULTS: Record<
  AiProviderKey,
  { label: string; baseUrl: string; model: string; docs: string }
> = {
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    docs: "OpenAI's own API.",
  },
  nvidia: {
    label: "NVIDIA (NIM)",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    model: "meta/llama-3.3-70b-instruct",
    docs: "NVIDIA NIM hosted models. Get a key from build.nvidia.com. If a model is retired, pick another from the catalog (e.g. meta/llama-3.1-8b-instruct).",
  },
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini",
    docs: "One key for many models. openrouter.ai/keys.",
  },
  groq: {
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
    docs: "Fast inference. console.groq.com.",
  },
  deepseek: {
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    docs: "DeepSeek chat models.",
  },
  mistral: {
    label: "Mistral",
    baseUrl: "https://api.mistral.ai/v1",
    model: "mistral-small-latest",
    docs: "Mistral AI models.",
  },
  together: {
    label: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    model: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    docs: "Together AI inference.",
  },
  zenmux: {
    label: "Zenmux",
    baseUrl: "https://zenmux.ai/api/v1",
    model: "openai/gpt-4o-mini",
    docs: "Zenmux gateway. Base URL: https://zenmux.ai/api/v1",
  },
  ollama: {
    label: "Ollama (local)",
    baseUrl: "http://localhost:11434/v1",
    model: "llama3.1",
    docs: "Run models locally with Ollama.",
  },
  anthropic: {
    label: "Anthropic Claude",
    baseUrl: "https://api.anthropic.com/v1",
    model: "claude-sonnet-4-20250514",
    docs: "Uses the Messages API with tool calling.",
  },
  google: {
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.0-flash",
    docs: "Uses generateContent with function declarations.",
  },
  custom: {
    label: "Custom OpenAI-compatible endpoint",
    baseUrl: "",
    model: "",
    docs: "Point this at any server that implements POST /chat/completions with function tools.",
  },
};

const DEFAULTS: AiAgentConfig = {
  enabled: true,
  label: "travl.js AI Operator",
  provider: "openai",
  model: AI_PROVIDER_DEFAULTS.openai.model,
  baseUrl: AI_PROVIDER_DEFAULTS.openai.baseUrl,
  apiKey: "",
  temperature: 0.2,
  maxSteps: 8,
  allowWrites: true,
  allowExternalMessages: true,
};

const asString = (value: unknown, fallback: string, max = 500) => {
  if (typeof value !== "string") return fallback;
  const clean = value.trim();
  return clean ? clean.slice(0, max) : fallback;
};

const PROVIDER_KEYS: AiProviderKey[] = [
  "openai", "anthropic", "google", "nvidia", "openrouter", "groq",
  "deepseek", "mistral", "together", "zenmux", "ollama", "custom",
];
const asProvider = (value: unknown): AiProviderKey =>
  typeof value === "string" && PROVIDER_KEYS.includes(value as AiProviderKey)
    ? (value as AiProviderKey)
    : "openai";

const asNumber = (value: unknown, fallback: number, min: number, max: number) => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
};

/** Reads the stored agent, merged over shipped defaults. Never throws on bad JSON. */
export async function readAiAgentConfig(organizationId: string): Promise<AiAgentConfig> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { settings: true },
  });
  const settings = parseJson<Record<string, unknown>>(organization?.settings ?? "{}", {});
  const raw = settings["aiAgent"];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...DEFAULTS };
  const stored = raw as Record<string, unknown>;

  return {
    enabled: stored["enabled"] === undefined ? DEFAULTS.enabled : stored["enabled"] !== false,
    label: asString(stored["label"], DEFAULTS.label, 80),
    provider: asProvider(stored["provider"]),
    model: asString(stored["model"], AI_PROVIDER_DEFAULTS[asProvider(stored["provider"])].model, 120),
    baseUrl: asString(
      stored["baseUrl"],
      AI_PROVIDER_DEFAULTS[asProvider(stored["provider"])].baseUrl,
      300,
    ),
    apiKey: asString(stored["apiKey"], "", 4000),
    temperature: asNumber(stored["temperature"], DEFAULTS.temperature, 0, 1.5),
    maxSteps: Math.round(asNumber(stored["maxSteps"], DEFAULTS.maxSteps, 1, 12)),
    allowWrites: stored["allowWrites"] !== false,
    allowExternalMessages: stored["allowExternalMessages"] !== false,
  };
}

/**
 * The key and endpoint the operator should actually call.
 *
 * A workspace key always wins. When the workspace has not brought one, the
 * server's own LLM_* environment is used (OpenAI-compatible), so a self-hosted
 * install still has a working assistant after setting one env var.
 */
export async function resolveAiAgent(organizationId: string): Promise<ResolvedAiAgent> {
  const config = await readAiAgentConfig(organizationId);
  if (config.apiKey) {
    // `configured` means a key exists; `enabled` is a separate switch so the UI
    // can say “turned off” instead of pretending nothing is connected.
    return { config, source: "workspace", configured: true };
  }
  if (env.LLM_API_KEY) {
    return {
      config: {
        ...config,
        enabled: true,
        provider: "openai",
        baseUrl: env.LLM_BASE_URL,
        model: env.LLM_MODEL,
        apiKey: env.LLM_API_KEY,
      },
      source: "server",
      configured: true,
    };
  }
  return { config, source: "none", configured: false };
}

export type AiAgentPatch = Partial<AiAgentConfig> & { clearApiKey?: boolean };

/**
 * Merges a patch into `Organization.settings.aiAgent`.
 *
 * A masked or blank key from the UI means "leave the stored one alone"; only
 * `clearApiKey` removes it. Provider changes fill in that provider's default
 * endpoint/model when the caller did not send its own.
 */
export async function saveAiAgentConfig(
  organizationId: string,
  patch: AiAgentPatch,
): Promise<AiAgentConfig> {
  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { settings: true },
  });
  const settings = parseJson<Record<string, unknown>>(organization.settings, {});
  const current = await readAiAgentConfig(organizationId);

  const provider = patch.provider ? asProvider(patch.provider) : current.provider;
  const defaults = AI_PROVIDER_DEFAULTS[provider];
  const providerChanged = provider !== current.provider;

  const incomingKey = typeof patch.apiKey === "string" ? patch.apiKey.trim() : "";
  const keepKey = !patch.clearApiKey && (!incomingKey || incomingKey.includes("••••"));

  const next: AiAgentConfig = {
    enabled: patch.enabled === undefined ? current.enabled : Boolean(patch.enabled),
    label: patch.label === undefined ? current.label : asString(patch.label, current.label, 80),
    provider,
    model:
      patch.model === undefined
        ? providerChanged
          ? defaults.model
          : current.model
        : asString(patch.model, defaults.model, 120),
    baseUrl:
      patch.baseUrl === undefined
        ? providerChanged
          ? defaults.baseUrl
          : current.baseUrl
        : asString(patch.baseUrl, defaults.baseUrl, 300),
    apiKey: keepKey ? current.apiKey : incomingKey.slice(0, 4000),
    temperature:
      patch.temperature === undefined
        ? current.temperature
        : asNumber(patch.temperature, current.temperature, 0, 1.5),
    maxSteps:
      patch.maxSteps === undefined
        ? current.maxSteps
        : Math.round(asNumber(patch.maxSteps, current.maxSteps, 1, 12)),
    allowWrites: patch.allowWrites === undefined ? current.allowWrites : Boolean(patch.allowWrites),
    allowExternalMessages:
      patch.allowExternalMessages === undefined
        ? current.allowExternalMessages
        : Boolean(patch.allowExternalMessages),
  };

  await prisma.organization.update({
    where: { id: organizationId },
    data: { settings: stringifyJson({ ...settings, aiAgent: next }) },
  });

  return next;
}

/** The shape a browser may see: configuration plus whether a key is stored. */
export function publicAiAgentConfig(config: AiAgentConfig) {
  return {
    enabled: config.enabled,
    label: config.label,
    provider: config.provider,
    providerLabel: AI_PROVIDER_DEFAULTS[config.provider].label,
    model: config.model,
    baseUrl: config.baseUrl,
    temperature: config.temperature,
    maxSteps: config.maxSteps,
    allowWrites: config.allowWrites,
    allowExternalMessages: config.allowExternalMessages,
    hasApiKey: Boolean(config.apiKey),
    apiKey: config.apiKey ? maskValue(config.apiKey) : "",
  };
}

/** Rejects endpoints that could be used to probe the host's private network. */
export function assertSafeProviderUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a valid provider URL, for example https://api.openai.com/v1");
  }
  if (url.username || url.password) {
    throw new Error("Remove the username and password from the provider URL");
  }
  const host = url.hostname.toLowerCase();
  const loopback = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) {
    throw new Error("The provider URL must use HTTPS (HTTP is allowed only for a local model server)");
  }

  // An admin types this URL, but the server is what makes the request. Literal
  // private/link-local addresses would turn the assistant into a network probe,
  // so only an explicit loopback host may point inside the machine.
  if (host !== "localhost" && !loopback) {
    const IPv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const match = IPv4.exec(host);
    if (match) {
      const [a, b] = [Number(match[1]), Number(match[2])];
      const isPrivate =
        a === 10 ||
        a === 0 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168);
      if (isPrivate) {
        throw new Error("The provider URL points at a private network address, which is not allowed");
      }
    }
    if (host.startsWith("[") && /^(\[?fc|\[?fd|\[?fe80)/i.test(host.replace(":", ""))) {
      throw new Error("The provider URL points at a private network address, which is not allowed");
    }
    if (host.endsWith(".local") || host.endsWith(".internal") || host === "metadata.google.internal") {
      throw new Error("The provider URL points at an internal host name, which is not allowed");
    }
  }

  return url;
}
