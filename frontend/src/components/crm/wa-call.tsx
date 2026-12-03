import { MessageCircle, Phone } from "lucide-react";
import { whatsappDigits } from "@/lib/messaging";
import { askWhatsApp } from "./whatsapp-ask";

/**
 * Shared WhatsApp + Call row/lead action used across every module. The green
 * button never opens a chat straight away — it asks the agent to pick the CRM
 * inbox or WhatsApp Web first (see `WhatsAppAskHost`).
 */
export function WaCall({ phone, name }: { phone?: string | undefined; name?: string | undefined }) {
  const digits = whatsappDigits(phone);
  const tel = (phone ?? "").replace(/[^+\d]/g, "");

  return (
    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        title={digits ? `WhatsApp ${name ?? phone}` : "Add a phone number to message on WhatsApp"}
        aria-label={digits ? `WhatsApp ${name ?? phone}` : "WhatsApp needs a phone number"}
        onClick={(e) => askWhatsApp({ phone, name }, e.currentTarget)}
        className={`grid h-7 w-7 place-items-center rounded-md transition-colors ${
          digits
            ? "bg-success-soft text-success hover:bg-success/15"
            : "bg-muted text-muted-foreground hover:bg-accent"
        }`}
      >
        <MessageCircle className="h-3.5 w-3.5" />
      </button>
      <a
        href={tel ? `tel:${tel}` : undefined}
        aria-disabled={!tel}
        title={tel ? `Call ${phone} via the travl.js mobile app` : `No phone number to call`}
        onClick={(e) => {
          e.stopPropagation();
          if (!tel) e.preventDefault();
        }}
        className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
      >
        <Phone className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
