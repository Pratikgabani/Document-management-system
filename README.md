# DocVault — Document Management System

A full-stack Document Management System built with **Angular 21**, **Node.js / Express 5**, **MongoDB Atlas (Mongoose 9)**, and **Cloudinary**. Authenticated users can upload, search, filter, preview, download, and manage documents, while Administrators manage categories, user accounts, and immutable activity audit logs.

---

## Key Features

- **Authentication & Role-Based Access Control (RBAC)**
  - Registration, login, logout, and session restoration (`GET /api/auth/me`) using `bcryptjs` password hashing (cost 12) and JWTs stored in an **`HttpOnly` cookie** (`dms_token`).
  - Public registration always assigns the `user` role; the initial `admin` account is created securely through an environment-driven CLI seed script (`npm run seed:admin`).
  - Auth brute-force rate limiting (`20` requests per `15`-minute window on login/register), CSRF `Origin`/`Referer` verification on state-changing cookie requests, JWT revocation on logout, and disabled-account enforcement (`403`).
  - **Admin Role**: Full access to dashboard & recent activity feed, document upload/view/preview/download, delete any document, category CRUD, user activation/deactivation & role management (with self-protection & last-active-Admin safeguards), and immutable Activity Logs inspection.
  - **Regular User Role**: Upload, view, search, preview, and download documents, and delete only their own uploaded documents (`403` enforced by backend middleware/services on all unauthorized actions).

- **Document Storage, Deduplication & Previews**
  - Supports `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, and `.jpeg` up to **10 MB** per file (validated by extension and MIME type).
  - Streaming **SHA-256** checksum verification prevents duplicate file uploads (`409 Conflict`).
  - Stored in Cloudinary (`type: 'authenticated'`) using file-type-aware resource selection (`resource_type: 'image'` for PDF/PNG/JPG/JPEG with automatic `'raw'` fallback for encrypted/unparseable PDFs; `resource_type: 'raw'` for DOC/DOCX/XLS/XLSX).
  - Atomic failure safety: rolls back Cloudinary uploads on MongoDB save errors, blocks MongoDB record deletion if Cloudinary deletion fails, and removes temporary Multer upload files on all paths.
  - **Upload, Workspace Library & My Documents**: Every authenticated user has both **All Documents** (shared workspace repository) and **My Documents** (`/my-documents`, backed by `GET /api/documents/my` strictly scoped to `req.user._id`) with search, category/format filters, newest/oldest sorting, Grid/List layout toggle, pagination, preview, download, and delete confirmation.
  - **Inline Preview & Secure Download**: Streams authenticated assets through the backend so Cloudinary secrets and storage URLs never reach the browser. Supports inline modal preview for PDFs, images, multi-worksheet Excel spreadsheets (`.xlsx` / `.xls` parsed client-side with SheetJS `xlsx`), and Word `.docx` files (converted client-side via `mammoth` and sanitized with `DOMPurify`), while providing a clear fallback + download option for legacy `.doc` files.

- **Dashboard, Categories, Users & Audit Logs**
  - **Dashboard**: Real-time MongoDB aggregations for total documents, uploads this month, total categories, total storage used, category distribution, recent documents, plus an Admin-only **Recent Activity** feed.
  - **Categories**: Alphabetical listing with live `documentCount` (auto-seeds `Contracts`, `Invoices`, `Reports`, `HR`, `Other` if empty) and Admin CRUD that blocks deletion while documents reference the category (`409 Conflict`).
  - **User Management (Admin)**: Search/filter users, view uploaded document counts, toggle account active status, and update roles safely.
  - **Immutable Audit Logs (Admin)**: Tracks authentication, document, category, and user events (`AuditLog` model blocks updates/deletes via pre-hooks; zero write/delete endpoints) with server-side search, filters, date range queries, pagination, and a sanitized detail inspection modal.

- **Modern Angular UI & Theme Support**
  - Angular 21 standalone components, Angular Router guards (`authGuard`, `guestGuard`, `adminGuard`), HTTP interceptor (`withCredentials: true` & graceful `401`/`403` handling), Reactive Forms, Tailwind CSS v4, and `@lucide/angular` icons.
  - Persistent **Light Mode** and **Dark Mode** (`localStorage` key `dms_theme`, system preference fallback, zero-flash pre-boot inline script in `index.html`).
  - Responsive layout across desktop, tablet, and mobile viewports (with fixed-bottom sidebar profile/sign-out section and mobile card lists).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Angular 21 (`@angular/core` ^21.2.0), TypeScript (~5.9.2), Angular Router, Reactive Forms, HttpClient, RxJS (~7.8.0), Tailwind CSS (^4.1.12), Lucide Icons (`@lucide/angular` ^1.89.0), SheetJS (`xlsx` ^0.18.5), `mammoth` (^1.13.1), `dompurify` (^3.5.1), Vitest (^4.0.8) |
| **Backend** | Node.js (>=20), Express (^5.3.0), Mongoose (^9.13.3), Multer (^2.5.0), Cloudinary Node SDK (^2.11.0), `bcryptjs` (^3.0.3), `jsonwebtoken` (^9.0.3), `cookie-parser` (^1.4.7), `cors` (^2.8.6), `express-rate-limit` (^8.7.5), `dotenv` (^18.0.10) |
| **Database & Storage** | MongoDB Atlas (M0 free cluster), Cloudinary (authenticated asset storage) |

---

## Architecture

```text
┌─────────────────────────────────────┐
│   Angular 21 SPA (Render / Vercel)  │
│  Guards • Interceptor • Theme • UI  │
└──────────────────┬──────────────────┘
                   │ HTTPS REST + FormData + HttpOnly Cookie (dms_token)
                   ▼
