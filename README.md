# MboaAgri

**A Generative AI-powered agricultural investment, farm management and marketplace platform for Cameroon.**

MboaAgri has three main services:

1. **Agricultural investment planning and advisory** – calculated indicative budgets plus AI-drafted explanations, risk summaries and procurement checklists.
2. **Farm and cooperative management** – farms, crops, activities, harvests, inventory, and cooperative management of farmer-authorised records.
3. **Agricultural produce marketplace** – produce listings, buyer search/filtering and buyer enquiries.

Interface languages: **English (default) and French** only. Switch at any time from the header, the landing page or *My account*.

---

## 1. What is in the box

| Role | What they can do |
|---|---|
| **Investor** | Investment planning form (maize, beans, tomatoes; location, land size, budget), indicative cost calculation, AI draft (budget explanation, risk summary, procurement checklist, missing information), save / view / update / delete plans |
| **Farmer** | Farms, crop records, activities (land preparation, planting, weeding, harvesting), harvest dates and quantities, input & produce inventory, produce listings, buyer enquiries, AI summary of own records, authorise a cooperative |
| **Cooperative** | Everything a farmer can do, on its own farms **and on farms of farmers who authorised it** with the cooperative code; member list |
| **Buyer** | Marketplace browsing, search and filters, produce details, enquiries, enquiry history and seller replies |
| **Administrator** | Users (create, change role, suspend/activate), platform records (farms, listings, enquiries, plan summaries), listing moderation |

Design: the original green/earth palette, rounded cards and sidebar layout are preserved (see `src/style.css`). Layouts are responsive (sidebar on desktop, slide-over menu on mobile).

### Generative AI – how it is kept safe
* **All numbers are computed by code** (`backend/cost_engine.py`). The AI only explains them and lists missing information.
* Costs are *indicative planning assumptions* in XAF per hectare. They are **not** market prices, yields or profit guarantees, and the interface says so wherever figures appear.
* The AI layer (`backend/ai_service.py`) is a small provider interface with two implementations:
  * `mock` (default) – deterministic English/French drafts, no credentials needed. Use this for development and tests.
  * `bedrock` – Amazon Bedrock via the Converse API. Uses the standard AWS credential chain (IAM role on AWS, `aws configure`/env vars locally). **No API keys are stored in the code.** If Bedrock is misconfigured or fails, the app automatically falls back to the mock draft and labels it `mock-fallback`.

### Security model
* Passwords hashed with bcrypt; JWT bearer tokens; the user's **role and status are always read from the database** on every request (a token never grants a role).
* **Public registration only accepts Investor, Farmer, Cooperative and Buyer.** Administrators are created by (a) `ADMIN_EMAIL`/`ADMIN_PASSWORD` environment variables at server start, (b) `python create_admin.py`, or (c) another administrator in the dashboard. An administrator cannot suspend/demote themselves or the last remaining administrator.
* Role-based access control is enforced in the **backend** (every route) and mirrored in the **frontend** (navigation and route guard).
* Private records: users only ever see their own farms/plans/enquiries. Other users' record IDs return *404*. Cooperatives only see farms of farmers who authorised them, and farmers can withdraw access at any time.
* Suspended accounts cannot log in and their existing tokens stop working. Login attempts are throttled.

---

## 2. Requirements

* **Node.js 20 or newer** (with npm)
* **Python 3.10 or newer**
* Nothing else for local use – the default database is SQLite. (PostgreSQL / Amazon RDS is supported through `DATABASE_URL`.)

---

## 3. Install and run locally

The project has two parts that run side by side:

* `backend/` – the FastAPI API (port **8000**)
* the web app/server (`server.ts` + React in `src/`) on port **3000**, which serves the UI and proxies `/api` to the backend.

Open **two terminals** in the extracted project folder.

### Terminal 1 – backend

