# Architecture Overview

## Current State (Phase 1 — Monolith)

```
Client (React SPA)          Server (Express)           Database
┌─────────────────┐        ┌─────────────────┐       ┌──────────┐
│ Vite + React 18 │──API──▶│ Express + TS    │──────▶│ MongoDB  │
│ Redux Toolkit   │        │ JWT Auth        │       │ Atlas    │
│ RTK Query       │        │ Service Layer   │       └──────────┘
│ Tailwind/shadcn │        │ AI Service      │
│ Recharts        │        │ PDF Parser      │       ┌──────────┐
└─────────────────┘        └────────┬────────┘       │ Gemini   │
                                    │                 │ Groq     │
                                    └────────────────▶│ (AI APIs)│
                                                      └──────────┘
```

## Directory Structure

```
finance-tracker/
├── client/                 # React frontend
│   └── src/
│       ├── components/     # Reusable UI (shadcn-style)
│       ├── features/       # Redux slices
│       ├── pages/          # Route pages
│       ├── services/       # RTK Query API
│       ├── store/          # Redux store
│       ├── layouts/        # App shell
│       ├── routes/         # Router config
│       ├── lib/            # Utilities
│       └── styles/         # Global CSS
├── server/                 # Express backend
│   └── src/
│       ├── ai/             # AI provider abstraction
│       ├── config/         # App config + DB connection
│       ├── controllers/    # Thin route handlers
│       ├── middlewares/    # Auth, error, upload
│       ├── models/         # Mongoose schemas
│       ├── routes/         # API route definitions
│       ├── services/       # Business logic
│       ├── types/          # Type declarations
│       └── utils/          # Logger, cache, helpers
└── docs/                   # Documentation
```

## Key Design Decisions

1. **Service Layer Pattern** — Controllers are thin; business logic lives in services
2. **AI Abstraction** — `ai/gemini.service.ts` wraps all AI calls; swappable providers
3. **PDF Pre-processing** — `textCleaner.ts` reduces token usage by 60-70% before AI
4. **Deduplication** — MD5 hash of (date + amount + merchant + account) prevents duplicates
5. **In-memory Cache** — Dashboard stats cached 2 min, invalidated on new uploads

## API Design

- Base URL: `/api/v1`
- Auth: Bearer JWT token in Authorization header
- Response format: `{ success: boolean, data?: any, message?: string }`
- Error format: `{ success: false, message: string }`

## Data Flow: PDF Upload

```
User uploads PDF
    → Multer (memory storage, 10MB limit)
    → pdfjs-dist extracts text (with password if needed)
    → textCleaner strips junk (60-70% reduction)
    → AI service parses transactions (Gemini → Groq fallback)
    → Dedup check (hash-based)
    → Save to MongoDB
    → Invalidate dashboard cache
    → Return count to user
```
