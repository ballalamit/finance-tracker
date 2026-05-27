# API Documentation

**Base URL:** `http://localhost:5000/api/v1`
**Auth:** Bearer token in `Authorization` header (except login/register)

---

## Auth

### POST /auth/register
Create a new account. Seeds default categories and accounts.

**Body:**
```json
{ "name": "Amit", "email": "amit@example.com", "password": "123456" }
```

**Response:** `201`
```json
{ "success": true, "data": { "token": "jwt...", "user": { "id", "name", "email" } } }
```

### POST /auth/login
**Body:**
```json
{ "email": "amit@example.com", "password": "123456" }
```

**Response:** `200` — Same as register

### GET /auth/profile
**Auth:** Required

**Response:** `200` — User object (without password)

---

## Uploads

### POST /uploads
Upload and parse a PDF statement.

**Auth:** Required
**Content-Type:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| file | File | Yes | PDF file (max 10MB) |
| accountId | String | Yes | MongoDB account ID |
| password | String | No | PDF password if protected |

**Response:** `200`
```json
{ "success": true, "data": { "uploadId": "...", "transactionsCount": 45, "duplicatesSkipped": 3 } }
```

### GET /uploads
**Auth:** Required

**Response:** Upload history with status and transaction count

---

## Transactions

### GET /transactions
**Auth:** Required

| Param | Type | Description |
|-------|------|-------------|
| page | Number | Page number (default: 1) |
| limit | Number | Per page (default: 20) |
| search | String | Search merchant/description |
| account | String | Filter by account ID |
| category | String | Filter by category name |
| type | String | "debit" or "credit" |
| from | String | Start date (YYYY-MM-DD) |
| to | String | End date (YYYY-MM-DD) |
| sort | String | Sort field (default: "-date") |

**Response:** `200`
```json
{ "success": true, "data": { "transactions": [...], "total": 150, "page": 1, "totalPages": 8 } }
```

### PATCH /transactions/:id/category
**Auth:** Required
**Body:** `{ "category": "Food & Dining" }`

### PATCH /transactions/:id/tag
**Auth:** Required
**Body:** `{ "tag": "vacation" }`

---

## Dashboard

### GET /dashboard/stats
**Auth:** Required. Cached for 2 minutes.

**Response:** Monthly spending, income, category breakdown, account breakdown, monthly trend, recent transactions, budget warnings.

### GET /dashboard/insights
**Auth:** Required. Calls AI — use sparingly.

**Response:** Array of AI-generated insights.

---

## Accounts

### GET /accounts
### POST /accounts
**Body:** `{ "name": "HDFC Savings", "bank": "HDFC", "type": "savings" }`

### PATCH /accounts/:id

---

## Categories

### GET /categories
### POST /categories
**Body:** `{ "name": "Rent", "icon": "🏠", "color": "#f43f5e" }`

### PATCH /categories/:id
### DELETE /categories/:id
(Cannot delete default categories)

---

## Budgets

### GET /budgets
**Query:** `?month=2026-05`

### POST /budgets
**Body:** `{ "category": "Food & Dining", "limit": 5000, "month": "2026-05" }`
