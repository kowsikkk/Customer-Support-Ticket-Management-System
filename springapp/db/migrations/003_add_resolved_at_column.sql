-- Migration 003: Upgrade helper for existing ADP_Project databases created before resolved_at existed.
-- Skip this script on fresh databases where 001_initial_schema.sql already created resolved_at.
-- First verify the column does not already exist:
--   SELECT COLUMN_NAME FROM information_schema.COLUMNS
--   WHERE TABLE_SCHEMA = 'ADP_Project' AND TABLE_NAME = 'tickets' AND COLUMN_NAME = 'resolved_at';
--
-- Standard MySQL 8.x & TiDB compatible statement (run only if resolved_at is missing):
USE ADP_Project;

ALTER TABLE tickets
    ADD COLUMN resolved_at DATETIME(6) NULL;

-- On TiDB Cloud Starter, you may optionally use:
--   ALTER TABLE tickets ADD COLUMN IF NOT EXISTS resolved_at DATETIME(6) NULL;
