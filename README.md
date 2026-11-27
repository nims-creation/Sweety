# Sweety — Blood Glucose Tracker

A small full-stack web app for diabetes patients to record up to four blood glucose readings per day and view daily and monthly reports.

**Stack:** React · Node.js / Express · PostgreSQL

---

## Architecture

```mermaid
flowchart TD
    subgraph FE["🖥️  React Frontend  (Vite · localhost:5173)"]
        direction TB
        P1["Auth Pages\nRegister / Login"]
        P2["Readings Page\nAdd · Edit · Delete · Paginate"]
        P3["Reports Page\nDaily · Month-to-date · Monthly"]
        P4["Glucose Chart\n(Recharts line chart)"]
    end

    subgraph API["⚙️  Node.js + Express API  (localhost:4000)"]
        direction TB
        R1["POST /auth/register\nPOST /auth/login"]
        R2["GET · POST · PUT · DELETE\n/readings"]
        R3["GET /reports/daily\nGET /reports/month-to-date\nGET /reports/monthly"]
        MW1["🔐 JWT Auth Middleware"]
        MW2["✅ express-validator"]
    end

    subgraph DB["🗄️  PostgreSQL Database"]
        T1[("users\nid · name · email · password_hash")]
        T2[("readings\nid · user_id · date · slot · value")]
    end

    P1 -- "axios  Bearer token" --> R1
    P2 -- "axios  Bearer token" --> R2
    P3 -- "axios  Bearer token" --> R3
    P4 -- "axios  Bearer token" --> R2

    R1 --> MW2
    R2 --> MW1
    R3 --> MW1
    MW1 --> MW2

    R1 -- "bcrypt hash\nINSERT / SELECT" --> T1
    R2 -- "INSERT · UPDATE\nDELETE · SELECT" --> T2
    R3 -- "SELECT · AVG · MAX · MIN" --> T2
```

### Request flow

```
Browser  →  React (Vite)  →  axios  →  Express API  →  PostgreSQL
                 ↑                           |
                 └──────── JSON response ────┘
```

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 19, React Router, Vite | UI, routing, state, axios calls |
| Auth | JWT (jsonwebtoken), bcrypt | Token signing, password hashing |
| API | Node.js, Express 5, express-validator | Routes, validation, business logic |
| Database | PostgreSQL 15+, `pg` pool | Persistent storage, constraints |
| Testing | Vitest + React Testing Library (FE), Node test runner (BE) | Unit & integration tests |
| Deployment | Docker Compose | Orchestrates DB + API + Client |

---

## Quick start (manual setup)

### Prerequisites

- Node.js 20+
- PostgreSQL 15+ running locally

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/sweety.git
cd sweety
```

### 2. Database

Create a database:

```sql
-- in psql
CREATE DATABASE sweety;
```

Then run the schema:

```bash
psql -U postgres -d sweety -f server/src/schema.sql
```

### 3. Server

```bash
cd server
cp .env.example .env        # then fill in DB_PASSWORD and JWT_SECRET
npm install
npm start                   # runs on http://localhost:4000
```

### 4. Client

```bash
cd client
cp .env.example .env
npm install
npm run dev                 # runs on http://localhost:5173
```

### 5. Seed demo data

```bash
cd server
npm run seed
```

This creates **demo@sweety.app** (password: `Demo1234`) with 60 days of sample readings.

---

## Running tests

**Backend (requires a running PostgreSQL — uses your .env):**

```bash
cd server
npm test
```

**Frontend:**

```bash
cd client
npm test
```

---

## Docker (optional)

```bash
docker-compose up --build
```

The app will be at http://localhost:5173 and the API at http://localhost:4000.

---

## API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Create account |
| POST | `/api/auth/login` | — | Log in, get JWT |
| GET | `/api/readings` | ✓ | List readings (paginated `?page=1&limit=20`) |
| POST | `/api/readings` | ✓ | Add a reading |
| PUT | `/api/readings/:id` | ✓ | Edit a reading |
| DELETE | `/api/readings/:id` | ✓ | Delete a reading |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | ✓ | Daily summary + reading list |
| GET | `/api/reports/month-to-date?date=YYYY-MM-DD` | ✓ | 1st of month → date |
| GET | `/api/reports/monthly?date=YYYY-MM-DD` | ✓ | Full previous calendar month |

Pass the JWT as `Authorization: Bearer <token>`.

---

## Validation rules

| Rule | Error message |
|------|--------------|
| Value is required | "Please enter a glucose value." |
| Value must be a whole number 40–600 | "Value must be between 40 and 600 mg/dl." |
| Only one reading per slot per day | "You already have a \"{slot}\" reading for this date." |
| Maximum 4 readings per day | "You can add only 4 readings per day." |
| Date cannot be in the future | "Date cannot be in the future." |

---

## Bonus features included

- ✅ **Pagination** on `GET /readings` (`?page=1&limit=20`)
- ✅ **Line chart** (Recharts) showing daily average / max / min over the month
- ✅ **Docker** — `docker-compose.yml` with PostgreSQL and both services

---

## Notes / Assumptions

- Dates are stored as `DATE` in PostgreSQL (no timezone). The client sends them as `YYYY-MM-DD` in the user's local timezone, which is what most glucose meter apps do.
- The "Value" field is stored as an integer (`INTEGER`) because blood glucose meters only display whole numbers in mg/dl.
- The 4 slots are ordered Morning → After breakfast → After lunch → After dinner both in the UI and in the daily report.
- Authentication uses JWT stored in `localStorage`. For a production app I'd look at `httpOnly` cookies or a refresh-token rotation scheme.
- I enforced the slot uniqueness constraint at both the application layer and the database level (`UNIQUE (user_id, date, slot)`) so there's no race condition.
- Tests that touch the database use a real connection (pointing at the .env database). For CI I'd normally spin up a separate `TEST_DB` and tear it down after. I left a note about this in the test file.

### What I'd improve with more time

- Add email verification on sign-up.
- Let users set target ranges and colour-code readings against their personal targets.
- Add a proper refresh-token flow.
- Add end-to-end tests with Playwright.
- Use Redis to cache report results (bonus item — the hooks are already in place).
- Add a CSV/PDF export for sharing with a doctor.
