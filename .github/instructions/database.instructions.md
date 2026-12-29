---
description: 'Postgres/Supabase migration rules: RLS on every table, SECURITY DEFINER functions with empty search_path, append-only migrations, pgTAP tests. Use when writing SQL migrations, policies, RPC functions or DB tests.'
applyTo: 'supabase/**/*.sql'
---

# Database conventions (Supabase Postgres)

## Migrations

- New file per change: `supabase/migrations/<YYYYMMDDHHMMSS>_<snake_name>.sql` (create with `npx supabase migration new <name>`).
- **Never edit a migration that is on `main`.** Fix forward with a new migration.
- Must run cleanly on an empty DB via `npm run db:reset`.
- After schema changes: `npm run db:types` and commit `src/lib/database.types.ts`.

## Naming

- `snake_case`; plural tables (`orders`), singular enum types (`order_status`).
- Constraints: `<table>_<column>_<kind>` (e.g. `orders_period_excl`).

## Security

- Every table: `alter table … enable row level security;` + explicit policies per command and role.
  Deny-by-default: no policy → no access.
- Put repeated authorisation logic into helper functions (e.g. `public.is_admin()`); wrap `auth.uid()`
  as `(select auth.uid())` for performance.
- Revoke broad defaults: `revoke all on table … from anon, authenticated;` then grant what is needed.
- Write operations with business rules are `security definer` functions:
  ```sql
  create or replace function public.fn_name(...)
  returns ... language plpgsql security definer set search_path = '' as $$ ... $$;
  revoke all on function public.fn_name(...) from public, anon;
  grant execute on function public.fn_name(...) to authenticated;
  ```
  Fully qualify every object (`public.orders`), since `search_path` is empty.
- Check authorisation **inside** definer functions (`if (select auth.uid()) is null then raise …`).
- Raise business errors with stable SQLSTATE codes `<PREFIX>01`…`<PREFIX>99`, where `<PREFIX>` is the
  three-character `supabase.errorPrefix` from `harness.config.json`:
  `raise exception using errcode = 'APP03', message = 'outside_opening_hours';`
  Document new codes in the `errors` locale namespace.

## Time

- `timestamptz` and `tstzrange` with `[)` bounds. Convert to local time explicitly with
  `at time zone '<project time zone>'` (or a settings table) for wall-clock rules.

## Data

- Seed (`supabase/seed.sql`) uses fake addresses only (`*@example.com`). No real personal data or locations.

## Tests (pgTAP)

- One file per area in `supabase/tests/NNN_<area>.test.sql`, wrapped in `begin; select plan(n); … select * from finish(); rollback;`.
- `000_setup.test.sql` (not rolled back) installs pgTAP and the `tests` helper schema; files run in name order.
  Start it from the skill asset `.claude/skills/supabase-rls-migration/assets/setup-template.sql`.
- Simulate users with `select tests.authenticate_as('user1@example.com');` and reset with
  `select tests.clear_authentication();`.
- Every RLS policy and every business rule (BR-*) needs a positive and a negative test. Prefix descriptions with the requirement ID.
