-- Add twoFactorAttempts column to User table for tracking TOTP failures separately from password failures

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "twoFactorAttempts" INTEGER NOT NULL DEFAULT 0;