┌─────────────────────────────────────┐
│  Express 5 REST API (Render Web)    │
│ Auth • RBAC • Multer • AuditService │
└──────────┬───────────────┬──────────┘
           │               │ Cloudinary v2 SDK (Authenticated Stream / Delete)
           ▼               ▼
┌──────────────────┐ ┌────────────────────────┐
│ MongoDB Atlas M0 │ │   Cloudinary Storage   │
│ Users, Categories│ │ PDF/Images ('image'),  │
│ Documents, Logs  │ │ Office/EncPDF ('raw')  │
└──────────────────┘ └────────────────────────┘
```

### Project Structure

```text
Document-management-system/
├── render.yaml                          # Render Blueprint (Backend Web Service + Frontend Static Site)
├── backend/
│   ├── server.js                        # Server entrypoint, config validation, DB & Cloudinary ping
│   ├── package.json
│   ├── .env.example                     # Backend environment variable placeholders
│   └── src/
│       ├── app.js                       # Express app, trust proxy, CORS, middleware & routes
│       ├── config/                      # auth.js, cloudinary.js, database.js
│       ├── controllers/                 # Thin HTTP adapters
│       ├── middleware/                  # authMiddleware, rateLimitMiddleware, uploadMiddleware, errorHandler
│       ├── models/                      # User, Category, Document, AuditLog schemas & hooks
│       ├── routes/                      # Express API routers
│       ├── scripts/                     # seedAdmin.js, migrateLegacyDocuments.js
│       ├── services/                    # Business logic, aggregations, Cloudinary & Audit services
│       └── utils/                       # ApiError, fileValidation, tokenBlacklist
├── frontend/
│   ├── angular.json
│   ├── package.json
│   ├── vercel.json                      # Optional Vercel SPA fallback rewrite configuration
│   └── src/
│       ├── environments/                # environment.development.ts, environment.ts, environment.example.ts
│       └── app/
│           ├── app.routes.ts            # Protected & role-guarded lazy routes
│           ├── core/                    # Guards, interceptor, models, API/theme/toast services
│           ├── features/                # auth, dashboard, documents, upload, categories, users, activity-logs, not-found
│           └── shared/                  # Layout shell, theme toggle, modals, badges, icons, toasts
└── documentation/
    ├── api-documentation.md             # Endpoint specs, payloads, RBAC & error responses
    ├── planning.md                      # Architecture, schema design & implementation decisions
    ├── task-board.md                    # Phase & task tracking
    ├── ai-usage.md                      # AI assistance log & manual engineering decisions
    └── testing-results.md               # Executed checks, automated suites & limitations
