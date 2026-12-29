# AGENTS.md – {{PROJECT_NAME}}

Instructions for AI coding agents (GitHub Copilot, Claude Code, …) working in this repository.
Read this file fully before making changes.

## Project in one paragraph

{{PROJECT_SUMMARY}}

## Source of truth

| What                         | Where                                                                            |
| ---------------------------- | -------------------------------------------------------------------------------- |
| Requirements (FR/NFR/BR IDs) | [docs/requirements/](docs/requirements/README.md)                                |
| Architecture decisions       | [docs/adr/](docs/adr/0001-record-architecture-decisions.md)                      |
| Open questions               | [docs/requirements/06-open-questions.md](docs/requirements/06-open-questions.md) |
| Harness settings             | [harness.config.json](harness.config.json)                                       |

<!-- module:supabase -->

The database schema's source of truth is `supabase/migrations/*.sql`.

<!-- /module:supabase -->

If a request conflicts with a requirement or ADR, **stop and point out the conflict** instead of
silently deviating. Do not invent business-rule values – use `04-business-rules.md` or ask.

## Tech stack

Default stack of the kit; record deviations in an ADR and update this section.

<!-- module:react -->

React · TypeScript strict · Vite · Tailwind CSS · shadcn/ui (Radix) · TanStack Router & Query ·
react-hook-form + zod · vite-plugin-pwa (injectManifest) · Vitest + Testing Library + MSW ·
Playwright + axe · npm.

<!-- /module:react -->
<!-- module:i18n -->

i18next; locales are listed in `harness.config.json` (`i18n.locales`, default `i18n.default`).

<!-- /module:i18n -->
<!-- module:supabase -->

Supabase (Postgres, Auth, RLS, Edge Functions/Deno, pg_cron) · pgTAP.

<!-- /module:supabase -->

## Commands

| Task                         | Command                                                         |
| ---------------------------- | --------------------------------------------------------------- |
| Install                      | `npm ci`                                                        |
| Lint / fix                   | `npm run lint` / `npm run lint:fix`                             |
| Format                       | `npm run format`                                                |
| Unit tests                   | `npm test` (single file: `npx vitest run path/to/file.test.ts`) |
| Requirement trace            | `npm run trace`                                                 |
| Generate / check AI adapters | `npm run harness:generate` / `npm run harness:check`            |
| Fast local quality gate      | `npm run check`                                                 |

<!-- module:i18n -->

- i18n key check: `npm run i18n:check`

<!-- /module:i18n -->
<!-- module:supabase -->

- Local Supabase (Docker): `npm run db:start` / `npm run db:stop`; apply migrations + seed: `npm run db:reset`
- DB tests (pgTAP, Docker): `npm run test:db`; without Docker: `npm run test:db:lite` (PGlite + stubs)
- Regenerate DB types: `npm run db:types` (needs local Supabase)

<!-- /module:supabase -->

## Repository layout

```
docs/                 requirements, ADRs, templates
scripts/              harness engine, hooks, i18n check, trace
.github/              agents, prompts, instructions (authored sources), workflows
.claude/              generated adapters + shared skills + hook settings
src/                  app code; feature slices in src/features/<name>/ (react module)
supabase/             migrations, tests, functions, seed.sql (supabase module)
e2e/                  Playwright specs (react module)
```

## Non-negotiable rules

1. **Security first (OWASP Top 10).** The client is untrusted; authorisation and business rules are
   enforced server-side.

<!-- module:supabase -->

2. **RLS on every table.** A new table without `enable row level security` and policies is a bug.
   Writes with business rules go through `SECURITY DEFINER` functions with `set search_path = ''`.

<!-- /module:supabase -->

3. **Public-repo hygiene:** never commit secrets, `.env*` files (except `.env.example`), real e-mail
   addresses or personal data, precise private locations, or database dumps.
4. **Privacy by design:** store the minimum personal data; never log tokens, e-mails or raw location.

<!-- module:i18n -->

5. **No hard-coded UI strings.** Every user-visible text goes through `t()` and must exist in all
   configured locales (`npm run i18n:check`).

<!-- /module:i18n -->
<!-- module:supabase -->

6. **Migrations are append-only.** Never edit a merged migration; add a new one. Regenerate types after schema changes.

