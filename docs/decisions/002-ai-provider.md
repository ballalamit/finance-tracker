# ADR-002: AI Provider Strategy

**Date:** 2026-05-27
**Status:** Accepted
**Deciders:** Amit Ballal

## Context

Need AI to extract transactions from PDF text and categorize them. Must be free/cheap for MVP, reliable, and swappable.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| OpenAI GPT-4o-mini | Best accuracy, fast | Paid only (~₹1-2/statement) |
| Google Gemini (free tier) | Free, good quality, 1K req/day | 503 during peak hours |
| Groq (free tier) | Very fast, free | Low token limits (12K TPM) |
| Local model (Ollama) | Free, private, no limits | Requires GPU, lower accuracy |
| Multi-provider with fallback | Best reliability | More complex code |

## Decision

**Multi-provider: Gemini (primary) + Groq (fallback)** with abstraction layer for future providers.

## Rationale

1. **Zero cost** — Both have free tiers sufficient for personal use
2. **Reliability** — If Gemini is down (503), Groq handles it
3. **Abstraction** — `ai/gemini.service.ts` wraps all AI; can add OpenAI/Claude later
4. **Token optimization** — Pre-process text to reduce 60-70% before sending to AI

## Consequences

- Gemini free tier has peak-hour 503s (acceptable for personal use)
- Groq has 12K TPM limit (solved by text pre-processing)
- Will migrate to paid tier or fine-tuned model in Phase 3
- AI insights are on-demand (button) to save tokens
