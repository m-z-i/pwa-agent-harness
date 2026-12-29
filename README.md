# pwa-agent-harness

A generic, subscription-agnostic **AI agent harness for Progressive Web App projects**. One set of
authored rules, roles, workflows, skills, hooks and MCP servers that works with both
**GitHub Copilot** and **Claude Code** (VS Code or CLI), each with the developer's own subscription.
No AI API key, no pinned model, no shared credentials.

## What you get

| Piece                | Authored in                                    | Used by                                                               |
| -------------------- | ---------------------------------------------- | --------------------------------------------------------------------- |
| Always-on rules      | [AGENTS.md](AGENTS.md)                         | Copilot directly; [CLAUDE.md](CLAUDE.md) imports it for Claude        |
| Scoped rules (7)     | [.github/instructions/](.github/instructions/) | Copilot; generated Claude `paths` rules in `.claude/rules/`           |
| Specialist roles (6) | [.github/agents/](.github/agents/)             | Copilot; generated Claude agents in `.claude/agents/`                 |
| Workflows (8)        | [.github/prompts/](.github/prompts/)           | Copilot prompt files; generated workflow skills in `.claude/skills/`  |
| Domain skills (4)    | [.claude/skills/](.claude/skills/)             | Both clients (one shared copy)                                        |
| Hooks (3)            | [.claude/settings.json](.claude/settings.json) | Both clients: guard, format-on-edit, stop quality gate                |
| MCP servers          | [.mcp.json](.mcp.json)                         | Playwright (isolated), Context7, read-only dev Supabase               |
| Requirements & ADRs  | [docs/](docs/requirements/README.md)           | FR/NFR/BR ID scheme, templates, `npm run trace` for test coverage     |
| Project settings     | [harness.config.json](harness.config.json)     | Modules, locales, commit scopes, error-code prefix, extra guard rules |

**Roles:** requirements-analyst → architect → implementer → test-engineer → reviewer, plus
ux-reviewer. Handoffs always wait for user approval.

**Workflows:** `/new-feature`, `/add-requirement`, `/write-adr`, `/security-review`,
`/release-checklist`, `/ui-review`, `/add-translation`, `/db-migration`.

**Hooks:** the guard denies force-push, `--no-verify`, remote database push/reset and reading
`.env`/key files, and asks before `git push`, recursive deletes, `DROP` and history-destroying git
commands. It fails closed on malformed input. Format-on-edit runs Prettier/ESLint on edited files; the
stop gate runs TypeScript and ESLint on changed `.ts(x)` files before an agent finishes.

## Modules

| Module     | Adds                                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| `core`     | All roles except ux-reviewer, core workflows, harness/docs/testing rules, hooks, trace, Context7 MCP      |
| `react`    | React/Vite/Tailwind/shadcn/TanStack frontend rules, ux-reviewer + `/ui-review`, Playwright skill + MCP    |
| `i18n`     | Locale rules, `/add-translation`, translation skill, `npm run i18n:check` for the configured locales      |
| `supabase` | Migration/RLS/Edge Function rules, `/db-migration`, RLS skill with SQL templates, pgTAP (Docker + PGlite) |
| `push`     | Web Push / service worker skill (requires `supabase`)                                                     |

Shared Markdown files contain module blocks (HTML comments naming the module) around module-specific
text. `harness:init` removes the files, blocks, npm scripts, dependencies and MCP servers of disabled
modules; `harness:check` fails if any of them reappear.

## Use it for a new project

1. Create a repository from this one (on GitHub: **Use this template**, or
   `gh repo create my-app --template <owner>/pwa-agent-harness --private --clone`).
2. Personalise it (all options are optional; unspecified ones keep the current value):
   ```bash
   npm install
   npm run harness:init -- --name "My App" --summary "One paragraph about the app" \
     --modules core,react,i18n,supabase,push --locales en,de,fr --default-locale en \
     --scopes auth,ui,db,pwa --error-prefix APP
   npm install            # sync the lock file after removed dependencies
   npm run check
   ```
   Use `--dry-run` first to see what would change.