<!-- /module:supabase -->

7. **Accessibility:** semantic HTML, labels, focus management, 44 px touch targets, no colour-only status.
8. **Cost budget:** do not add paid services or features that break the hosting budget recorded in
   the requirements/ADRs.
9. **Never** run destructive commands against remote environments (`git push --force`, remote
   database push/reset). Production changes go through CI workflows.

## Definition of done

- [ ] Change traces to requirement IDs (commit/PR body lists `FR-…`/`NFR-…`/`BR-…`).
- [ ] Tests added/updated; test names include the requirement ID, e.g. `it('[FR-AUTH-002] rejects expired link', …)`.
- [ ] `npm run check` passes.
- [ ] UI changes: work at 360 px and 1280 px, keyboard accessible, all locales.
- [ ] Docs updated when behaviour or decisions change (requirement status, ADR, open questions).
- [ ] Harness changes work with both Copilot and Claude Code; generated adapters are current.

<!-- module:supabase -->

- [ ] DB changes: migration + pgTAP test + `npm run db:types`; RLS policies reviewed.

<!-- /module:supabase -->

## Conventions

- **Commits:** Conventional Commits (`feat(auth): … [FR-AUTH-002]`), enforced by commitlint; scopes
  in `harness.config.json` (`commitScopes`).
- **Naming:** `PascalCase` components, `camelCase` functions, `kebab-case` file names except
  components. SQL: `snake_case`, plural table names.
- **Imports:** use the `@/` alias for `src/`.
- **Dates:** store/transmit ISO timestamps with time zone; display with `Intl.DateTimeFormat` in the
  project time zone.

<!-- module:react -->

- **Data fetching:** TanStack Query with query keys from `src/features/<name>/api.ts`; never call the
  backend directly inside components.

<!-- /module:react -->
<!-- module:supabase -->

- **Errors from RPC:** raise SQLSTATE codes `<PREFIX>01…<PREFIX>99` (prefix: `supabase.errorPrefix` in
  `harness.config.json`) and map them to i18n keys `errors.<code>`.

<!-- /module:supabase -->

## Agent workflow

Custom agents are authored in `.github/agents/`: **requirements-analyst → architect → implementer →
test-engineer → reviewer** (with Copilot handoffs), plus **ux-reviewer** for visual/a11y checks.
Claude agents in `.claude/agents/` are generated from the same definitions.
Reusable workflows are authored in `.github/prompts/` (`/new-feature`, `/add-requirement`, …);
generated workflow skills and shared domain skills live in `.claude/skills/`, discovered by both
clients. Scoped rules in `.github/instructions/` generate Claude rules in `.claude/rules/`.
Both clients use the single hook configuration in `.claude/settings.json` and shared scripts in
`scripts/hooks/`. MCP servers are configured in the portable root `.mcp.json`.

### Adding harness content

- ALL new harness content must support both Copilot and Claude Code, independently authenticated
  with the developer's own subscription. Never require API billing or a particular model.
- Author instructions, agent roles and workflows once in the locations above. Keep client-specific
  metadata and argument conversion in `scripts/harness.mjs`; never edit generated adapters.
- Shared skills use portable metadata and instructions. Do not embed client-specific variables,
  dynamic shell injection, tool IDs or permission bypasses; extend and test adapters when necessary.
- Preserve equivalent role boundaries, approval steps and security safeguards across clients.
- Run `npm run harness:generate`, `npm run harness:check` and focused tests after adding content.

## Environment notes

- npm scripts must not rely on `&&`, pipes or `>` redirection (some machines use PowerShell 5.1 as
  npm `script-shell`). Use `run-s` (npm-run-all2) or a Node script in `scripts/`.
- Workspace hooks require a trusted workspace and enabled client hook support. Commands containing
  force-push, `--no-verify`, remote database push/reset or `.env` reads are denied or require
  confirmation. Instructions alone do not enforce safety.
- Never claim a suite passed when it did not run; say what could not run (e.g. missing Docker or
  browsers) and that CI will run it.

<!-- module:supabase -->

- Docker is needed for `supabase start`, `npm run test:db`, `npm run db:types`. Without Docker run
  `npm run test:db:lite`. Use the Supabase MCP server only against a **dev** project (read-only).

<!-- /module:supabase -->
