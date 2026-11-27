import { useState, type ReactNode } from "react";
import { Mail, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  logOutboundActivity,
  mailtoUrl,
  sendInCrmWhatsApp,
  whatsappWebUrl,
} from "@/lib/messaging";

/**
 * Asks where an outbound document/update should be sent: the CRM WhatsApp
 * inbox (through the connected provider), WhatsApp Web, or email. Every send
 * action on quotations, invoices and itineraries goes through this so the user
 * is never silently thrown to an external site.
 */
export function SendChoice({
  trigger,
  name,
  phone,
  email,
  message,
  subject = "Travel update",
  recordId,
  disabled,
}: {
  trigger: ReactNode;
  name: string;
  phone?: string | undefined;
  email?: string | undefined;
  message: string;
  subject?: string | undefined;
  recordId?: string | undefined;
  disabled?: boolean | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <span className={disabled ? "cursor-not-allowed" : undefined}>{trigger}</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send to {name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-[12px] border border-border/70 bg-muted/25 p-3 text-sm">
            {message}
          </div>
          <p className="text-xs text-muted-foreground">
            CRM WhatsApp sends through your connected WhatsApp provider and keeps the message in
            the lead timeline. WhatsApp Web opens the chat in your browser.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              disabled={!email}
              title={email ? `Email ${name}` : "No email address saved"}
              onClick={() => {
                const url = mailtoUrl(email, subject, message);
                if (!url) {
                  toast.error("Add an email address before sending an email");
                  return;
                }
                void logOutboundActivity({ recordId, type: "email", body: message, meta: { subject } });
                setOpen(false);
                window.location.href = url;
                toast.info("Email draft opened. Review and send it from your mail app.");
              }}
            >
              <Mail className="h-4 w-4" />
              Email
            </Button>
            <Button
              variant="outline"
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
                setOpen(false);
                window.open(url, "_blank", "noopener,noreferrer");
                toast.info("WhatsApp Web opened. Review and send the message there.");
              }}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Web
            </Button>
            <Button
              disabled={sending || !phone}
              onClick={async () => {
                if (!phone) {
                  toast.error("Add a valid phone number before sending");
                  return;
                }
                setSending(true);
                try {
                  const result = await sendInCrmWhatsApp({
                    name,
                    phone,
                    email,
                    message,
                    recordId,
                  });
                  setOpen(false);
                  if (result.delivery === "sent") toast.success(`Message sent to ${name}`);
                  else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
                } finally {
                  setSending(false);
                }
              }}
            >
              <Send className="h-4 w-4" />
              {sending ? "Sending…" : "CRM WhatsApp"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
