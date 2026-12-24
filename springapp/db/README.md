# Database Migrations (`ADP_Project`)

These SQL scripts are compatible with **MySQL 8.x** and **TiDB Cloud Starter**.
Because production runs with `spring.jpa.hibernate.ddl-auto=none` and `spring.jpa.generate-ddl=false`,
you must run migrations once before starting the backend.

## Execution Order

Using an admin/migration database account:

1. Run [001_initial_schema.sql](migrations/001_initial_schema.sql) (idempotent `CREATE TABLE IF NOT EXISTS`).
2. Run [002_seed_reference_data.sql](migrations/002_seed_reference_data.sql) (idempotent `INSERT IGNORE` for required categories and priorities).
3. **Existing databases only:** If `tickets` was created previously without `resolved_at`, run [003_add_resolved_at_column.sql](migrations/003_add_resolved_at_column.sql).
4. Review and customize [004_runtime_least_privilege_user.sql](migrations/004_runtime_least_privilege_user.sql) to create a least-privilege runtime account (`SELECT`, `INSERT`, `UPDATE`, `DELETE` only) and set `DB_USERNAME` / `DB_PASSWORD` in Render to that account.

## Notes on TiDB Cloud Starter

- Always connect over TLS using:
  `jdbc:mysql://<tidb-host>:4000/ADP_Project?sslMode=VERIFY_IDENTITY&enabledTLSProtocols=TLSv1.2,TLSv1.3`
- All primary keys use `BIGINT AUTO_INCREMENT` (supported by TiDB; do not assume gapless sequential IDs).
- Enums (`users.role`, `tickets.status`) are stored as `VARCHAR(20)` for safer schema evolution.
- Seed scripts do not create default users or passwords. Provision your first Admin via `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` environment variables on first startup, then remove `INITIAL_ADMIN_PASSWORD` after verifying login.
