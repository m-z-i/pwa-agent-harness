---
description: 'Add or update translation keys in every configured locale.'
argument-hint: 'namespace.key = English text (one per line)'
agent: agent
---

Add these translation keys: **${input:keys:namespace.key = English text}**

Follow the `i18n-translation` skill and [locale rules](../instructions/i18n.instructions.md):

- Add natural, idiomatic translations to `src/locales/<lng>/<namespace>.json` for every locale in
  `harness.config.json` (`i18n.locales`).
- Use plural suffixes where counts are involved.
- Run `npm run i18n:check` and report the result.
