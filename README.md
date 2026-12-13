# AWS Route 53 Console Clone

A full-stack web application simulating the **Amazon Route 53 AWS Management Console**, built with **Next.js (TypeScript)**, **FastAPI**, and **SQLite**.

- **Live Hosted Demo:** https://aws-route53-ixld.onrender.com
- **Live API Docs (Swagger):** https://aws-route53-backend-j9yz.onrender.com/docs
- **GitHub Repository:** https://github.com/38sukritti/AWS-Route53

> **Simulation Notice:** Actual AWS DNS infrastructure, BIND daemon execution, and public DNS propagation are **mocked**. All Hosted Zones, VPC metadata, and DNS Records are persisted locally in SQLite through the FastAPI backend to faithfully simulate AWS Route 53 management workflows.

---

## 1. Project Objective

Build a production-structured, enterprise-grade AWS Route 53 management console clone featuring:
- Authentic AWS Cloudscape-inspired UI/UX (global dark header, left service sidebar, breadcrumbs, dense sortable/filterable tables, contextual modals, confirmation dialogs, and toast notifications).
- Mocked IAM/Console authentication with Argon2 password hashing, JWT + server-side `user_sessions` revocation, and `HttpOnly` cookie session persistence.
- Per-user resource authorization preventing cross-user access (IDOR protection).
- Full CRUD for **Hosted Zones** (Public and Private with simulated VPC metadata) and **DNS Records** across all nine required types (`A`, `AAAA`, `CNAME`, `TXT`, `MX`, `NS`, `PTR`, `SRV`, `CAA`).
- Persistent SQLite storage managed with Alembic migrations and an idempotent seed script.

---

## 2. Technology Stack

### Frontend
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (strict mode)
- **UI & Styling:** React 19, Tailwind CSS, Lucide React icons
- **Forms & Validation:** React Hook Form + Zod (`@hookform/resolvers`)
- **Data Tables:** TanStack Table (`@tanstack/react-table`)
- **Testing:** Vitest + React Testing Library + jsdom

### Backend
- **Framework:** FastAPI + Uvicorn
- **Language:** Python 3.10+
- **Validation & Settings:** Pydantic v2 + `pydantic-settings`
- **ORM & Migrations:** SQLAlchemy 2.0 + Alembic
- **Database:** SQLite (WAL mode + `PRAGMA foreign_keys=ON`)
- **Security:** `PyJWT` (HS256) + `argon2-cffi` password hashing + `HttpOnly` session cookies
- **Testing:** `pytest` + FastAPI `TestClient`

---

## 3. Implemented Features

- **Authentication & Route Protection:** Login via email or username, show/hide password toggle, 7-day "Remember session" option, automatic 401 expiry redirect, server-side session revocation on logout.
- **Route 53 Dashboard:** Live metrics queried from SQLite (total hosted zones, public/private counts, total DNS records, per-type breakdown, recent hosted zones).
- **Hosted Zones CRUD:** Create Public/Private zones (with simulated VPC ID & Region), search by domain/Zone ID, filter by Public/Private, sort columns, paginate, edit metadata, export JSON or BIND zone file, and cascade-delete with confirmation dialog.
- **DNS Records CRUD (All 9 Required Types + SOA):** Dynamic type-aware form and strict client + backend validation for `A`, `AAAA`, `CNAME`, `TXT`, `MX`, `NS`, `PTR`, `SRV`, `CAA`, and `SOA`, multi-value support, TTL presets, Alias target routing, Routing policy selector + Differentiator, Health check ID + Evaluate target health, Record protection (blocks deleting protected records), Automatic/Manual search mode + type/routing filters + sorting + pagination across an 11-column AWS Route 53 table, automatic default `NS`/`SOA` apex record generation on zone creation, and BIND zone file import (`sample-bind-zone.zone` included).
- **Simulated AWS Console Sections:** Navigation parity for **Global Resolver**, **VPC Resolver**, **Domains (Registered domains)**, **IP-based routing**, **Traffic Policies**, **Health Checks**, and **Profiles** with structured Coming Soon / simulated views.
- **Bonus Capabilities (All 5 Implemented):**
  1. **BIND Zone File Import:** Upload or paste BIND zone files (`sample-bind-zone.zone` included) with line-level validation preview and `Skip`/`Overwrite` conflict resolution.
  2. **JSON & BIND Export:** Download any Hosted Zone and its records in structured JSON (`?format=json`) or valid BIND format (`?format=bind`).
  3. **Dark Mode:** Persistent AWS Light/Dark theme switcher with flash-free startup script.
  4. **Keyboard Shortcuts:** Console-wide shortcuts (`Alt+S` global search, `Alt+C` CloudShell drawer, `Alt+T` theme toggle, `Alt+K` / `?` shortcut reference modal).
  5. **Bulk Operations:** Multi-select bulk delete on Hosted Zones and bulk TTL updates / bulk delete on DNS Records.

