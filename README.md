# 💰 AI Finance Tracker

Production-grade AI-powered personal finance tracker. Upload bank/credit card/UPI PDF statements and get automatic transaction extraction, categorization, and spending analytics.

## Tech Stack

**Frontend:** React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Redux Toolkit, RTK Query, Recharts, Framer Motion

**Backend:** Node.js, Express, TypeScript, MongoDB, Mongoose, JWT Auth, Google Gemini AI, pdf-parse

## Features

- 🔐 JWT Authentication (Register/Login)
- 📄 PDF Statement Upload (drag & drop)
- 🤖 AI-powered transaction extraction (Google Gemini)
- 🏷️ Auto-categorization (Food, Groceries, Shopping, etc.)
- 📊 Dashboard with spending charts
- 📈 Analytics (category breakdown, monthly trends, account comparison)
- 🔍 Transaction search, filter, pagination
- 📥 CSV export
- 🌙 Dark/Light mode
- 🏦 Multi-account support (ICICI, SBI, HSBC, SC, PhonePe)
- 🔄 Duplicate detection
- 💡 AI-generated spending insights
- 📱 Responsive design

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier)
- Google Gemini API key (free)

### Setup

```bash
# 1. Install dependencies
cd finance-tracker
npm install
cd server && npm install
cd ../client && npm install
cd ..

# 2. Configure environment
# Edit server/.env with your credentials:
#   MONGODB_URI=your_atlas_connection_string
#   GEMINI_API_KEY=your_gemini_key

# 3. Run both servers
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

### Usage

1. Register a new account
2. Go to **Upload** page
3. Select your bank account
4. Drop your PDF statement
5. AI parses and categorizes all transactions
6. View spending on **Dashboard** and **Analytics**

## Project Structure

```
finance-tracker/
├── server/
│   └── src/
│       ├── config/          # App config, DB connection
│       ├── models/          # MongoDB schemas
│       ├── controllers/     # Route handlers
│       ├── services/        # Business logic
│       ├── ai/              # Gemini AI service (swappable)
│       ├── middlewares/     # Auth, error handler, upload
│       ├── routes/          # API routes
│       └── utils/           # Logger, AppError, constants
├── client/
│   └── src/
│       ├── components/      # UI components (shadcn-style)
│       ├── features/        # Redux slices
│       ├── pages/           # Route pages
│       ├── services/        # RTK Query API
│       ├── store/           # Redux store
│       ├── layouts/         # App layout
│       ├── routes/          # Router config
│       └── styles/          # Global CSS
└── package.json             # Root scripts
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/register | Register |
| POST | /api/v1/auth/login | Login |
| GET | /api/v1/auth/profile | Get profile |
| POST | /api/v1/uploads | Upload PDF |
| GET | /api/v1/uploads | Upload history |
| GET | /api/v1/transactions | List transactions |
| PATCH | /api/v1/transactions/:id/category | Update category |
| GET | /api/v1/dashboard/stats | Dashboard data |
| GET | /api/v1/dashboard/insights | AI insights |
| GET | /api/v1/accounts | List accounts |
| GET | /api/v1/categories | List categories |
| POST | /api/v1/budgets | Set budget |

## Supported Statements

- ICICI Bank savings account
- SBI Bank savings account
- HSBC Credit Card
- Standard Chartered Credit Card
- ICICI UPI Credit Card
- PhonePe transaction history

The AI parser handles any Indian bank statement format automatically.
