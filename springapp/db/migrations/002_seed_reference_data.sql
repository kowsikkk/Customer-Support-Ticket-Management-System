-- Migration 002: Required reference seed data (categories and priorities)
-- Idempotent: uses INSERT IGNORE so existing records are never overwritten or deleted.
-- No default user accounts or passwords are created here.

USE ADP_Project;

INSERT IGNORE INTO categories (id, name) VALUES
    (1, 'Technical Support'),
    (2, 'Billing'),
    (3, 'Account Access'),
    (4, 'Feature Request'),
    (5, 'General Inquiry');

INSERT IGNORE INTO priorities (id, name) VALUES
    (1, 'Low'),
    (2, 'Medium'),
    (3, 'High'),
    (4, 'Critical');
