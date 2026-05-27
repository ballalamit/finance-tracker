# ADR-001: Technology Stack Selection

**Date:** 2026-05-27
**Status:** Accepted
**Deciders:** Amit Ballal

## Context

Need to choose a tech stack for a personal finance tracker that will scale from personal use to enterprise SaaS over 24 months.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| MERN (Mongo/Express/React/Node) | Fast to build, JS everywhere, flexible schema | Monolith scaling limits |
| Next.js + tRPC + Prisma | Type-safe, SSR, modern | Tighter coupling, PostgreSQL needed early |
| Django + React | Mature, batteries-included | Two languages, slower iteration |
| Go + React | Performance, simple deployment | Slower development speed |

## Decision

**MERN stack with TypeScript** — React + Vite (frontend), Express + Mongoose (backend), MongoDB Atlas (database).

## Rationale

1. **Speed to MVP** — JavaScript everywhere, fastest path to working product
2. **Flexible schema** — MongoDB handles evolving transaction schemas without migrations
3. **TypeScript** — Type safety without switching languages
4. **Scalability path** — Can extract microservices later (NestJS), add PostgreSQL for relational data
5. **Ecosystem** — Largest package ecosystem, easy to hire for

## Consequences

- Will need to add Redis for caching at scale (Phase 3)
- May need PostgreSQL for relational data (budgets, families) in Phase 4
- Monolith is fine until ~10K users, then extract services
