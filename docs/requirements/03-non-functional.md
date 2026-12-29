# 03 – Non-functional requirements

| ID            | Area            | Requirement                                                           | Priority | Status   |
| ------------- | --------------- | --------------------------------------------------------------------- | -------- | -------- |
| NFR-SEC-001   | Security        | OWASP Top 10 mitigations; authorisation enforced server-side          | Must     | Proposed |
| NFR-SEC-002   | Security        | No secrets, personal data or dumps in the repository                  | Must     | Proposed |
| NFR-A11Y-001  | Accessibility   | WCAG 2.2 AA; 44 px touch targets; keyboard operable                   | Must     | Proposed |
| NFR-I18N-001  | i18n            | Every UI text exists in all configured locales (`npm run i18n:check`) | Must     | Proposed |
| NFR-PERF-001  | Performance     | <budget, e.g. LCP < 2.5 s on mid-range phone>                         | Should   | Proposed |
| NFR-COST-001  | Cost            | <hosting budget, e.g. free tiers only>                                | Must     | Proposed |
| NFR-MAINT-001 | Maintainability | AI harness works with Copilot and Claude Code; `npm run check` green  | Must     | Proposed |
