-- Template: Create a least-privilege runtime database user AFTER running migrations.
-- Replace placeholders with a strong unique password before executing.
-- Do NOT commit real credentials.
-- Note: On TiDB Cloud Starter, include your tenant prefix in the username if required by the console.

CREATE USER IF NOT EXISTS 'support_app_runtime'@'%' IDENTIFIED BY 'REPLACE_WITH_STRONG_RANDOM_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE
    ON ADP_Project.*
    TO 'support_app_runtime'@'%';

FLUSH PRIVILEGES;