3. Scaffold the app (e.g. Vite React TypeScript) into the same repository, then merge the app's
   `package.json` scripts/dependencies with the harness ones and extend [eslint.config.js](eslint.config.js)
   for TypeScript/React. Keep `harness:*`, `trace`, `check` and the hook scripts.
4. Fill in [docs/requirements/](docs/requirements/README.md) (vision, NFR budgets, UI guidelines) and
   record the stack in ADRs. Agents rely on these files.

## Add it to an existing project

Copy `AGENTS.md`, `CLAUDE.md`, `harness.config.json`, `.mcp.json`, `.claude/`, `.github/agents`,
`.github/instructions`, `.github/prompts`, `scripts/` and `docs/templates` (plus `docs/requirements`
if you have none), merge `package.json` scripts and devDependencies, then run `harness:init`.

## Developer setup (each developer)

1. `npm ci`. Use current VS Code with the GitHub Copilot or Claude Code extension, or the native
   `copilot`/`claude` CLI, signed in with your own subscription.
2. Trust the repository and enable workspace hooks per your client/organisation policy.
3. Supabase module: set `SUPABASE_DEV_PROJECT_REF` to a **dev** project in the environment that
   launches the client (restart VS Code from that environment). Never use a production reference.
4. Approve and authenticate MCP servers separately in each client.
5. Run `npm run harness:check` and start a fresh agent session.

## Commands

| Task                        | Command                                              |
| --------------------------- | ---------------------------------------------------- |
| Personalise / prune modules | `npm run harness:init -- …`                          |
| Generate / check adapters   | `npm run harness:generate` / `npm run harness:check` |
| Requirement coverage        | `npm run trace` (`-- --strict` in CI)                |
| Locale completeness         | `npm run i18n:check`                                 |
| DB tests without Docker     | `npm run test:db:lite`                               |
| Full local gate             | `npm run check`                                      |

## Customising

- **Project rules:** edit `AGENTS.md`; add scoped rules as `.github/instructions/<name>.instructions.md`
  (frontmatter `description`, `applyTo`).
- **Roles / workflows:** add `.github/agents/<name>.agent.md` or `.github/prompts/<name>.prompt.md`,
  then `npm run harness:generate`. Tools are capability names (`read, search, edit, execute, todo,
agent, web, playwright/*`) mapped per client by [scripts/harness.mjs](scripts/harness.mjs).
- **Domain skills:** add `.claude/skills/<name>/SKILL.md` (portable `name`, `description`,
  optional `argument-hint`) for app-specific knowledge such as business-rule engines.
- **Guard rules:** add `{ "pattern": "…", "decision": "deny|ask", "reason": "…" }` to
  `guard.rules` in `harness.config.json`; built-in rules always apply.

## Contributor checklist

- [ ] Author content once in the source locations; never hand-edit generated adapters.
- [ ] Keep content generic in this kit; app-specific knowledge belongs in the project using it.
- [ ] No provider model IDs, API billing requirements, client-only variables, dynamic shell
      injection or permission bypasses in shared content.
- [ ] Preserve role restrictions, approval boundaries and safeguards in both clients.
- [ ] Run `npm run harness:generate`, `npm run check` and record exact results.
- [ ] Smoke-test changed runtime integrations in both clients, or state what remains unverified.

Hooks and instructions are defense in depth, not a complete security boundary: disabled hooks,
organisation policies, timeouts and unattended permission modes change behaviour. Do not disable
client permission controls.

Format references: [Copilot customizations](https://docs.github.com/en/copilot/reference/customization-cheat-sheet),
[Copilot hooks](https://docs.github.com/en/copilot/reference/hooks-reference),
[Claude memory/rules](https://code.claude.com/docs/en/memory),
[Claude agents](https://code.claude.com/docs/en/sub-agents),
[Claude skills](https://code.claude.com/docs/en/skills).

## License

[MIT](LICENSE)
