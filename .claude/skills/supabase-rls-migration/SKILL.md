---
name: supabase-rls-migration
description: 'Create Supabase Postgres migrations with Row Level Security, SECURITY DEFINER RPC functions, stable error codes and pgTAP tests. Use when adding tables, columns, policies, RPCs, triggers or cron jobs, or when debugging RLS permission errors.'
argument-hint: 'Describe the schema change'
---

# Supabase migration with RLS

## When to use

- New table / column / enum / index / policy / function / trigger / pg_cron job.
- "permission denied for table", "new row violates row-level security policy" errors.

## Procedure

1. Create the file: `npx supabase migration new <snake_name>` → `supabase/migrations/<ts>_<name>.sql`.
2. Start from [migration template](./assets/migration-template.sql). Rules:
   - `enable row level security` on every new table; policies per command (`select/insert/update/delete`) and role.
   - Authorisation via `(select auth.uid())` and project helper functions (e.g. `public.is_admin()`).
   - Writes with business logic → `security definer set search_path = ''` function; fully qualified names.
   - `revoke all … from public, anon` then explicit `grant`.
   - Errors: `raise exception using errcode = '<PREFIX>nn', message = '<snake_message>'` with the
     three-character prefix from `harness.config.json` (`supabase.errorPrefix`). Pick the next free code
     (search `errcode = '<PREFIX>` in `supabase/migrations/`) and add `errors.<PREFIX>nn` to all locales.
3. Test setup: if `supabase/tests/000_setup.test.sql` does not exist, create it from the
   [setup template](./assets/setup-template.sql).
4. Write the test from [pgTAP template](./assets/pgtap-template.sql) into `supabase/tests/NNN_<area>.test.sql`:
   - Positive + negative case per policy and per rule; descriptions start with the requirement ID.
   - Use `tests.authenticate_as('<email>')` / `tests.clear_authentication()`.
5. Verify:
   ```
   npm run test:db:lite # no Docker: PGlite + pgTAP with stubbed platform features (fast, run always)
   npm run db:reset     # Docker: applies all migrations + seed.sql
   npm run test:db      # Docker: real Supabase pgTAP run
   npm run db:types     # Docker: regenerate src/lib/database.types.ts
   ```
   No Docker? Say so; CI runs the same steps.
6. Common pitfalls:
   - Forgetting `with check` on insert/update policies.
   - Policies referencing the same table recursively → infinite recursion; use a definer helper.
   - With `search_path = ''` tables/types must be `public.` qualified (built-ins resolve via `pg_catalog`).
   - Exclusion constraints need the `btree_gist` extension.