```

---

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm**
- **MongoDB Atlas** cluster (M0 free tier works out of the box)
- **Cloudinary** account (free tier works out of the box)

---

## External Service Setup

### 1. MongoDB Atlas Setup
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with read/write privileges on your target database and record the username/password.
3. Under **Network Access**:
   - For local development, add your current IP address.
   - For Render hosting (which uses dynamic outbound IPs unless static egress IPs are purchased), add Render's published outbound IPs or `0.0.0.0/0` (paired with a strong unique password and TLS/SRV connection string).
4. Copy the **Drivers (Node.js)** `mongodb+srv://...` connection string into `MONGODB_URI`.
   - *Note*: `backend/src/config/database.js` automatically falls back DNS servers to `8.8.8.8` / `1.1.1.1` on Windows when local `c-ares` SRV resolution points at loopback.

### 2. Cloudinary Setup
1. Sign in to [Cloudinary Console](https://cloudinary.com/console) and copy your **Cloud Name**, **API Key**, and **API Secret** from the dashboard.
2. *(Important for Free Plan PDF Delivery)* Open **Settings → Security** in Cloudinary Console and check **Allow delivery of PDF and ZIP files** so uploaded PDF documents can be streamed for inline preview and download.
3. Never place `CLOUDINARY_API_SECRET` in frontend code or Git.

---

## Local Setup & Startup

### 1. Clone the Repository

```bash
git clone https://github.com/Pratikgabani/Document-management-system.git
cd Document-management-system
```

### 2. Configure Backend Environment Variables

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:

| Variable | Required | Description | Example / Default |
|---|---|---|---|
| `PORT` | No | Express HTTP server port | `5000` |
| `NODE_ENV` | Yes | Runtime environment (`development` or `production`) | `development` |
| `MONGODB_URI` | Yes | MongoDB Atlas SRV connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Yes | Signing secret (**minimum 16 characters**) | Strong random string |
| `JWT_EXPIRES_IN` | No | JWT and auth cookie expiration | `1d` |
| `CLIENT_URL` | Yes | Allowed frontend origin(s), comma-separated (trailing slashes stripped automatically) | `http://localhost:4200` |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud identifier | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key | `your_api_key` |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret | `your_api_secret` |
| `ADMIN_NAME` | For Seed | Initial Admin display name | `System Administrator` |
| `ADMIN_EMAIL` | For Seed | Initial Admin login email | `admin@example.com` |
| `ADMIN_PASSWORD` | For Seed | Initial Admin password (**minimum 8 characters**) | Strong password |
| `AUTH_RATE_LIMIT_MAX` | No | Max auth attempts per 15 min IP window | `20` |
| `PREVIEW_TOKEN_TTL_SECONDS` | No | Signed preview URL lifetime | `120` |

### 3. Seed the Initial Admin Account

From `backend/`, run the idempotent Admin seed script (reads `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` from `backend/.env`):

```bash
npm run seed:admin
```

*(Optional)* If upgrading legacy records created before `Document.uploadedBy` became a `User` ObjectId reference:

```bash
npm run migrate:documents
```

### 4. Start the Backend Server

```bash
npm run dev
```

Or without file watching:

```bash
npm start
```

Verify the API is healthy at `http://localhost:5000/api/health`. Default document categories (`Contracts`, `Invoices`, `Reports`, `HR`, `Other`) are automatically seeded if the `categories` collection is empty.

### 5. Configure & Start the Angular Frontend

In a second terminal:

```bash
cd frontend
npm install
npm start
```

- Development builds use [environment.development.ts](frontend/src/environments/environment.development.ts) (`apiBaseUrl: 'http://localhost:5000/api'`).
- Open `http://localhost:4200/` in your browser.

---

## Testing Instructions

### Frontend Unit, Component & Build Verification

```bash
cd frontend
npx ng test --watch=false
npx ng build
```

- `npx ng test --watch=false` runs the **Vitest** suite (`HttpTestingController` specs covering auth service, interceptor credentials & redirect handling, route guards, theme persistence, document preview/modal logic, activity logs, dashboard, categories, users, and upload components).
- `npx ng build` validates TypeScript compilation and outputs the production bundle to `frontend/dist/frontend/browser`.

### Backend Verification

Verify backend startup and health against configured MongoDB Atlas & Cloudinary:

```bash
cd backend
npm start
```

In a separate terminal:

```bash
curl http://localhost:5000/api/health
```

Full recorded test results, security checks, and known limitations are documented in [documentation/testing-results.md](documentation/testing-results.md).

---

## Production Deployment Guide (Render / Vercel)

Configured Render URLs:
- **Frontend**: `https://docvault-frontend-it8r.onrender.com`
- **Backend API**: `https://docvault-backend-l3s1.onrender.com/api` (Health check: `https://docvault-backend-l3s1.onrender.com/api/health`)

A root Blueprint is provided in [render.yaml](render.yaml), and optional Vercel SPA routing is configured in [frontend/vercel.json](frontend/vercel.json).

### Architecture Checklist

1. **Deploy Backend on Render (Web Service)**
   - **Root Directory**: `backend`
   - **Build Command**: `npm ci`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `JWT_EXPIRES_IN=1d`
     - `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
     - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
     - `CLIENT_URL` — set to your exact deployed frontend origin (`https://docvault-frontend-it8r.onrender.com`; comma-separated if supporting multiple domains such as `https://docvault-frontend-it8r.onrender.com,http://localhost:4200`).
   - After the first deploy connects to MongoDB, open the **Render Shell** for `dms-backend` and run:
     ```bash
     npm run seed:admin
     ```

2. **Point Angular Production Environment to Deployed Backend**
   - [environment.ts](frontend/src/environments/environment.ts) sets `apiBaseUrl` to `'https://docvault-backend-l3s1.onrender.com/api'` for production builds (`npm run build`). Keep [environment.development.ts](frontend/src/environments/environment.development.ts) on `'http://localhost:5000/api'` for local `ng serve`.

3. **Deploy Angular Frontend on Render (Static Site)** *(or Vercel)*
   - **Render Static Site** (`render.yaml`):
     - **Root Directory**: `frontend`
     - **Build Command**: `npm ci && npm run build`
     - **Publish Directory**: `dist/frontend/browser`
     - **Rewrite Rule**: `/*` → `/index.html` *(handles Angular client-side routes such as `/login`, `/dashboard`, `/documents`, `/activity-logs` directly on page refresh)*.
   - **Alternative — Vercel (`frontend/vercel.json`)**:
     - Set **Root Directory** to `frontend`; Vercel reads `frontend/vercel.json` (`outputDirectory: dist/frontend/browser`, SPA rewrite `/(.*) -> /index.html`).

4. **Cross-Origin Production Cookie & CORS Behavior**
   - In production (`NODE_ENV=production`), the Express backend sets `dms_token` with `httpOnly: true`, `secure: true`, and `sameSite: 'none'`, trusts Render's proxy (`app.set('trust proxy', 1)`), enables `credentials: true` CORS strictly for `CLIENT_URL`, and enforces exact `Origin`/`Referer` checks on state-changing requests.
   - Because separate `.onrender.com` (or `.vercel.app`) hostnames are cross-site under browser Public Suffix rules, client browsers must allow cross-site (`SameSite=None`) cookies during testing (or deploy frontend + API under the same custom domain / proxy).

---

## Documentation

- [API Documentation](documentation/api-documentation.md)
- [Architecture & Schema Planning](documentation/planning.md)
- [Task Board](documentation/task-board.md)
- [AI Usage Log](documentation/ai-usage.md)
- [Testing Results](documentation/testing-results.md)
