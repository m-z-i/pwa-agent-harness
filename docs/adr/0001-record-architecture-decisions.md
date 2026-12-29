# ADR-0001 – Record architecture decisions

- **Status:** Accepted
- **Date:** YYYY-MM-DD

## Context

The project is developed largely by AI agents with human review. Decisions must be explicit and
discoverable so agents do not re-litigate or silently contradict them.

## Decision

Use lightweight ADRs (Michael Nygard format) in `docs/adr/NNNN-title.md`, created from
`docs/templates/adr-template.md`. ADRs are immutable once accepted; changes are made by a new ADR
that supersedes the old one.

## Consequences

- Agents must read relevant ADRs before proposing architecture changes (see `AGENTS.md`).
- The **architect** agent writes ADRs; the **reviewer** agent flags code that contradicts an ADR.

## Index

| ADR                                           | Title                         | Status   |
| --------------------------------------------- | ----------------------------- | -------- |
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
