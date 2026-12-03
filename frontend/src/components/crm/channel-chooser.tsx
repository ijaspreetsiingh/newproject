import { useEffect, useState } from "react";
import { AnchoredCard, SendChannelMenu } from "@/components/crm/choice-menu";

/**
 * Controlled version of `SendChoice` for callers that open the chooser after an
 * action completes (meeting scheduler, follow-up scheduler, share-lead). Same
 * compact card, anchored to whatever had focus when it opened.
 */
export function ChannelChooserDialog({
  open,
  onOpenChange,
  name,
  phone,
  email,
  message,
  subject = "Travel update",
  recordId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  phone?: string | undefined;
  email?: string | undefined;
  message: string;
  subject?: string | undefined;
  recordId?: string | undefined;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    setAnchor(active instanceof HTMLElement && active !== document.body ? active : null);
  }, [open]);

  if (!open) return null;

  return (
    <AnchoredCard
      anchor={anchor}
      onClose={() => onOpenChange(false)}
      label={`Send to ${name}`}
      width={272}
    >
      <SendChannelMenu
        name={name}
        phone={phone}
        email={email}
        message={message}
        subject={subject}
        recordId={recordId}
        onDone={() => onOpenChange(false)}
      />
    </AnchoredCard>
  );
}
