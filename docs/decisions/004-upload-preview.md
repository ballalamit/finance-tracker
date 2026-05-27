# ADR-004: Upload Preview Before Save

**Date:** 2026-05-28
**Status:** Accepted
**Deciders:** Amit Ballal

## Context

AI extraction from PDFs can produce errors — wrong amounts, hallucinated transactions, incorrect dates. Once saved to DB, bad data corrupts analytics and is hard to identify/remove.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Save immediately, let user delete later | Faster UX | Bad data enters system, hard to undo |
| Preview before save | User verifies, no bad data | Extra step, slightly longer flow |
| Auto-save + confidence score | Fast, flagged items reviewable | Complex, still saves bad data |

## Decision

**Preview before save** — Split upload into two API calls:
1. `POST /uploads/parse` — Extract + AI parse + validate → returns preview
2. `POST /uploads/confirm` — User confirms selected transactions → saves to DB

## Rationale

1. **Data integrity** — No bad data enters the system
2. **User trust** — User sees exactly what will be saved
3. **Validation layer** — Catches future dates, zero amounts, missing merchants
4. **Deduplication** — Shows duplicates as "skipped" before saving
5. **Category editing** — User can fix AI categorization before commit
6. **Token savings** — File hash cache prevents re-parsing same PDF

## Consequences

- Upload flow is one step longer (preview step)
- Need to handle state between parse and confirm (cache)
- Better data quality long-term
- Users trust the system more
