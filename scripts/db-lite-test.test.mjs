import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runDbLite } from './db-lite-test.mjs';

const assets = path.resolve(import.meta.dirname, '..', '.claude', 'skills', 'supabase-rls-migration', 'assets');

describe('supabase-rls-migration templates', () => {
  it('[NFR-SEC-001] migration, setup and pgTAP templates run and pass on PGlite', async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'harness-sql-'));
    try {
      for (const directory of ['migrations', 'tests'])
        mkdirSync(path.join(root, 'supabase', directory), { recursive: true });
      copyFileSync(
        path.join(assets, 'migration-template.sql'),
        path.join(root, 'supabase/migrations/20260101000000_example.sql'),
      );
      copyFileSync(path.join(assets, 'setup-template.sql'), path.join(root, 'supabase/tests/000_setup.test.sql'));
      copyFileSync(path.join(assets, 'pgtap-template.sql'), path.join(root, 'supabase/tests/010_example.test.sql'));
      const errors = [];
      const result = await runDbLite(root, { log: () => {}, error: (line) => errors.push(line) });
      expect(errors).toEqual([]);
      expect(result).toEqual({ passed: 4, failed: 0 });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60_000);

  it('[NFR-MAINT-001] reports nothing to test without a migrations folder', async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'harness-sql-empty-'));
    try {
      expect(await runDbLite(root)).toBeNull();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
