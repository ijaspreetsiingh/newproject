/**
 * Live workspace updates.
 *
 * Inbox events use the authenticated Socket.IO connection. Notification data
 * refreshes periodically while the API's SSE framing is being repaired.
 */
import {
  createContext,
  useContext,
  useEffect,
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
  const { status: authStatus } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RealtimeStatus>("idle");

  useEffect(() => {
    if (authStatus !== "authenticated") return;

    // Avoid the API's SSE response framing, which currently causes
    // ERR_INVALID_CHUNKED_ENCODING in local browser sessions. Keep notification
    // and dashboard data fresh while the server stream is repaired.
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
      notify(payload);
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