macOS / Linux
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python seed_data.py            # optional: demo accounts and sample data
uvicorn main:app --reload --port 8000
```

Windows (PowerShell)
```powershell
cd backend
py -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python seed_data.py
uvicorn main:app --reload --port 8000
```

API docs: <http://localhost:8000/docs> · health check: <http://localhost:8000/api/health>

### Terminal 2 – web app
```bash
npm install
cp .env.example .env           # Windows: copy .env.example .env
npm run dev
```
Open **<http://localhost:3000>**.

### Demo accounts (created by `python seed_data.py`, password `Demo1234`)

| Role | Email |
|---|---|
| Administrator | `admin@mboaagri.demo` *(created from `seed_data.py`; in real deployments use `ADMIN_EMAIL`)* |
| Investor | `investor@mboaagri.demo` |
| Farmer | `farmer@mboaagri.demo` (also `farmer2@mboaagri.demo`) |
| Cooperative | `coop@mboaagri.demo` (code `COOP-DEMO01`) |
| Buyer | `buyer@mboaagri.demo` |

The demo investor and buyer have a saved *French* preference, which is applied when you have not chosen a language in the browser yet.

> Demo data is for development only: `seed_data.py` refuses to run when `APP_ENV=production`.

### Create your own administrator
Either set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before starting the API (the account is created once at start-up), or run
```bash
cd backend && python create_admin.py --email you@example.com --name "Your Name"
```

---

## 4. Configuration

**`backend/.env`** (copy from `backend/.env.example`)

| Variable | Purpose |
|---|---|
| `APP_ENV` | `development` (default) or `production` (requires `JWT_SECRET_KEY`) |
| `JWT_SECRET_KEY` | Token signing secret. Generate: `python -c "import secrets; print(secrets.token_urlsafe(64))"` |
| `DATABASE_URL` | Empty → SQLite `backend/mboaagri.db`. Production → `postgresql://user:pass@host:5432/mboaagri` |
| `ALLOWED_ORIGINS` | Extra CORS origins (comma separated) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Bootstrap administrator |
| `AI_PROVIDER` | `mock` (default) or `bedrock` |
| `AWS_REGION`, `BEDROCK_MODEL_ID` | Required for `bedrock` (a model enabled in your AWS account, e.g. a Claude model on Bedrock) |
| `COST_ASSUMPTIONS_FILE` | Optional JSON file overriding per-hectare cost assumptions |

**`.env`** (project root) – `PORT` (default 3000) and `API_PROXY_TARGET` (default `http://127.0.0.1:8000`). `VITE_API_BASE_URL` is only needed if the API is on another origin.

### Switching on Amazon Bedrock
1. Enable a model in the Bedrock console and note its model ID.
2. Give the runtime AWS credentials permission `bedrock:InvokeModel` (IAM role on AWS; locally `aws configure`).
3. In `backend/.env`: `AI_PROVIDER=bedrock`, `AWS_REGION=…`, `BEDROCK_MODEL_ID=…`, then restart the API. `GET /api/health` reports the active provider.

---

## 5. Tests and checks

```bash
# Backend (API, RBAC, privacy, cost engine, AI layer): 23 tests
cd backend && pip install -r requirements-dev.txt && python -m pytest

# Frontend type-check and language check (EN/FR parity + no Hindi/Devanagari anywhere)
npm run lint
npm run check:i18n

# Production build
npm run build

# Headless UI end-to-end test (needs the backend with demo data and `npm run dev` or `npm start` running)
npm run test:ui
```

## 6. Production build / AWS notes
```bash
npm run build      # React build in dist/ + server bundle dist/server.cjs
npm start          # serves dist/ and proxies /api to API_PROXY_TARGET
```
A typical AWS layout: static front end on S3 + CloudFront (set `VITE_API_BASE_URL` at build time, or route `/api/*` to the API from CloudFront/ALB), the FastAPI app (`uvicorn main:app --host 0.0.0.0 --port 8000`) on ECS/App Runner/EC2, Amazon RDS for PostgreSQL (`DATABASE_URL`), secrets in AWS Secrets Manager or SSM Parameter Store, and an IAM role with Bedrock invoke permission. `python export_schema.py > schema_postgres.sql` prints the PostgreSQL DDL; tables are also created automatically at start-up.

## 7. Project structure
```
backend/                FastAPI API
  main.py               routes + RBAC
  models.py schemas.py  database models / validation
  auth.py               bcrypt, JWT, role dependencies, login throttling
  cost_engine.py        deterministic budget calculations (XAF)
  ai_service.py         AI provider interface: mock + AWS Bedrock
  seed_data.py create_admin.py export_schema.py
  tests/                pytest suite
server.ts               Express dev/prod web server + /api proxy
src/
  App.tsx api.ts types.ts style.css
  i18n/                 English + French dictionaries (typed for parity)
  components/           landing, auth, layout, investor, producer, buyer, admin, account, ui
scripts/                check-i18n, build-server, ui-e2e
```

## 8. Scope and decisions
* **One backend.** The supplied project contained two backends (an Express mock API and a FastAPI app). MboaAgri uses the FastAPI backend as the single source of truth; `server.ts` remains the entry point of `npm run dev`/`npm start` but now only serves the UI and proxies `/api`.
* The original project had no `index.html`; one was added.
* **Removed** (outside the MVP): online payments/escrow, delivery and route optimisation, AI price recommendation, image upload, and the old hackathon documents. No IoT or autonomous multi-agent AI exists.
* Buyer–seller prices are the seller's *asking* prices; MboaAgri does not provide market prices.

## 9. Known limitations
* The indicative cost tables in `cost_engine.py` are planning assumptions that should be reviewed with local agronomists/suppliers.
* Only maize, beans and tomatoes are supported for investment plans (as specified); producers can record other crops.
* Live Amazon Bedrock and live PostgreSQL were not exercised in development (no credentials/instance available); the Bedrock response handling is covered by tests using a stub client and the code falls back to the mock provider on any failure.
