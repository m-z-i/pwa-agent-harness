---
description: 'Pre-release checklist: quality gates, migrations, docs, secrets.'
agent: reviewer
---

Run the release checklist for the current `main` state and report each item as ✅/❌/⚠️:

1. Run `npm run check` and `npm run build` separately; both succeed and bundle size is within the
   performance requirements. Dependencies must already be installed; do not modify them during review.
2. CI on `main` is green.
3. New migrations since the last release tag are listed; each has tests; none edits an older migration.
4. Generated files (types, adapters) match their sources.
5. All locales complete (`npm run i18n:check`).
6. Requirements touched since the last tag have status `Implemented` and tests (`npm run trace`).
7. No secrets/PII in the diff since the last tag (`git diff <last-tag>..HEAD`).
8. Backups (if configured) succeeded recently.
9. Release notes drafted from Conventional Commit messages.

Do not deploy or push anything; the owner triggers the production workflow.
