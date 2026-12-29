# Requirements

Living requirements set for this PWA. Agents and humans extend it with the templates in
[../templates/](../templates/); architecture decisions are recorded in [../adr/](../adr/).

## Document map

| #   | Document                                            | Content                                    |
| --- | --------------------------------------------------- | ------------------------------------------ |
| 01  | [Vision & scope](01-vision-scope.md)                | Goals, non-goals, users, success metrics   |
| 02  | [Functional requirements](02-functional/)           | FR-\* per area, with acceptance criteria   |
| 03  | [Non-functional requirements](03-non-functional.md) | NFR-\* (security, a11y, performance, cost) |
| 04  | [Business rules](04-business-rules.md)              | BR-\* rule values                          |
| 05  | [UI/UX guidelines](05-ui-ux-guidelines.md)          | Design principles, tokens, layout          |
| 06  | [Open questions](06-open-questions.md)              | Decisions pending from the owner           |
| 07  | [Roadmap](07-roadmap.md)                            | MVP / v1 / later                           |
| 08  | [Glossary](08-glossary.md)                          | Shared vocabulary                          |

Add further documents (data model, privacy, notifications, backup) with the next free number.

## ID scheme

| Prefix           | Meaning                      | Example       |
| ---------------- | ---------------------------- | ------------- |
| `FR-<AREA>-NNN`  | Functional requirement       | `FR-AUTH-003` |
| `NFR-<AREA>-NNN` | Non-functional requirement   | `NFR-SEC-002` |
| `BR-NNN`         | Business rule                | `BR-010`      |
| `ADR-NNNN`       | Architecture decision record | `ADR-0002`    |
| `OQ-NNN`         | Open question                | `OQ-004`      |

Areas are short upper-case codes defined per project in [02-functional/README.md](02-functional/README.md).

Rules:

- IDs are **never reused or renumbered**. Deprecated items keep their ID with status `Deprecated`.
- New items get the next free number in their area.
- Code, tests and pull requests reference IDs (e.g. test name `[FR-AUTH-003] rejects expired link`).
  `npm run trace` reports which requirements have tests.

## Status values

| Status        | Meaning                                            |
| ------------- | -------------------------------------------------- |
| `Draft`       | Being written, not yet reviewed                    |
| `Proposed`    | Suggested default, **awaiting owner confirmation** |
| `Approved`    | Confirmed by the owner, ready for implementation   |
| `Implemented` | Implemented and covered by tests                   |
| `Deprecated`  | No longer valid (kept for traceability)            |

## Priority (MoSCoW)

`Must` · `Should` · `Could` · `Won't (this time)`

## How to extend

1. Copy [../templates/requirement-template.md](../templates/requirement-template.md) into the matching file.
2. Assign the next free ID, set status `Draft`, write Given/When/Then acceptance criteria.
3. If the requirement implies an architectural choice, add an ADR (template in `../templates/`).
4. Add unresolved points to [06-open-questions.md](06-open-questions.md).
5. Or use the `/add-requirement` workflow or the **requirements-analyst** agent.
