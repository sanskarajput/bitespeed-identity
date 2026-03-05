# Bitespeed Identity Reconciliation Service

A production-grade Node.js + Express + TypeScript + Prisma service that reconciles customer identity across multiple purchases.

---

## Architecture

```
src/
├── controllers/        # Request handling & input validation (Zod)
│   └── identity.controller.ts
├── services/           # Core business logic
│   └── identity.service.ts
├── repositories/       # All database access (Prisma)
│   └── contact.repository.ts
├── middleware/         # Express middleware
│   ├── errorHandler.ts
│   └── requestLogger.ts
├── routes/             # Route definitions
│   └── identity.routes.ts
├── types/              # Shared TypeScript types
│   └── contact.types.ts
├── utils/
│   ├── AppError.ts     # Operational error class
│   └── prismaClient.ts # Prisma singleton
├── app.ts              # Express app factory
└── server.ts           # Entry point with graceful shutdown
```

---

## Prerequisites

- Node.js >= 18
- PostgreSQL database

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env and set your DATABASE_URL
```

### 3. Run database migrations

```bash
# Generate Prisma client
npm run db:generate

# Apply migrations (creates the DB schema) - optional
npm run db:migrate
```

### 4. Start the server

```bash
# Development (hot reload)
npm run dev

# Production
npm run build
npm start
```

---

## API

### `POST /identify`

Identifies and reconciles a customer contact.

**Request body** (JSON — at least one field required):

```json
{
  "email": "mcfly@hillvalley.edu",
  "phoneNumber": "123456"
}
```

**Response `200 OK`**:

```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["lorraine@hillvalley.edu", "mcfly@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": [23]
  }
}
```

**Error responses**:

| Status | Reason |
|--------|--------|
| `400`  | Neither email nor phoneNumber provided, or invalid email format |
| `404`  | Route not found |
| `500`  | Internal server error |

### `GET /health`

```json
{ "status": "ok", "timestamp": "2024-01-01T00:00:00.000Z" }
```

---

## Logic Summary

1. **No match** → Create new primary contact.
2. **Match found, same cluster** → If new info present, add secondary; otherwise return existing consolidated contact.
3. **Match spans two separate clusters** → Merge: older primary wins, newer primary is demoted to secondary; all its secondaries are re-linked to the true primary.

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | *(required)* |
| `PORT` | HTTP port | `3000` |
| `NODE_ENV` | `development` / `production` | `development` |