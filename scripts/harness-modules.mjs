// Module blocks let shared Markdown files carry text for optional modules:
//   <!-- module:supabase -->
//   …only relevant when the supabase module is enabled…
//   <!-- /module:supabase -->
// Markers must stand on their own lines. `harness:init` removes blocks of disabled modules;
// `harness:check` rejects unbalanced markers and leftover blocks of disabled modules.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { MODULE_FILES, MODULES } from './harness-config.mjs';

const MARKER = /^[ \t]*<!-- (\/?)module:([a-z0-9-]+) -->[ \t]*$/;

/** Returns the module names used in blocks, or throws on unbalanced/nested/unknown markers. */
export function moduleBlocks(text, source = 'text') {
  const used = new Set();
  let open = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const match = line.match(MARKER);
    if (!match) {
      if (/<!-- \/?module:/.test(line))
        throw new Error(`${source}:${index + 1}: Module marker must be on its own line.`);
      return;
    }
    const [, closing, name] = match;
    if (!MODULES.includes(name) || name === 'core') throw new Error(`${source}:${index + 1}: Unknown module ${name}.`);
    if (!closing) {
      if (open) throw new Error(`${source}:${index + 1}: Nested module block ${name} inside ${open}.`);
      open = name;
      used.add(name);
    } else {
      if (open !== name) throw new Error(`${source}:${index + 1}: Unexpected end of module block ${name}.`);
      open = null;
    }
  });
  if (open) throw new Error(`${source}: Module block ${open} is not closed.`);
  return used;
}

/** Removes blocks of disabled modules (markers included); keeps enabled blocks unchanged. */
export function stripModuleBlocks(text, enabled, source = 'text') {
  moduleBlocks(text, source);
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const out = [];
  let skipping = false;
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(MARKER);
    if (match && !match[1] && !enabled.includes(match[2])) {
      skipping = true;
      continue;
    }
    if (match && match[1] && skipping) {
      skipping = false;
      continue;
    }
    if (!skipping) out.push(line);
  }
  // Removing a block can leave several blank lines in a row; collapse them.
  return out.join(newline).replace(/(\r?\n){3,}/g, `${newline}${newline}`);
}

function walk(root, directory) {
  const absolute = path.join(root, directory);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const file = `${directory}/${entry.name}`;
    return entry.isDirectory() ? walk(root, file) : [file];
  });
}

/** Markdown files that may contain module blocks (authored sources only, never generated adapters). */
export function moduleAwareFiles(root) {
  return [
    ...['AGENTS.md', 'README.md'].filter((file) => existsSync(path.join(root, file))),
    ...walk(root, '.github').filter((file) => file.endsWith('.md')),
    ...walk(root, '.claude/skills').filter((file) => file.endsWith('/SKILL.md')),
    ...walk(root, 'docs').filter((file) => file.endsWith('.md')),
  ];
}

/** Files of disabled modules that still exist. */
export function disabledModuleFiles(root, enabled) {
  return Object.entries(MODULE_FILES)
    .filter(([name]) => !enabled.includes(name))
    .flatMap(([name, files]) =>
      files.filter((file) => existsSync(path.join(root, file))).map((file) => ({ name, file })),
    );
}
