import { useRef, useState, type ReactNode } from "react";
import { AnchoredCard, SendChannelMenu } from "@/components/crm/choice-menu";

/**
 * A button that asks where an outbound document/update should go — CRM
 * WhatsApp, WhatsApp Web or email — in a small card next to the button, so the
 * user is never silently thrown to an external site.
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
  const triggerRef = useRef<HTMLSpanElement>(null);

  return (
    <>
      <span
        ref={triggerRef}
        className={disabled ? "cursor-not-allowed" : "inline-flex"}
        onClick={() => {
          if (!disabled) setOpen((value) => !value);
        }}
      >
        {trigger}
      </span>
      {open ? (
        <AnchoredCard
          anchor={triggerRef.current}
          onClose={() => setOpen(false)}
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
            onDone={() => setOpen(false)}
          />
        </AnchoredCard>
      ) : null}
    </>
  );
}
