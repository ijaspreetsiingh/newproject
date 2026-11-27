-- SMS is a real channel now: campaigns and the inbox can send it, so consent
-- must be recorded the same way email and WhatsApp are. The default is false —
-- an existing contact stays opted out until someone ticks the box.

ALTER TABLE "ConsentRecord" ADD COLUMN "sms" BOOLEAN NOT NULL DEFAULT false;
