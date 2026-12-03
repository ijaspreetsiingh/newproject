import { useEffect, useState } from "react";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { AnchoredCard, ChooserHeading, ChooserRow } from "@/components/crm/choice-menu";
import {
  crmChatUrl,
  openExternal,
  whatsappDigits,
  whatsappWebChatUrl,
  whatsappWebUrl,
} from "@/lib/messaging";

export type WhatsAppAskInput = {
  name?: string | undefined;
  phone?: string | undefined;
  /** Optional draft that WhatsApp Web should open with. */
  message?: string | undefined;
};

/**
 * Every WhatsApp button in the CRM asks the agent where the chat should open:
 * the in-app CRM inbox (kept on the lead timeline) or WhatsApp Web on this
 * device. The choice appears as a small card anchored above the clicked
 * button — never a full-page dialog.
 */
let openAsk: ((input: WhatsAppAskInput, anchor: HTMLElement | null) => void) | null = null;

export function askWhatsApp(input: WhatsAppAskInput, anchor?: HTMLElement | null): void {
  if (!whatsappDigits(input.phone)) {
    toast.error("Add a valid phone number before opening WhatsApp");
    return;
  }
  if (!openAsk) {
    toast.error("WhatsApp options are not ready yet — try again in a moment");
    return;
  }
  // Clicked buttons keep focus in Chromium, so that is a safe default anchor.
  const fromFocus =
    anchor ??
    (document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement
      : null);
  openAsk(input, fromFocus);
}

export function WhatsAppAskHost() {
  const [request, setRequest] = useState<WhatsAppAskInput | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  useEffect(() => {
    openAsk = (input, nextAnchor) => {
      setAnchor(nextAnchor);
      setRequest(input);
    };
    return () => {
      openAsk = null;
    };
  }, []);

  if (!request) return null;

  const displayName = request.name?.trim() || `+${whatsappDigits(request.phone)}`;
  const close = () => setRequest(null);

  const openCrm = () => {
    const target = crmChatUrl(request.phone);
    close();
    window.location.assign(target);
  };

  const openWeb = () => {
    const url = request.message
      ? whatsappWebUrl(request.phone, request.message)
      : whatsappWebChatUrl(request.phone);
    if (!url) {
      toast.error("Add a valid phone number before opening WhatsApp");
      return;
    }
    close();
    openExternal(url);
  };

  return (
    <AnchoredCard
      anchor={anchor}
      onClose={close}
      label={`Open WhatsApp with ${displayName}`}
      width={252}
    >
      <ChooserHeading title="WhatsApp" hint={displayName} />
      <ChooserRow
        icon={<MessageCircle className="h-3.5 w-3.5" />}
        tone="success"
        title="CRM inbox"
        hint="Opens this lead's chat"
        onClick={openCrm}
      />
      <ChooserRow
        icon={<ArrowUpRight className="h-3.5 w-3.5" />}
        title="WhatsApp Web"
        hint={request.message ? "New tab with draft" : "Opens wa.me in a new tab"}
        onClick={openWeb}
      />
    </AnchoredCard>
  );
}
