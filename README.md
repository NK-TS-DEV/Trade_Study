# Trade&Study — Crypto Learning Platform

**Trade&Study** is a FastAPI web service that helps beginner traders understand the crypto market. The long-term goal is technical analysis, automated strategies, real-time notifications and an AI assistant; the project is being built step by step.

---

## Status

**Implemented**

-   **Authentication:** registration, email verification, login with JWT (access + refresh), token refresh, logout and password change with token revocation (`token_version`).
-   **Coins:** top coins from the **CoinMarketCap API** are upserted by `cmc_id` into PostgreSQL by a Celery Beat task every 5 minutes; the API reads coins only from the database.
-   **Frontend (React):** registration, login, profile, password change.

**Planned**

-   `/coins` page on the frontend
-   Secrets via `SecretStr`, config cleanup
-   Binance API, technical strategies (RSI, MACD), price alerts
-   Notifications over WebSockets + Redis Pub/Sub
-   Crypto news (CryptoPanic) and AI advice (OpenAI / Gemini)

---

## Tech Stack

-   **Backend:** FastAPI, Python 3.14, Uvicorn
-   **Database:** PostgreSQL 16, SQLAlchemy 2.0 (async, asyncpg), Alembic migrations
-   **Background tasks:** Celery + Celery Beat, Redis as broker
-   **Auth:** PyJWT, bcrypt
-   **Email:** fastapi-mail (SMTP)
-   **External APIs:** CoinMarketCap
-   **Frontend:** React + Vite
-   **Quality:** pytest + httpx, ruff, mypy, pre-commit, GitLab CI

---

## Database

**Current tables**

-   **users:** id, name, email, password hash, `is_active`, `token_version`.
-   **coins:** `cmc_id`, symbol, name, price, 24h change, 24h volume, market cap, source, `updated_at`.

The planned full schema (subscriptions, alerts, strategies, news, notifications) is in `ERD.svg`.

---

## Backend Architecture

The project uses a **Service Layer**: business logic is separated from routers and database models.

-   **UserService:** registration, login, JWT issuing and refresh, logout, password change.
-   **CoinRepository:** reading coins from the database (list sorted by market cap, lookup by symbol).
-   **CoinSyncService:** fetching top coins from CoinMarketCap and saving them to the database (called from the Celery task).

The planned services are shown in `UML.svg`.

---

## API

Interactive docs: Swagger UI at `/docs`. Protected routes require `Authorization: Bearer <access_token>`.

### Auth (`/api/v1/auth`)

-   `POST /api/v1/auth/register` — register a new user (sends a verification email).
-   `GET /api/v1/auth/verify-email?token=...` — confirm email.
-   `POST /api/v1/auth/resend-verification` — resend the verification email.
-   `POST /api/v1/auth/login` — log in, returns access and refresh tokens.
-   `POST /api/v1/auth/refresh` — get a new token pair.
-   `POST /api/v1/auth/logout` — log out and revoke all tokens.
-   `POST /api/v1/auth/change-password` — change password and revoke old tokens.

### Users (`/api/v1/users`)

-   `GET /api/v1/users/me` — current user profile.

### Coins (`/api/v1/coins`)

-   `GET /api/v1/coins?limit=100` — coins sorted by market cap (`limit` 1–100).
-   `GET /api/v1/coins/{symbol}` — coin details, case-insensitive (e.g. `btc`).

---

## Getting Started

### First time

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
[ -f .env ] || cp .env.example .env    # copies only if .env doesn't exist yet
```

Fill in the secrets in `.env`: `SECRET_KEY`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `COIN_MARKET_CAP` (where to get them is described in the comments in `.env.example`).

```bash
docker compose up -d                   # Postgres and Redis
python -m alembic upgrade head         # creates the DB schema
```

### Every time

In a new terminal, activate the venv first — the prompt should show `(.venv)`.

```bash
source .venv/bin/activate
docker compose up -d
python -m alembic upgrade head         # if there are new migrations
python -m uvicorn app.main:app --reload
```

### Running Celery (syncing coins from CoinMarketCap)

Requires a running Redis (`REDIS_URL` in `.env`). Run the worker and beat in separate terminals, each with the venv activated.

```bash
# worker
celery -A app.modules.coins.celery_app:celery_app worker --loglevel=info

# beat (schedule: sync every 5 minutes)
celery -A app.modules.coins.celery_app:celery_app beat --loglevel=info
```

#### Verified schedule

The task runs every 5 minutes (beat, UTC):

```text
[2026-12-23 16:10:00,005: INFO/MainProcess] Scheduler: Sending due task sync-top-coins (app.modules.coins.tasks.sync_top_coins_task)
[2026-12-23 16:15:00,016: INFO/MainProcess] Scheduler: Sending due task sync-top-coins (app.modules.coins.tasks.sync_top_coins_task)
[2026-12-23 16:20:00,013: INFO/MainProcess] Scheduler: Sending due task sync-top-coins (app.modules.coins.tasks.sync_top_coins_task)
```

The worker completes it successfully:

```text
[2026-12-23 16:10:00,634: INFO/ForkPoolWorker-7] Task app.modules.coins.tasks.sync_top_coins_task[13c2f28f-86d9-4fce-9bc7-79d414039c66] succeeded in 0.6053443109994987s: 100
[2026-12-23 16:15:01,202: INFO/ForkPoolWorker-7] Task app.modules.coins.tasks.sync_top_coins_task[01a02d9e-e6b3-4987-ba8c-ac90fa33e9c0] succeeded in 1.1522591699995246s: 100
```

### Frontend

```bash
cd frontend
npm install
npm run dev                            # http://localhost:5173
```

### If the database was created with `create_all`

The first migration will fail with `relation "coins" already exists`. Options:

-   `docker compose down -v` and start from scratch (all data in the DB will be lost);
-   `python -m alembic stamp head` — mark the current schema as up to date without running migrations.

---

## Tests

Tests run against a separate `<POSTGRES_DB>_test` database: if the database name doesn't contain `test`, conftest refuses to start. Compose creates only `POSTGRES_DB`, so create the test database once:

```bash
docker compose exec db createdb -U postgres trade_study_test
```

Run:

```bash
python -m pytest
```

A different test database URL can be set via `TEST_DATABASE_URL`.