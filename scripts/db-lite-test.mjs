#!/usr/bin/env node
// Docker-free database test runner (`npm run test:db:lite`).
// Applies supabase/migrations + seed.sql to PGlite (Postgres compiled to WASM) with a minimal stub of
// the Supabase platform (roles, auth.uid()/auth.jwt(), vault, pg_net, pg_cron) and runs the pgTAP files.
// Fast feedback for agents/machines without Docker. CI still runs the real `supabase test db`.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { pgtap } from '@electric-sql/pglite-pgtap';

const SUPABASE_STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role supabase_auth_admin nologin;
grant anon, authenticated, service_role to postgres;
create schema extensions; create schema auth; create schema vault; create schema net; create schema cron;
create extension pgcrypto with schema extensions;
create table auth.users (
  instance_id uuid, id uuid primary key, aud text, role text, email text, encrypted_password text,
  email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb,
  created_at timestamptz, updated_at timestamptz, confirmation_token text, email_change text,
  email_change_token_new text, recovery_token text
);
create table auth.identities (
  id uuid, user_id uuid references auth.users on delete cascade, provider_id text, identity_data jsonb,
  provider text, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz
);
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
grant usage on schema auth, extensions to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;
create view vault.decrypted_secrets as select null::text as name, null::text as decrypted_secret where false;
create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int)
  returns bigint language sql as $$ select 1::bigint $$;
create function cron.schedule(name text, schedule text, command text)
  returns bigint language sql as $$ select 1::bigint $$;
grant usage on schema public to anon, authenticated, service_role;
set search_path to "$user", public, extensions;
`;

/** Extensions not available in PGlite are stubbed above. */
const adapt = (sql) =>
  sql
    .replace(/create extension if not exists pg_net[^;]*;/gi, '-- pg_net: stubbed')
    .replace(/create extension if not exists pg_cron[^;]*;/gi, '-- pg_cron: stubbed');

const listSql = (dir) => (existsSync(dir) ? readdirSync(dir) : []).filter((f) => f.endsWith('.sql')).sort();

/**
 * Applies migrations + seed of `root` to a fresh PGlite database and runs the pgTAP files.
 * Returns null when there is nothing to test, otherwise the pass/fail counts.
 */
export async function runDbLite(root, { filter, log = console.log, error = console.error } = {}) {
  const migrationsDir = path.join(root, 'supabase', 'migrations');
  if (!existsSync(migrationsDir)) return null;
  const db = await PGlite.create({ extensions: { btree_gist, pgcrypto, pgtap } });
  try {
    await db.exec(SUPABASE_STUB);
    for (const file of listSql(migrationsDir)) {
      try {
        await db.exec(adapt(readFileSync(path.join(migrationsDir, file), 'utf8')));
      } catch (cause) {
        error(`[FAIL] migration ${file}: ${cause.message}`);
        return { passed: 0, failed: 1 };
      }
    }
    const seed = path.join(root, 'supabase', 'seed.sql');
    if (existsSync(seed)) {
      try {
        await db.exec(readFileSync(seed, 'utf8'));
      } catch (cause) {
        error(`[FAIL] seed.sql: ${cause.message}`);
        return { passed: 0, failed: 1 };
      }
    }
    log('[ok] migrations + seed applied');

    let passed = 0;
    let failed = 0;
    const testsDir = path.join(root, 'supabase', 'tests');
    for (const file of listSql(testsDir)) {
      if (filter && !file.includes(filter) && !file.startsWith('000_')) continue;
      // Each pg_prove file runs in its own session; emulate by dropping pgTAP's temp state.
      await db.exec('discard temp');
      let results;
      try {
        results = await db.exec(adapt(readFileSync(path.join(testsDir, file), 'utf8')));
      } catch (cause) {
        failed++;
        error(`[FAIL] ${file}: ${cause.message}`);
        await db.exec('rollback').catch(() => {});
        continue;
      }
      const lines = results
        .flatMap((r) => r.rows.flatMap((row) => Object.values(row)))
        .filter((v) => typeof v === 'string')
        .flatMap((v) => v.split('\n'));
      let fileFailed = 0;
      for (const line of lines) {
        if (line.startsWith('not ok')) {
          fileFailed++;
          error(`  ${line}`);
        } else if (line.startsWith('ok')) {
          passed++;
        } else if (line.startsWith('#') && fileFailed > 0) {
          error(`  ${line}`);
        }
      }
      failed += fileFailed;
      log(`${fileFailed ? '[FAIL]' : '[ok]'} ${file}`);
    }
    return { passed, failed };
  } finally {
    await db.close();
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  const result = await runDbLite(path.resolve(import.meta.dirname, '..'), { filter: process.argv[2] });
  if (!result) {
    console.log('test:db:lite skipped: no supabase/migrations folder yet.');
  } else {
    console.log(`\npgTAP (PGlite): ${result.passed} passed, ${result.failed} failed`);
    console.log(
      'Note: platform features (pg_cron, pg_net, vault, real Auth) are stubbed - CI runs `supabase test db`.',
    );
    process.exitCode = result.failed > 0 ? 1 : 0;
  }
}
