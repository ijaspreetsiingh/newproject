-- Visual WhatsApp chat flow builder: description + graph JSON on BotFlow.
ALTER TABLE "BotFlow" ADD COLUMN IF NOT EXISTS "description" TEXT NOT NULL DEFAULT '';
ALTER TABLE "BotFlow" ADD COLUMN IF NOT EXISTS "graph" TEXT NOT NULL DEFAULT '';
