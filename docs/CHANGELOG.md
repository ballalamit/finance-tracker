# Changelog

All notable changes to this project will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/).

---

## [1.0.0] — 2026-05-27

### Added
- JWT authentication (register, login, profile)
- PDF statement upload with drag-and-drop wizard UI
- Password-protected PDF support (pdfjs-dist)
- AI transaction extraction (Google Gemini 2.5 Flash)
- Groq Llama 3.3 70B as AI fallback provider
- Auto-retry with model fallback on 503/429 errors
- Text pre-processing to reduce AI token usage by 60-70%
- Auto-categorization (14 categories)
- Duplicate transaction detection (MD5 hash)
- Dashboard with pie charts, bar charts, stat cards
- Monthly spending trends
- Account-wise and category-wise breakdown
- AI-generated spending insights (on-demand, button-triggered)
- Transaction search, filter, pagination
- CSV export
- Inline category editing
- Date range validation
- Budget alerts (warns at 80%+ of limit)
- Dark/light mode toggle
- Responsive mobile design with hamburger sidebar
- Toast notification system
- Zod form validation on auth pages
- In-memory API caching (2 min TTL)
- Settings page (categories, accounts, theme)
- Delete confirmation dialogs
- 6 default accounts (ICICI, SBI, HSBC, SC, ICICI UPI CC, PhonePe)
- 14 default spending categories

### Technical
- TypeScript (strict mode) on both client and server
- React 18 + Vite + Tailwind CSS + shadcn/ui components
- Redux Toolkit + RTK Query for state/API management
- Express + Mongoose + service layer architecture
- Lazy-loaded routes with Suspense
- Framer Motion animations
- Winston structured logging
- Helmet + rate limiting security
- API versioning (/api/v1)
