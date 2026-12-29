#!/usr/bin/env node
// Personalises the kit for a project: writes harness.config.json, fills AGENTS.md placeholders,
// removes files, module blocks, npm scripts and MCP servers of disabled modules, then regenerates
// the Claude adapters. Safe to re-run; enabling a module again requires restoring its files from the kit.
//
// Usage:
//   npm run harness:init -- --name "My PWA" --summary "One paragraph" \
//     --modules core,react,i18n,supabase,push --locales en,de --default-locale en \
//     --scopes auth,ui,db --error-prefix APP [--dry-run]
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  CONFIG_FILE,
  MODULE_DEPENDENCIES,
  MODULE_SCRIPTS,
  readRawHarnessConfig,
  resolveHarnessConfig,
} from './harness-config.mjs';
import { disabledModuleFiles, moduleAwareFiles, stripModuleBlocks } from './harness-modules.mjs';
import { synchronize } from './harness.mjs';
import { isMain, repoRoot } from './hooks/lib.mjs';

const OPTIONS = {
  '--name': 'name',
  '--summary': 'summary',
  '--modules': 'modules',
  '--locales': 'locales',
  '--default-locale': 'defaultLocale',
  '--reference-locale': 'referenceLocale',
  '--scopes': 'scopes',
  '--error-prefix': 'errorPrefix',
};
const MCP_MODULES = { playwright: 'react', supabase: 'supabase' };

export function parseArgs(argv) {
  const args = { dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dry-run') {
      args.dryRun = true;
      continue;
    }
    const key = OPTIONS[argv[i]];
    if (!key || argv[i + 1] === undefined || argv[i + 1].startsWith('--')) {
      throw new Error(`Unknown or incomplete option: ${argv[i]}`);
    }
    args[key] = argv[++i];
  }
  return args;
}

const list = (value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

/** Merges command-line options into the raw configuration. Unspecified options keep their value. */
export function mergeConfig(raw, args) {
  const next = structuredClone(raw);
  next.project = { ...next.project };
  if (args.name) next.project.name = args.name;
  if (args.summary) next.project.summary = args.summary;
  if (args.modules) next.modules = list(args.modules);
  if (args.scopes) next.commitScopes = list(args.scopes);
  const modules = next.modules ?? [];
  if (modules.includes('i18n')) {
    next.i18n = { ...next.i18n };
    if (args.locales) next.i18n.locales = list(args.locales);
    if (args.referenceLocale) next.i18n.reference = args.referenceLocale;
    else if (args.locales && !next.i18n.locales.includes(next.i18n.reference)) {
      next.i18n.reference = next.i18n.locales.includes('en') ? 'en' : next.i18n.locales[0];
    }
    if (args.defaultLocale) next.i18n.default = args.defaultLocale;
    else if (args.locales && !next.i18n.locales.includes(next.i18n.default)) next.i18n.default = next.i18n.reference;
  } else {
    delete next.i18n;
  }
  if (modules.includes('supabase')) {
    next.supabase = { ...next.supabase };
    if (args.errorPrefix) next.supabase.errorPrefix = args.errorPrefix;
  } else {
    delete next.supabase;
  }
  return next;
}

export function packageName(name) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'pwa-project'
  );
}

/** Rewrites package.json: name, module scripts/dependencies and the composed `check` script. */
export function updatePackage(pkg, config) {
  const next = structuredClone(pkg);
  next.name = packageName(config.project.name);
  for (const [name, scripts] of Object.entries(MODULE_SCRIPTS)) {
    if (!config.has(name)) for (const script of scripts) delete next.scripts[script];
  }
  for (const [name, dependencies] of Object.entries(MODULE_DEPENDENCIES)) {
    if (!config.has(name)) for (const dependency of dependencies) delete next.devDependencies?.[dependency];
  }
  next.scripts.check = [
    'run-s harness:check lint test',
    config.has('supabase') ? 'test:db:lite' : null,
    config.has('i18n') ? 'i18n:check' : null,
  ]
    .filter(Boolean)
    .join(' ');
  return next;
}

export function updateMcp(mcp, config) {
  const next = structuredClone(mcp);
  for (const [server, module] of Object.entries(MCP_MODULES)) {
    if (!config.has(module)) delete next.mcpServers[server];
  }
  return next;
}

export function fillPlaceholders(text, config) {
  return text
    .replaceAll('{{PROJECT_NAME}}', config.project.name)
    .replaceAll('{{PROJECT_SUMMARY}}', config.project.summary || 'TODO: describe the project in one paragraph.');
}

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

export async function init(root, args) {
  const raw = mergeConfig(readRawHarnessConfig(root), args);
  const config = resolveHarnessConfig(raw);
  const actions = [];
  const write = (file, text) => {
    const absolute = path.join(root, file);
    if (existsSync(absolute) && readFileSync(absolute, 'utf8') === text) return;
    actions.push(`update ${file}`);
    if (!args.dryRun) writeFileSync(absolute, text);
  };

  for (const { name, file } of disabledModuleFiles(root, config.modules)) {
    actions.push(`remove ${file} (${name} module disabled)`);
    if (!args.dryRun) rmSync(path.join(root, file), { recursive: true, force: true });
  }
  for (const file of moduleAwareFiles(root)) {
    if (!existsSync(path.join(root, file))) continue;
    let text = readFileSync(path.join(root, file), 'utf8');
    text = stripModuleBlocks(text, config.modules, file);
    if (file === 'AGENTS.md') text = fillPlaceholders(text, config);
    write(file, text);
  }
  write(CONFIG_FILE, json(raw));
  write('package.json', json(updatePackage(JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')), config)));
  write('.mcp.json', json(updateMcp(JSON.parse(readFileSync(path.join(root, '.mcp.json'), 'utf8')), config)));
  if (!args.dryRun) actions.push(`generated ${await synchronize(root)} adapters`);
  return actions;
}

if (isMain(import.meta.url)) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const actions = await init(repoRoot, args);
    console.log(`${args.dryRun ? 'Planned' : 'Done'}:\n- ${actions.join('\n- ') || 'nothing to change'}`);
    if (!args.dryRun) console.log('\nNext: npm install, review the diff, then npm run check.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
