import { readFileSync } from 'node:fs';

// Allowed scopes are project-specific and live in harness.config.json (commitScopes).
const { commitScopes = [] } = JSON.parse(readFileSync(new URL('./harness.config.json', import.meta.url), 'utf8'));

export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    ...(commitScopes.length ? { 'scope-enum': [1, 'always', commitScopes] } : {}),
    'body-max-line-length': [0],
  },
};
