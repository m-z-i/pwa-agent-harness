---
description: 'Testing conventions for Vitest unit/component tests and Playwright e2e tests, including requirement-ID naming, MSW, axe and viewport matrix. Use when writing or editing tests.'
applyTo: '**/*.{test,spec}.{ts,tsx,mjs}'
---

# Testing conventions

## Naming & traceability

- Test titles start with the requirement ID: `it('[FR-AUTH-002] rejects an expired sign-in link', …)`.
  `npm run trace` scans for these IDs to report coverage of requirements.
- One behaviour per test; Arrange–Act–Assert.

## Unit & component (Vitest + Testing Library)

- Files next to the code: `model.test.ts`, `ProfileCard.test.tsx`.
- Query by role/label/text (`getByRole('button', { name: … })`), never by class or test id unless unavoidable.
- Use `userEvent` (not `fireEvent`).
- Network: mock HTTP with MSW handlers in `src/test/msw/`; do not mock client library internals.
- Render with a shared `renderWithProviders()` helper (QueryClient, i18n initialised in English).
- Time: `vi.useFakeTimers()` + `vi.setSystemTime()`; fix the time zone in the Vitest config.
- Pure logic in `model.ts` should reach ≥ 80 % coverage.

## E2E (Playwright)

- Specs in `e2e/*.spec.ts`; run on desktop and mobile projects (e.g. Desktop Chrome, Pixel 7, iPhone 14, iPad).
- Each page-level spec includes an axe scan (`@axe-core/playwright`) – no serious/critical violations.
- Use role-based locators and web-first assertions (`await expect(locator).toBeVisible()`); no fixed `waitForTimeout`.
- Geolocation (if used): `context.grantPermissions(['geolocation'])` + `context.setGeolocation(…)` with fake coordinates.

## Database (pgTAP)

- See the database instructions (`.github/instructions/database.instructions.md`) when the Supabase module is enabled.

## Never

- Never skip/`only` tests in committed code. Never weaken an assertion to make a test pass – fix the code or ask.
