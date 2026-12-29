// Loads and validates harness.config.json, the single place for project-specific harness settings.
// Engine scripts (generator, hooks, i18n check, trace, commitlint) stay identical across projects;
// everything that differs per project is read from this file.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const CONFIG_FILE = 'harness.config.json';
export const MODULES = ['core', 'react', 'i18n', 'supabase', 'push'];
const DECISIONS = ['deny', 'ask'];

/**
 * Files and folders that belong to an optional module. `harness:init` removes them when the module is
 * disabled and `harness:check` reports them if they reappear. Shared files use module blocks instead:
 * `<!-- module:name -->` … `<!-- /module:name -->`.
 */
export const MODULE_FILES = {
  react: [
    '.github/agents/ux-reviewer.agent.md',
    '.github/prompts/ui-review.prompt.md',
    '.github/instructions/frontend.instructions.md',
    '.claude/skills/playwright-responsive-e2e',
    'scripts/mcp-playwright.mjs',
  ],
  i18n: [
    '.github/prompts/add-translation.prompt.md',
    '.github/instructions/i18n.instructions.md',
    '.claude/skills/i18n-translation',
    'scripts/i18n-check.mjs',
    'scripts/i18n-check.test.mjs',
  ],
  supabase: [
    '.github/prompts/db-migration.prompt.md',
    '.github/instructions/database.instructions.md',
    '.github/instructions/edge-functions.instructions.md',
    '.claude/skills/supabase-rls-migration',
    'scripts/db-lite-test.mjs',
    'scripts/db-lite-test.test.mjs',
    'scripts/db-types.mjs',
  ],
  push: ['.claude/skills/pwa-push-notifications'],
};

/** npm scripts that belong to an optional module (removed from package.json by `harness:init`). */
export const MODULE_SCRIPTS = {
  i18n: ['i18n:check'],
  supabase: ['db:start', 'db:stop', 'db:reset', 'db:types', 'test:db', 'test:db:lite'],
};

/** devDependencies that belong to an optional module (removed from package.json by `harness:init`). */
export const MODULE_DEPENDENCIES = {
  supabase: ['@electric-sql/pglite', '@electric-sql/pglite-pgtap', 'supabase'],
};

function fail(message) {
  throw new Error(`${CONFIG_FILE}: ${message}`);
}

function stringList(value, name) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || !item.trim())) {
    fail(`${name} must be a list of non-empty strings.`);
  }
  return value;
}

function text(value, name, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !value.trim()) fail(`${name} must be a non-empty string.`);
  return value;
}

/** Validates the raw configuration and returns the runtime view used by engine scripts. */
export function resolveHarnessConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('Configuration must be an object.');
  const modules = stringList(raw.modules, 'modules');
  const unknown = modules.filter((name) => !MODULES.includes(name));
  if (unknown.length) fail(`Unknown modules: ${unknown.join(', ')}.`);
  if (!modules.includes('core')) fail('The core module is required.');
  if (modules.includes('push') && !modules.includes('supabase')) fail('The push module requires supabase.');
  const has = (name) => modules.includes(name);

  const project = {
    name: text(raw.project?.name, 'project.name', 'PWA project'),
    summary: text(raw.project?.summary, 'project.summary', ''),
  };

  let i18n = null;
  if (has('i18n')) {
    const settings = raw.i18n ?? fail('i18n settings are required when the i18n module is enabled.');
    const locales = stringList(settings.locales, 'i18n.locales');
    const reference = settings.reference ?? 'en';
    const fallback = settings.default ?? reference;
    if (!locales.includes(reference)) fail('i18n.reference must be one of i18n.locales.');
    if (!locales.includes(fallback)) fail('i18n.default must be one of i18n.locales.');
    i18n = {
      locales,
      reference,
      default: fallback,
      dirs: stringList(settings.dirs ?? ['src/locales'], 'i18n.dirs'),
    };
  }

  let supabase = null;
  if (has('supabase')) {
    const errorPrefix = raw.supabase?.errorPrefix ?? 'APP';
    // SQLSTATE codes have five characters: a three-character prefix plus a two-digit number.
    if (typeof errorPrefix !== 'string' || !/^[A-Z][A-Z0-9]{2}$/.test(errorPrefix)) {
      fail('supabase.errorPrefix must be three upper-case letters/digits starting with a letter.');
    }
    supabase = { errorPrefix };
  }

  const guardRules = (raw.guard?.rules ?? []).map((rule, index) => {
    if (!rule || typeof rule.pattern !== 'string' || typeof rule.reason !== 'string') {
      fail(`guard.rules[${index}] needs pattern and reason.`);
    }
    if (!DECISIONS.includes(rule.decision)) fail(`guard.rules[${index}].decision must be deny or ask.`);
    let pattern;
    try {
      pattern = new RegExp(rule.pattern, rule.flags ?? 'i');
    } catch {
      fail(`guard.rules[${index}].pattern is not a valid regular expression.`);
    }
    return { pattern, decision: rule.decision, reason: rule.reason };
  });

  return {
    modules,
    has,
    project,
    i18n,
    supabase,
    commitScopes: raw.commitScopes === undefined ? [] : stringList(raw.commitScopes, 'commitScopes'),
    guardRules,
  };
}

export function readRawHarnessConfig(root) {
  const file = path.join(root, CONFIG_FILE);
  if (!existsSync(file)) fail('File is missing. Copy it from the pwa-agent-harness kit.');
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    fail('File is not valid JSON.');
  }
}

export function loadHarnessConfig(root) {
  return resolveHarnessConfig(readRawHarnessConfig(root));
}
