---
description: 'Subscription-agnostic AI harness conventions. Apply when changing agents, instructions, prompts, skills, hooks, MCP configuration or harness tooling.'
applyTo: 'AGENTS.md,CLAUDE.md,harness.config.json,.github/agents/**,.github/instructions/**,.github/prompts/**,.github/hooks/**,.claude/**,.mcp.json,scripts/harness*,scripts/hooks/**,scripts/mcp-*.mjs'
---

# Harness portability

- Support Copilot in VS Code/CLI and Claude Code in VS Code/CLI with independent subscriptions.
- Author shared content once; generate Claude rules/agents and shared workflow skills with
  `npm run harness:generate`. Never manually edit generated files.
- Project-specific settings live in `harness.config.json`; engine scripts stay project-neutral.
- Use portable shared skill metadata. Keep client-specific metadata, arguments and capability
  mappings in the generator, with tests. Do not pin models or add API credential requirements.
- Preserve role restrictions, approval boundaries and security decisions in both clients.
- Both clients discover `.claude/settings.json`: maintain exactly one repository hook source.
  Hook responses must satisfy both clients' documented contracts, not merely parse as JSON.
- MCP uses root `.mcp.json`, local environment configuration and separate client authentication.
  Database MCP servers are dev-only/read-only; credentials and production references are never committed.
- New content must pass `npm run harness:check`, focused tests, and the README contributor checklist.
  Reject unsupported metadata and unmapped tools instead of silently dropping them.
