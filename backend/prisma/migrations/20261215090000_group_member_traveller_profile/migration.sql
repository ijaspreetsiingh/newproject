-- Traveller profile depth on group members.
--
-- A group member already carried passport number and nationality, but a visa
-- desk also needs the passport's expiry (a ticket cannot be issued on a
-- passport expiring inside six months) and whether the traveller is an adult,
-- child or infant (this drives both pricing and visa category). Both default
-- to a safe value so every existing row stays valid.

ALTER TABLE "GroupMember" ADD COLUMN "passportExpiry" TEXT NOT NULL DEFAULT '';
ALTER TABLE "GroupMember" ADD COLUMN "travellerType" TEXT NOT NULL DEFAULT 'Adult';