---

## 4. Architecture Overview

```text
+-------------------------------------------------------------------+
|                  Next.js Frontend (Port 3000)                     |
|  App Router Pages  ->  Hooks  ->  Service Layer  ->  apiRequest   |
|  (Zod + RHF + TanStack Table + AuthContext + ToastContext)        |
+---------------------------------+---------------------------------+
                                  | HTTP + JSON (credentials: include)
                                  v
+-------------------------------------------------------------------+
|                  FastAPI Backend (Port 8000)                      |
|  CORSMiddleware + RequestSizeLimit + Global Exception Handlers    |
|  Routers (/api/auth, /api/dashboard, /api/hosted-zones, /records) |
|         -> Dependencies (JWT + UserSession verification)          |
|         -> Services (ownership checks, validation, BIND export)   |
|         -> Repositories (SQLAlchemy queries, pagination, sorting) |
+---------------------------------+---------------------------------+
                                  | SQLAlchemy ORM + Foreign Keys
                                  v
+-------------------------------------------------------------------+
|              SQLite Database (backend/data/route53.db)            |
|  users  <--  user_sessions                                        |
|  users  <--  hosted_zones  <--  dns_records (ON DELETE CASCADE)   |
+-------------------------------------------------------------------+
```

---

## 5. Folder Structure

```text
ArcFront/
├── backend/
│   ├── app/
│   │   ├── core/               # config.py, security.py, dependencies.py
│   │   ├── database/           # base.py, database.py
│   │   ├── models/             # user.py, session.py, hosted_zone.py, dns_record.py
│   │   ├── repositories/       # hosted_zone_repository.py, dns_record_repository.py
│   │   ├── routers/            # auth.py, users.py, hosted_zones.py, dns_records.py
│   │   ├── schemas/            # auth.py, user.py, hosted_zone.py, dns_record.py
│   │   ├── services/           # auth_service.py, hosted_zone_service.py, dns_record_service.py
│   │   ├── utils/              # bind_parser.py, exceptions.py, validators.py
│   │   └── main.py
│   ├── migrations/             # Alembic migration environment and versions
│   ├── scripts/seed.py         # Idempotent demo user & sample data seeder
│   ├── tests/                  # pytest test suite
│   ├── alembic.ini
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── start.sh
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/                # login, dashboard, hosted-zones (+ create, [zoneId]), coming-soon pages
│   │   ├── components/         # common/, layout/, hosted-zones/, dns-records/
│   │   ├── context/            # AuthContext.tsx, ToastContext.tsx
│   │   ├── hooks/              # useAuth.ts, useHostedZones.ts, useDNSRecords.ts
│   │   ├── lib/                # utils.ts, validations.ts
│   │   ├── services/           # api.ts, auth.service.ts, hosted-zones.service.ts, dns-records.service.ts
│   │   ├── test/               # Vitest setup & component tests
│   │   └── types/              # auth.ts, hosted-zone.ts, dns-record.ts
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   └── .env.example
├── sample-bind-zone.zone
└── README.md
```

---

## 6. Database Schema & Relationships

### Tables
- **`users`**: `id` (PK), `username` (unique, indexed), `email` (unique, indexed), `hashed_password` (Argon2), `aws_account_id`, `user_type` (`root`/`iam`, indexed), `is_active`, `created_at`, `updated_at`.
- **`user_sessions`**: `id` (PK), `jti` (unique, indexed), `user_id` (FK -> `users.id` ON DELETE CASCADE), `remember_me`, `is_revoked`, `expires_at`, `created_at`.
- **`hosted_zones`**: `id` (PK), `zone_id` (unique, indexed, e.g. `Z0...`), `user_id` (FK -> `users.id` ON DELETE CASCADE), `domain_name` (indexed), `description`, `zone_type` (`PUBLIC`/`PRIVATE`), `vpc_id`, `vpc_region`, `created_at`, `updated_at`. Unique constraint on `(user_id, domain_name)`.
- **`dns_records`**: `id` (PK), `record_id` (unique, indexed, e.g. `rec_...`), `hosted_zone_id` (FK -> `hosted_zones.id` ON DELETE CASCADE), `record_name` (indexed), `record_type` (indexed), `ttl`, `record_values` (JSON array), `routing_policy`, `differentiator`, `is_alias`, `alias_target`, `health_check_id`, `evaluate_target_health`, `is_protected`, `is_system`, `created_at`, `updated_at`. Unique constraint on `(hosted_zone_id, record_name, record_type)`.
- **`registered_domains`**: `id` (PK), `domain_id` (unique, indexed, e.g. `dom_...`), `user_id` (FK -> `users.id` ON DELETE CASCADE), `domain_name` (indexed), `status`, `registration_years`, `auto_renew`, `transfer_lock`, `privacy_protection`, `contact_email`, `hosted_zone_id`, `expires_at`, `created_at`, `updated_at`. Unique constraint on `(user_id, domain_name)`.

