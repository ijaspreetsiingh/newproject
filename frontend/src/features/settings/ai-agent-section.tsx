import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  KeyRound,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, Empty, Skeleton } from "@/components/crm/kit";
import { errorMessage } from "@/lib/api/auth";
import {
  useAiAgentConfig,
  useTestAiAgent,
  useUpdateAiAgentConfig,
  type AiProviderOption,
} from "@/lib/api/ai-agent";

/**
 * Settings → AI agent.
 *
 * A workspace brings its own provider key. This screen is the only place it is
 * written; the API returns a mask and never the key itself.
 */

const ic =
  "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

type Form = {
  enabled: boolean;
  label: string;
  provider: AiProviderOption["key"];
  model: string;
  baseUrl: string;
  apiKey: string;
  temperature: number;
  maxSteps: number;
  allowWrites: boolean;
  allowExternalMessages: boolean;
};

const BLANK: Form = {
  enabled: true,
  label: "travl.js AI Operator",
  provider: "openai",
  model: "",
  baseUrl: "",
  apiKey: "",
  temperature: 0.2,
  maxSteps: 8,
  allowWrites: true,
  allowExternalMessages: true,
};

export function AiAgentSettings() {
  const query = useAiAgentConfig();
  const update = useUpdateAiAgentConfig();
  const test = useTestAiAgent();
  const data = query.data;
  const [form, setForm] = useState<Form>(BLANK);
  const [testResult, setTestResult] = useState<
    { ok: true; latencyMs: number; model: string; reply: string } | { ok: false; error: string } | null
  >(null);

  useEffect(() => {
    if (!data) return;
    setForm({
      enabled: data.enabled,
      label: data.label,
      provider: data.provider,
      model: data.model,
      baseUrl: data.baseUrl,
      apiKey: "",
      temperature: data.temperature,
      maxSteps: data.maxSteps,
      allowWrites: data.allowWrites,
      allowExternalMessages: data.allowExternalMessages,
    });
  }, [data]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const providers = data?.providers ?? [];
  const currentProvider = providers.find((provider) => provider.key === form.provider);
  const serverKey = data?.source === "server" && !data?.hasApiKey;
  const hasProvider = Boolean(data?.hasApiKey || serverKey);

  const changeProvider = (key: AiProviderOption["key"]) => {
    const provider = providers.find((entry) => entry.key === key);
    setForm((current) => ({
      ...current,
      provider: key,
      baseUrl: provider?.baseUrl ?? "",
      model: provider?.model ?? "",
    }));
  };

  const onSave = () => {
    void onSaveAsync()
      .then(() => toast.success("AI agent saved"))
      .catch((error: unknown) => toast.error(errorMessage(error) || (error instanceof Error ? error.message : "Save failed")));
  };

  const onTest = async () => {
    setTestResult(null);
    // Save the current form first so the test uses the (possibly new) model/key.
    try {
      await onSaveAsync();
    } catch {
      return;
    }
    try {
      const result = await test.mutateAsync();
      setTestResult({
        ok: true,
        latencyMs: result.latencyMs,
        model: result.model,
        reply: result.reply,
      });
      toast.success(`Connected in ${result.latencyMs} ms`);
    } catch (error: unknown) {
      const message = errorMessage(error);
      setTestResult({ ok: false, error: message });
      toast.error(message);
    }
  };

  const onSaveAsync = async () => {
    if (form.label.trim().length < 2) throw new Error("Give the agent a name with at least 2 characters");
    if (form.provider === "custom" && form.baseUrl.trim().length < 8) throw new Error("Enter the full base URL of your OpenAI-compatible endpoint");
    if (!form.model.trim()) throw new Error("Enter the model name your provider exposes");
    const payload: Record<string, unknown> = {
      enabled: form.enabled,
      label: form.label.trim(),
      provider: form.provider,
      model: form.model.trim(),
      baseUrl: form.baseUrl.trim(),
      temperature: form.temperature,
      maxSteps: form.maxSteps,
      allowWrites: form.allowWrites,
      allowExternalMessages: form.allowExternalMessages,
    };
    if (form.apiKey.trim()) payload["apiKey"] = form.apiKey.trim();
    await update.mutateAsync(payload);
    setForm((current) => ({ ...current, apiKey: "" }));
  };

  const onRemoveKey = () => {
    void update
      .mutateAsync({ clearApiKey: true })
      .then(() => {
        setTestResult(null);
        toast.success("Stored API key removed");
      })
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  if (query.isError) {
    return (
      <Card title="AI Agent">
        <Empty text={errorMessage(query.error)} />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card title="AI Agent">
        {query.isLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-16 w-full rounded-[14px]" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-2/3" />
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {hasProvider ? "An AI provider is connected" : "No AI provider connected yet"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {data?.hasApiKey
                      ? `${data.providerLabel} · ${data.model}`
                      : serverKey
                        ? `Using the server's provider (${data?.model}). Add a workspace key below to override it.`
                        : "Add your own API key below. The chatbot can then run real work across this CRM."}
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Switch checked={form.enabled} onCheckedChange={(value) => set("enabled", value)} />
                Agent enabled
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
                  Agent Name
                </span>
                <input className={ic} value={form.label} onChange={(event) => set("label", event.target.value)} />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
                  Provider
                </span>
                <select
                  className={ic}
                  value={form.provider}
                  onChange={(event) => changeProvider(event.target.value as AiProviderOption["key"])}
                >
                  {providers.map((provider) => (
                    <option key={provider.key} value={provider.key}>
                      {provider.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
                  Model
                </span>
                <input
                  className={ic}
                  value={form.model}
                  onChange={(event) => set("model", event.target.value)}
                  placeholder={currentProvider?.model || "gpt-4o-mini"}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
                  API Base URL
                </span>
                <input
                  className={ic}
                  value={form.baseUrl}
                  onChange={(event) => set("baseUrl", event.target.value)}
                  placeholder="https://api.openai.com/v1"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                  <KeyRound className="h-3.5 w-3.5" />
                  API Key
                </span>
                <input
                  className={ic}
                  type="password"
                  autoComplete="off"
                  value={form.apiKey}
                  onChange={(event) => set("apiKey", event.target.value)}
                  placeholder={
                    data?.hasApiKey ? `${data.apiKey} — leave blank to keep the saved key` : "Paste the provider's API key"
                  }
                />
                <span className="mt-1.5 block text-[11px] text-muted-foreground">
                  Stored write-only on your workspace. It is never returned to a browser or shared with another company.
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
                  Creativity (temperature)
                </span>
                <input
                  type="number"
                  min={0}
                  max={1.5}
                  step={0.1}
                  className={ic}
                  value={form.temperature}
                  onChange={(event) => set("temperature", Number(event.target.value))}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
                  Max tool steps per request
                </span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  className={ic}
                  value={form.maxSteps}
                  onChange={(event) => set("maxSteps", Number(event.target.value))}
                />
              </label>
            </div>

            {currentProvider?.docs && (
              <p className="mt-3 rounded-[12px] border border-border/70 bg-muted/20 px-3 py-2 text-[11.5px] text-muted-foreground">
                {currentProvider.docs}
              </p>
            )}

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Allow the agent to change records</p>
                  <p className="text-xs text-muted-foreground">
                    Create leads, quotations, invoices, tasks and automations. Off means it can only read and answer.
                  </p>
                </div>
                <Switch checked={form.allowWrites} onCheckedChange={(value) => set("allowWrites", value)} />
              </div>
              <div className="flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Allow WhatsApp and email sends</p>
                  <p className="text-xs text-muted-foreground">
                    The agent always asks the person to approve the exact message before it is sent.
                  </p>
                </div>
                <Switch
                  checked={form.allowExternalMessages}
                  onCheckedChange={(value) => set("allowExternalMessages", value)}
                />
              </div>
            </div>

            {testResult && (
              <div
                className={`mt-3 flex items-start gap-2 rounded-[12px] border px-3 py-2 text-[12px] ${
                  testResult.ok
                    ? "border-success/40 bg-success-soft text-foreground"
                    : "border-destructive/40 bg-danger-soft text-foreground"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                )}
                <span>
                  {testResult.ok
                    ? `Connected to ${testResult.model} in ${testResult.latencyMs} ms — reply: ${testResult.reply}`
                    : testResult.error}
                </span>
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border/70 pt-4">
              {data?.hasApiKey && (
                <Button variant="ghost" onClick={onRemoveKey} disabled={update.isPending}>
                  Remove stored key
                </Button>
              )}
              <Button variant="outline" onClick={onTest} disabled={test.isPending || !hasProvider}>
                {test.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                Test connection
              </Button>
              <Button onClick={onSave} disabled={update.isPending}>
                {update.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </>
        )}
      </Card>

      <Card title="What the agent can do">
        <p className="mb-3 text-xs text-muted-foreground">
          Every action runs with the signed-in person's permissions and is written to the audit trail. The agent cannot
          touch anything that person could not.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {(data?.tools ?? []).map((tool) => (
            <div
              key={tool.name}
              className="flex items-start gap-2 rounded-[12px] border border-border/70 bg-muted/20 px-3 py-2"
            >
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-foreground">{tool.label}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{tool.description}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
