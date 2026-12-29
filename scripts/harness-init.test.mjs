import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveHarnessConfig } from './harness-config.mjs';
import { init, mergeConfig, packageName, parseArgs, updateMcp, updatePackage } from './harness-init.mjs';
import { moduleBlocks, stripModuleBlocks } from './harness-modules.mjs';
import { synchronize } from './harness.mjs';

const kitRoot = path.resolve(import.meta.dirname, '..');

describe('module blocks', () => {
  const text = ['a', '<!-- module:supabase -->', 'db', '<!-- /module:supabase -->', '', '', '', 'b', ''].join('\n');

  it('[NFR-MAINT-001] keeps enabled blocks and removes disabled ones with their markers', () => {
    expect(stripModuleBlocks(text, ['core', 'supabase'])).toBe(text.replace(/\n{3,}/g, '\n\n'));
    expect(stripModuleBlocks(text, ['core'])).toBe('a\n\nb\n');
  });

  it('[NFR-MAINT-001] rejects unbalanced, nested, inline and unknown markers', () => {
    expect([...moduleBlocks(text)]).toEqual(['supabase']);
    expect(() => moduleBlocks('<!-- module:react -->\nx')).toThrow('not closed');
    expect(() => moduleBlocks('<!-- module:react -->\n<!-- module:i18n -->')).toThrow('Nested');
    expect(() => moduleBlocks('<!-- /module:react -->')).toThrow('Unexpected end');
    expect(() => moduleBlocks('text <!-- module:react --> text')).toThrow('own line');
    expect(() => moduleBlocks('<!-- module:core -->')).toThrow('Unknown module');
  });
});

describe('harness:init', () => {
  it('[NFR-MAINT-001] parses options and rejects unknown or incomplete ones', () => {
    expect(parseArgs(['--name', 'My App', '--modules', 'core,react', '--dry-run'])).toEqual({
      name: 'My App',
      modules: 'core,react',
      dryRun: true,
    });
    expect(() => parseArgs(['--unknown', 'x'])).toThrow('Unknown or incomplete option');
    expect(() => parseArgs(['--name'])).toThrow('Unknown or incomplete option');
  });

  it('[NFR-MAINT-001] merges options and drops settings of disabled modules', () => {
    const raw = {
      modules: ['core', 'i18n', 'supabase'],
      i18n: { locales: ['en'], default: 'en', reference: 'en' },
      supabase: { errorPrefix: 'APP' },
    };
    const merged = mergeConfig(raw, { modules: 'core,i18n', locales: 'de,fr', name: 'Shop' });
    expect(merged.i18n).toEqual({ locales: ['de', 'fr'], default: 'de', reference: 'de' });
    expect(merged.supabase).toBeUndefined();
    expect(merged.project.name).toBe('Shop');
    expect(raw.modules).toHaveLength(3);
  });

  it('[NFR-MAINT-001] prunes scripts, dependencies and MCP servers of disabled modules', () => {
    const config = resolveHarnessConfig({ project: { name: 'My Shop!' }, modules: ['core'] });
    const pkg = updatePackage(
      {
        scripts: { 'i18n:check': 'x', 'test:db:lite': 'x', check: 'x', lint: 'x' },
        devDependencies: { supabase: '1', vitest: '1' },
      },
      config,
    );
    expect(pkg.name).toBe('my-shop');
    expect(pkg.scripts).toEqual({ check: 'run-s harness:check lint test', lint: 'x' });
    expect(pkg.devDependencies).toEqual({ vitest: '1' });
    expect(
      Object.keys(updateMcp({ mcpServers: { playwright: {}, supabase: {}, context7: {} } }, config).mcpServers),
    ).toEqual(['context7']);
    expect(packageName('***')).toBe('pwa-project');
  });

  it('[NFR-MAINT-001] turns the kit into a consistent core-only project', async () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'harness-init-'));
    try {
      cpSync(kitRoot, root, {
        recursive: true,
        filter: (source) => !/[\\/](node_modules|\.git)([\\/]|$)/.test(path.relative(kitRoot, source)),
      });
      const actions = await init(root, { name: 'Core App', summary: 'A test app.', modules: 'core', dryRun: false });
      expect(actions).toContain('remove .claude/skills/supabase-rls-migration (supabase module disabled)');
      expect(existsSync(path.join(root, '.github/agents/ux-reviewer.agent.md'))).toBe(false);
      expect(existsSync(path.join(root, '.claude/agents/ux-reviewer.agent.md'))).toBe(false);
      const agents = readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
      expect(agents).toContain('# AGENTS.md – Core App');
      expect(agents).toContain('A test app.');
      expect(agents).not.toMatch(/module:|supabase\/migrations|\{\{PROJECT_/);
      const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
      expect(pkg.scripts.check).toBe('run-s harness:check lint test');
      expect(pkg.devDependencies.supabase).toBeUndefined();
      // The result passes the same validation as CI, and re-running init changes nothing.
      await expect(synchronize(root, true)).resolves.toBeGreaterThan(0);
      expect(await init(root, { dryRun: false })).toEqual([expect.stringMatching(/^generated \d+ adapters$/)]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 30_000);
});