### Relationships
- One `User` owns many `HostedZone` rows and many `UserSession` rows.
- One `HostedZone` contains many `DnsRecord` rows; deleting a `HostedZone` cascades and deletes all associated `DnsRecord` rows.

---

## 7. API Endpoint Documentation

Interactive OpenAPI / Swagger UI is available at `/docs` (and ReDoc at `/redoc`) when the backend is running.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service and SQLite database connectivity check |
| `POST` | `/api/auth/register` | Create new isolated user account, issue JWT + `HttpOnly` cookie |
| `POST` | `/api/auth/login` | Authenticate user, issue JWT + `HttpOnly` cookie, record `UserSession` |
| `POST` | `/api/auth/logout` | Revoke active `UserSession` and clear cookie |
| `GET` | `/api/auth/me` | Return authenticated user profile |
| `POST` | `/api/auth/forgot-password` | Simulated password recovery informational endpoint |
| `GET` | `/api/dashboard/stats` | Return aggregate hosted zone, record counts, and recent activity |
| `GET` | `/api/hosted-zones` | List owned hosted zones (`search`, `zone_type`, `sort_by`, `sort_order`, `page`, `page_size`) |
| `POST` | `/api/hosted-zones` | Create a new Public or Private hosted zone (`201`) |
| `POST` | `/api/hosted-zones/bulk-delete` | Bulk-delete selected owned hosted zones |
| `GET` | `/api/hosted-zones/{zone_id}` | Fetch hosted zone details (`403` if owned by another user) |
| `PUT` | `/api/hosted-zones/{zone_id}` | Update zone description/type/VPC metadata |
| `DELETE` | `/api/hosted-zones/{zone_id}` | Delete hosted zone and cascade-delete records (`204`) |
| `GET` | `/api/hosted-zones/{zone_id}/export` | Export zone & records (`?format=json` or `?format=bind`) |
| `GET` | `/api/hosted-zones/{zone_id}/records` | List DNS records (`search`, `record_type`, `routing_policy`, `sort_by`, `sort_order`, `page`, `page_size`) |
| `POST` | `/api/hosted-zones/{zone_id}/records` | Create DNS record for any of the 9 supported types + SOA (`201`) |
| `POST` | `/api/hosted-zones/{zone_id}/records/bulk-delete` | Bulk-delete selected unprotected DNS records in a hosted zone |
| `POST` | `/api/hosted-zones/{zone_id}/records/bulk-ttl` | Bulk-update TTL across selected DNS records |
| `POST` | `/api/hosted-zones/{zone_id}/records/import/preview` | Parse & validate BIND zone file with conflict detection |
| `POST` | `/api/hosted-zones/{zone_id}/records/import/commit` | Commit validated BIND zone records (`skip` or `overwrite` conflicts) |
| `GET` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Get single DNS record details |
| `PUT` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Update DNS record |
| `PATCH` | `/api/hosted-zones/{zone_id}/records/{record_id}/protection` | Toggle record deletion protection (`is_protected`) |
| `DELETE` | `/api/hosted-zones/{zone_id}/records/{record_id}` | Delete unprotected DNS record (`204`, or `409` if protected) |
| `GET` | `/api/domains` | List owned simulated domain registrations (`search`, sorting, pagination) |
| `POST` | `/api/domains` | Register a simulated domain (optionally auto-creates linked Hosted Zone) |
| `GET` | `/api/domains/{domain_id}` | Get simulated domain details (`403` if owned by another user) |
| `PUT` | `/api/domains/{domain_id}` | Update auto-renew, transfer lock, privacy, contact email, or renew years |
| `DELETE` | `/api/domains/{domain_id}` | Delete unlocked domain registration (`204`, or `409` if transfer-locked) |

---

## 8. Authentication & Authorization

