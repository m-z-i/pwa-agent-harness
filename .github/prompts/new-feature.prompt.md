---
description: 'Implement a feature end-to-end from requirement IDs: plan, data, server, UI, i18n, tests, docs.'
argument-hint: 'Requirement IDs, e.g. FR-AUTH-002 FR-AUTH-004'
agent: implementer
---

Implement the feature for requirement(s): **${input:requirements:FR-XXX-NNN}**.

1. Read [AGENTS.md](../../AGENTS.md), the requirement(s) in [docs/requirements](../../docs/requirements/README.md),
   related business rules and ADRs. List any ambiguity and stop to ask if it changes behaviour.
2. Write a short plan (todo list) covering: data model and authorisation, server functions, UI slice
   under `src/features/`, i18n keys (all locales), tests – each tagged with the requirement ID.
3. Implement test-first, smallest vertical slice first.
4. Run `npm run check`; run the database suites when the schema changed (report clearly if Docker is unavailable).
5. Update requirement status to `Implemented` only when tests cover all acceptance criteria.
6. Summarise changes, commands run with results, and follow-ups.
