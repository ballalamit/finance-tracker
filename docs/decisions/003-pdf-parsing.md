# ADR-003: PDF Parsing Approach

**Date:** 2026-05-27
**Status:** Accepted
**Deciders:** Amit Ballal

## Context

Users upload bank/CC/UPI PDF statements. Need to extract transaction data. PDFs may be password-protected. Indian bank formats vary significantly.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| Custom regex per bank | Fast, no AI cost | Breaks on format changes, high maintenance |
| pdf-parse + AI | Simple extraction | No password support |
| pdfjs-dist + AI | Password support, Mozilla-backed | Larger dependency |
| Tabula (Java) | Great for tables | Requires Java runtime |
| OCR (Tesseract) | Handles image PDFs | Slow, complex, overkill |

## Decision

**pdfjs-dist for text extraction + AI for parsing** — Let AI handle format variations.

## Rationale

1. **Password support** — pdfjs-dist natively handles encrypted PDFs
2. **Format agnostic** — AI adapts to any bank format without custom code
3. **No maintenance** — When banks change formats, AI still works
4. **Text pre-processing** — `textCleaner.ts` filters junk before AI, reducing tokens

## Implementation

```
PDF → pdfjs-dist (extract text + handle password)
    → textCleaner (remove headers/footers/disclaimers)
    → AI (extract structured transactions)
    → Validation + dedup
    → MongoDB
```

## Consequences

- Image-based PDFs won't work (need OCR in future — Phase 3)
- AI cost per upload (~0 with free tier, ~₹1-2 with paid)
- Processing time: 15-30 seconds (acceptable for batch upload)