- **Authentication:** Passwords are hashed using Argon2 (`argon2-cffi`). Successful login signs an HS256 JWT containing `sub`, `email`, and `jti`, persists the session in `user_sessions`, and sets an `HttpOnly`, `SameSite` cookie (`route53_session`). On logout, `user_sessions.is_revoked` is set to `True` and the cookie is deleted, blocking any further API requests using that token or cookie.
- **Authorization:** Every hosted zone and DNS record endpoint validates `get_current_user` and verifies `zone.user_id == current_user.id`. Attempting to read, modify, or delete another user's `zone_id` or `record_id` returns `403 Forbidden`.

---

## 9. Setup & Local Development

### Backend Installation
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python scripts/seed.py
```

### Frontend Installation
```bash
cd frontend
npm install
cp .env.example .env.local
```

### Environment Variables
- **Backend (`backend/.env`):** `SECRET_KEY`, `DATABASE_URL` (default `sqlite:///./data/route53.db`), `CORS_ORIGINS`, `COOKIE_SECURE`, `COOKIE_SAMESITE`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REMEMBER_TOKEN_EXPIRE_DAYS`, `SEED_DEMO_EMAIL`, `SEED_DEMO_USERNAME`, `SEED_DEMO_PASSWORD`.
- **Frontend (`frontend/.env.local`):** `NEXT_PUBLIC_API_URL=http://localhost:8000`

### Demo Account Credentials (from `scripts/seed.py`)
- **Primary Demo User:** `admin@route53console.local` (username: `aws-admin`) / Password: `Route53!DemoUser2026`
- **Secondary Isolation Test User:** `devops@route53console.local` (username: `devops-lead`) / Password: `DevOps!Route53#2026`

### Running Locally
Start the backend (terminal 1):
```bash
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
Start the frontend (terminal 2):
```bash
cd frontend
npm run dev
```
Open `http://localhost:3000` (API Swagger docs at `http://localhost:8000/docs`).

---

## 10. Running Tests

### Backend (`pytest`)
```bash
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend (`Vitest`)
```bash
cd frontend
npm test
```

### Production Build Check
```bash
cd frontend
npm run build
```

---

## 11. Deployment Instructions

### Backend on Render (with Persistent SQLite Disk)
`backend/start.sh` is included for production startup (`alembic upgrade head`, `python scripts/seed.py`, and `uvicorn`).
1. Create a new **Web Service** on Render connected to this repository (`rootDir: backend`, Runtime: Python).
2. Set Build Command to `pip install -r requirements.txt` and Start Command to `bash start.sh`, with Health Check Path `/api/health`.
3. Attach a **Persistent Disk** mounted at `/var/data` (1 GB+) and set `DATABASE_URL=sqlite:////var/data/route53.db` so SQLite data survives deploys and restarts.
4. Configure environment variables:
   - `PYTHON_VERSION=3.12.8` (also pinned in `.python-version` so binary wheels install cleanly without compiling Rust crates)
   - `ENVIRONMENT=production`
   - `DEBUG=false`
   - `SECRET_KEY` (strong random secret)
   - `CORS_ORIGINS=https://route53-clone-frontend.onrender.com` (match your frontend service URL)
   - `COOKIE_SECURE=true`
   - `COOKIE_SAMESITE=none` (required when frontend and backend run on separate subdomains)
   - `SEED_DEMO_EMAIL=admin@route53console.local`
   - `SEED_DEMO_USERNAME=aws-admin`
   - `SEED_DEMO_PASSWORD` (your chosen demo password)

### Frontend on Render
1. Create a second **Web Service** on Render connected to the same repository (`rootDir: frontend`, Runtime: Node).
2. Set Build Command to `npm install && npm run build` and Start Command to `npm run start`.
3. Set environment variables:
   - `NEXT_PUBLIC_API_URL=https://route53-clone-backend.onrender.com` (replace with your live backend Render URL; Next.js embeds this at build time, so set it before building. Do **not** set `NODE_ENV=production` before `npm install`, or use `npm install --include=dev && npm run build` so Tailwind/TypeScript build dependencies install cleanly).
4. Once the frontend service is live, ensure the backend `CORS_ORIGINS` matches the exact frontend Render URL.

---

## 12. Known Limitations

- **Simulated DNS:** Creating or editing Hosted Zones and DNS Records does not configure real authoritative name servers, BIND daemons, or public internet DNS resolution.
- **Placeholder Sections:** Dashboard displays real database metrics, while **Traffic Policies**, **Health Checks**, **Resolver**, and **Profiles** provide structured Coming Soon views as permitted by the specification.
- **Cross-Origin Third-Party Cookies:** When deploying frontend and backend on separate `*.onrender.com` subdomains, browsers with strict third-party cookie blocking may block `SameSite=None` cookies unless a custom domain/subdomain is shared (e.g., `app.yourdomain.com` and `api.yourdomain.com`).
