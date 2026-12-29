---
description: 'Security review of current changes or a path: OWASP Top 10, authorisation, secrets, privacy.'
argument-hint: "Optional path or 'staged changes'"
agent: reviewer
---

Perform a focused **security review** of ${input:scope:the current uncommitted changes (git diff)}.

Check in particular:

- Authorisation enforced server-side; deny-by-default; admin-only operations enforced on the server.
- Supabase (if used): RLS enabled with correct policies on every table; `SECURITY DEFINER` functions
  have `set search_path = ''`, authorisation checks, input validation and are revoked from `anon`.
- Injection (SQL via dynamic `execute`, XSS via `dangerouslySetInnerHTML`, header injection in e-mails).
- Broken access control: acting on other users' data through APIs or functions.
- Secrets, real e-mails, personal data, dumps or `.env` files in the diff.
- PII or precise location in logs, analytics or push payloads.
- CSP / security headers not weakened; CORS restricted.
- Dependency risks (`npm audit --omit=dev`).

Output a findings table (severity · location · issue · fix) and a verdict.
