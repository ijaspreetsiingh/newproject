import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Mail, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import {
  logOutboundActivity,
  mailtoUrl,
  openExternal,
  sendInCrmWhatsApp,
  whatsappWebUrl,
} from "@/lib/messaging";

const DEFAULT_WIDTH = 268;

/**
 * Small floating card anchored to the element that opened it (8px above the
 * button, below when there is no room, clamped inside the viewport). Every
 * "choose a channel" menu uses this instead of a page-blocking dialog.
 * Scrolling and resizing move the card with its anchor instead of dismissing it.
 */
export function AnchoredCard({
  anchor,
  onClose,
  label,
  width = DEFAULT_WIDTH,
  children,
}: {
  anchor: HTMLElement | null;
  onClose: () => void;
  label: string;
  width?: number;
  children: ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({ left: 0, top: 0 });

  const place = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;

    const anchored = anchor?.isConnected ? anchor.getBoundingClientRect() : null;
    const cardWidth = Math.min(card.offsetWidth || width, window.innerWidth - 16);
    const cardHeight = card.offsetHeight || 152;

    if (!anchored || (anchored.width === 0 && anchored.height === 0)) {
      setPosition({
        left: Math.max(8, window.innerWidth / 2 - cardWidth / 2),
        top: Math.max(72, window.innerHeight / 2 - cardHeight / 2),
      });
      return;
    }

    const left = Math.min(
      Math.max(8, anchored.left + anchored.width / 2 - cardWidth / 2),
      window.innerWidth - cardWidth - 8,
    );
    const aboveTop = anchored.top - 8;
    const fitsAbove = aboveTop - cardHeight >= 8;
    const fitsBelow = anchored.bottom + 8 + cardHeight <= window.innerHeight - 8;

    if (fitsAbove) setPosition({ left, top: aboveTop, transform: "translateY(-100%)" });
    else if (fitsBelow) setPosition({ left, top: anchored.bottom + 8 });
    else
      setPosition({
        left,
        top: Math.max(
          8,
          Math.min(anchored.top - cardHeight - 8, window.innerHeight - cardHeight - 8),
        ),
      });
  }, [anchor, width]);

  useLayoutEffect(() => {
    place();
  }, [place]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (cardRef.current?.contains(target)) return;
      if (anchor?.contains(target)) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const onViewportChange = () => {
      if (!anchor?.isConnected) {
        onClose();
        return;
      }
      place();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onViewportChange, true);
    window.addEventListener("resize", onViewportChange);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
    };
  }, [anchor, onClose, place]);

  const clampedWidth = Math.min(width, typeof window === "undefined" ? width : window.innerWidth - 16);

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={label}
      style={{ ...position, width: clampedWidth }}
      className="fixed z-[90] overflow-hidden rounded-[14px] border border-border/80 bg-card p-1.5 shadow-[0_20px_44px_-16px_rgba(0,0,0,0.45)]"
    >
      {children}
    </div>
  );
}

/** Header line of a chooser card: eyebrow text plus the contact. */
export function ChooserHeading({ title, hint }: { title: string; hint?: string | undefined }) {
  return (
    <div className="flex items-baseline justify-between gap-2 px-2 pb-1.5 pt-1">
      <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {title}
      </span>
      {hint ? (
        <span className="truncate text-[11px] font-medium text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  );
}

/** One choice row inside a chooser card. */
export function ChooserRow({
  icon,
  tone = "primary",
  title,
  hint,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  tone?: "primary" | "success";
  title: string;
  hint?: string | undefined;
  disabled?: boolean | undefined;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-[10px] px-2 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent"
    >
      <span
        className={`grid h-6 w-6 shrink-0 place-items-center rounded-md ${
          tone === "success" ? "bg-success-soft text-success" : "bg-primary/10 text-primary"
        }`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-semibold leading-tight text-foreground">
          {title}
        </span>
        {hint ? (
          <span className="block truncate text-[11px] leading-tight text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </span>
    </button>
  );
}

/**
 * The three send channels for a document or update: email, WhatsApp Web, or
 * the CRM WhatsApp inbox (which also writes to the record timeline).
 * `SendChoice` and `ChannelChooserDialog` are just different entry points.
 */
export function SendChannelMenu({
  name,
  phone,
  email,
  message,
  subject = "Travel update",
  recordId,
  onDone,
}: {
  name: string;
  phone?: string | undefined;
  email?: string | undefined;
  message: string;
  subject?: string | undefined;
  recordId?: string | undefined;
  onDone: () => void;
}) {
  const [sending, setSending] = useState(false);

  return (
    <>
      <ChooserHeading title={`Send to ${name}`} />
      <p className="mx-1 mb-1 line-clamp-2 rounded-[9px] bg-muted/50 px-2 py-1.5 text-[11px] leading-snug text-muted-foreground">
        {message}
      </p>

      <ChooserRow
        icon={<Mail className="h-3.5 w-3.5" />}
        title="Email"
        hint={email || "No email address saved"}
        disabled={!email}
        onClick={() => {
          const url = mailtoUrl(email, subject, message);
          if (!url) {
            toast.error("Add an email address before sending an email");
            return;
          }
          void logOutboundActivity({ recordId, type: "email", body: message, meta: { subject } });
          onDone();
          window.location.href = url;
          toast.info("Email draft opened. Review and send it from your mail app.");
        }}
      />

      <ChooserRow
        icon={<MessageCircle className="h-3.5 w-3.5" />}
        title="WhatsApp Web"
        hint="New tab with draft"
        disabled={!phone}
        onClick={() => {
          const url = whatsappWebUrl(phone, message);
          if (!url) {
            toast.error("Add a valid phone number before opening WhatsApp");
            return;
          }
          void logOutboundActivity({
            recordId,
            type: "whatsapp",
            body: message,
            meta: { channel: "WhatsApp Web" },
          });
          onDone();
          openExternal(url);
          toast.info("WhatsApp Web opened. Review and send the message there.");
        }}
      />

      <ChooserRow
        icon={<Send className="h-3.5 w-3.5" />}
        tone="success"
        title={sending ? "Sending…" : "CRM WhatsApp"}
        hint="Sends and keeps the timeline"
        disabled={sending || !phone}
        onClick={async () => {
          if (!phone) {
            toast.error("Add a valid phone number before sending");
            return;
          }
          setSending(true);
          try {
            const result = await sendInCrmWhatsApp({ name, phone, email, message, recordId });
            onDone();
            if (result.delivery === "sent") toast.success(`Message sent to ${name}`);
            else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
          } finally {
            setSending(false);
          }
        }}
      />
    </>
  );
}
