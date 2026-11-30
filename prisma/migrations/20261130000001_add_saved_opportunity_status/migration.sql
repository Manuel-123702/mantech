-- Migration: add userStatus to SavedOpportunity
-- Personal tracker status for candidates (SAVED | APPLIED_ONLINE | APPLIED_IN_PERSON)

ALTER TABLE "SavedOpportunity" ADD COLUMN "userStatus" TEXT NOT NULL DEFAULT 'SAVED';
