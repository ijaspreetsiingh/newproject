/**
 * Live workspace updates.
 *
 * Inbox events and notifications arrive over the authenticated Socket.IO
 * connection. Notification Settings decide whether an event shows a toast and
 * which sound it plays; the periodic refresh stays as a slow safety net.
 */
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { WS_URL } from "./client";
import { useAuth } from "./auth";
import type { AlertDto } from "./types";

type RealtimeStatus = "idle" | "connecting" | "connected";

const RealtimeContext = createContext<{ status: RealtimeStatus }>({ status: "idle" });

type NotificationRow = { web?: boolean; app?: boolean; sound?: boolean; tone?: string };
type NotificationPref = { web: boolean; app: boolean; sound: boolean; tone: string };

const DEFAULT_PREF: NotificationPref = { web: true, app: true, sound: true, tone: "Default" };

/** Reads Settings → Notification Settings for one event key. */
function readNotificationPref(rawSettings: unknown, event: string | undefined): NotificationPref {
  if (!event) return DEFAULT_PREF;
  let settings: Record<string, unknown> | null = null;
  if (typeof rawSettings === "string") {
    try {
      const parsed: unknown = JSON.parse(rawSettings || "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        settings = parsed as Record<string, unknown>;
      }
    } catch {
      settings = null;
    }
  } else if (rawSettings && typeof rawSettings === "object" && !Array.isArray(rawSettings)) {
    settings = rawSettings as Record<string, unknown>;
  }
  if (!settings) return DEFAULT_PREF;
  const notifications = settings["notifications"];
  if (!notifications || typeof notifications !== "object") return DEFAULT_PREF;
  const events = (notifications as Record<string, unknown>)["events"];
  if (!events || typeof events !== "object") return DEFAULT_PREF;
  const row = (events as Record<string, unknown>)[event] as NotificationRow | undefined;
  if (!row || typeof row !== "object") return DEFAULT_PREF;
  return {
    web: typeof row.web === "boolean" ? row.web : true,
    app: typeof row.app === "boolean" ? row.app : true,
    sound: typeof row.sound === "boolean" ? row.sound : true,
    tone: typeof row.tone === "string" && row.tone.trim() ? row.tone.trim() : "Default",
  };
}

/** Short WebAudio chime for the selected tone; silently ignored when audio is blocked. */
function playNotificationTone(tone: string): void {
  try {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    const notes: Record<string, number[]> = {
      Default: [880],
      Chime: [660, 880],
      Bell: [1046],
      Alert: [880, 1100, 880],
      Popup: [740],
      Doorbell: [784, 659],
    };
    const sequence = notes[tone] ?? notes["Default"];
    let at = ctx.currentTime;
    for (const frequency of sequence ?? [880]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.08, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.24);
      at += 0.18;
    }
    window.setTimeout(() => void ctx.close().catch(() => undefined), 1200);
    void ctx.resume?.().catch(() => undefined);
  } catch {
    // Audio blocked until first user gesture — the toast still shows.
  }
}

/** Maps a backend notification level to the matching toast style. */
function notify(payload: AlertDto) {
  const message = payload.body ? { description: payload.body } : undefined;
  switch (payload.level) {
    case "danger":
      toast.error(payload.title, message);
      break;
    case "warning":
      toast.warning(payload.title, message);
      break;
    case "success":
      toast.success(payload.title, message);
      break;
    default:
      toast.info(payload.title, message);
  }
}

function refreshFromNotification(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["notifications"] });
  void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  void queryClient.invalidateQueries({ queryKey: ["workspace"] });
  void queryClient.invalidateQueries({ queryKey: ["calendar"] });
}

/** Inbox/team-chat caches share the `["conversations"]` prefix, so one key covers list + thread. */
function refreshInbox(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["conversations"] });
  void queryClient.invalidateQueries({ queryKey: ["team-chat"] });
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { status: authStatus, organization } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RealtimeStatus>("idle");
  const settingsRef = useRef<unknown>(organization?.settings);

  useEffect(() => {
    settingsRef.current = organization?.settings;
  }, [organization?.settings]);

  useEffect(() => {
    if (authStatus !== "authenticated") return;

    // Safety net for browsers where the socket briefly drops.
    const timer = window.setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    }, 60_000);

    return () => window.clearInterval(timer);
  }, [authStatus, queryClient]);

  /** Socket.IO pushes notifications and inbox/team-chat updates. */
  useEffect(() => {
    if (authStatus !== "authenticated") {
      setStatus("idle");
      return;
    }

    setStatus("connecting");

    const socket = io(WS_URL, {
      path: "/ws",
      transports: ["websocket", "polling"],
      withCredentials: true,
    });

    const onInbox = () => refreshInbox(queryClient);
    const onNotification = (payload: AlertDto) => {
      if (!payload?.title) return;
      const pref = readNotificationPref(settingsRef.current, payload.event);
      if (pref.web) {
        notify(payload);
        if (pref.sound) playNotificationTone(pref.tone);
      }
      refreshFromNotification(queryClient);
    };

    socket.on("connect", () => setStatus("connected"));
    socket.on("disconnect", () => setStatus("connecting"));
    socket.on("connect_error", () => setStatus("connecting"));
    socket.on("message:new", onInbox);
    socket.on("message:delivery", onInbox);
    socket.on("conversation:new", onInbox);
    socket.on("conversation:updated", onInbox);
    socket.on("team_message:new", onInbox);
    socket.on("team_message:updated", onInbox);
    socket.on("team_channel:new", onInbox);
    socket.on("notification:new", onNotification);

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      setStatus("idle");
    };
  }, [authStatus, queryClient]);

  return <RealtimeContext.Provider value={{ status }}>{children}</RealtimeContext.Provider>;
}

/** Lets a screen show a live/offline indicator if it needs one. */
export function useRealtime(): { status: RealtimeStatus } {
  return useContext(RealtimeContext);
}
