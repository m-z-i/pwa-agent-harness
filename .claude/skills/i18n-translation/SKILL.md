---
name: i18n-translation
description: 'Add, rename or translate i18next keys consistently across every configured locale, with plurals, interpolation and the i18n check script. Use when adding UI text, error messages, notification texts or fixing missing translations.'
---

# i18n translation workflow

## Files

`src/locales/<lng>/<namespace>.json` for every `lng` in `harness.config.json` → `i18n.locales`
(additional folders, e.g. server-side notification texts, are listed in `i18n.dirs`).

## Procedure

1. Choose a namespace registered in the i18n setup (`src/i18n/`). A new namespace needs files in all
   locales, a registration entry and (with typed i18next) an entry in the `CustomTypeOptions` resources type.
2. Add the key to **every** locale file in the same position (keep keys sorted alphabetically within objects).
3. Translate naturally (see tone rules in `.github/instructions/i18n.instructions.md`); keep placeholders `{{x}}` identical.
4. Plurals: `key_one` / `key_other` (plus `_few`/`_many` where the language needs them; i18next applies CLDR rules).
5. Use in code: `const { t } = useTranslation('settings'); t('profile.title')`.
6. Run `npm run i18n:check` – fails on missing/extra keys or mismatched placeholders.

## Renaming keys

Search usages (`t('old.key'`, `i18nKey="old.key"`) and rename in all locales in the same change.

## Server-side texts

E-mail and push texts rendered on the server live in their own locale folder (add it to `i18n.dirs`
so the check script validates it too).
