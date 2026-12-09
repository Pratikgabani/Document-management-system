# DocVault — Document Management System

A full-stack Document Management System built with **Angular 21**, **Node.js / Express**, **MongoDB Atlas (Mongoose)**, and **Cloudinary**. Authenticated users can upload, search, filter, preview, download, and manage documents, while Administrators manage categories, user accounts, and immutable activity audit logs.

---

## Key Features

- **Authentication & Role-Based Access Control (RBAC)**
  - Registration, login, logout, and session restoration (`GET /api/auth/me`) using `bcryptjs` password hashing and JWTs stored in an **`HttpOnly` cookie** (`dms_token`).
  - Public registration always assigns the `user` role; the initial `admin` account is provisioned securely via an environment-driven CLI seed script.
  - Rate limiting on login/registration (`20` requests per `15`-minute window), CSRF `Origin`/`Referer` validation on state-changing cookie requests, token revocation on logout, and disabled-account enforcement.
  - Permissions:
    - **Admin**: Full access to dashboard, document upload/view/preview/download, delete any document, manage categories, manage users (status & role with last-active-Admin safeguards), and inspect activity logs.
    - **Regular User**: Upload, view, search, preview, and download documents, and delete only their own uploaded documents.

- **Document Storage, Deduplication & Previews**
  - Supports `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, and `.jpeg` up to **10 MB**.
  - Streaming **SHA-256** checksum computation rejects duplicate files (`409 Conflict`).
  - Stored permanently in Cloudinary (`type: 'authenticated'`) using file-type-aware resource handling (`resource_type: 'image'` for PDF/PNG/JPG/JPEG with automatic `'raw'` fallback for encrypted PDFs; `resource_type: 'raw'` for DOC/DOCX/XLS/XLSX).
  - Compensating Cloudinary rollback on database save errors and temporary upload cleanup after every request.
  - **Inline Preview & Secure Download**: Streams authenticated assets through the backend so Cloudinary secrets and private URLs never reach the browser. Supports inline modal preview for PDFs and images (using short-lived, document-bound signed preview URLs) and provides download fallbacks for Office files.

- **Dashboard, Categories, Users & Audit Logs**
  - **Dashboard**: Real-time totals (documents, uploads this month, categories, storage used), category distribution, recent documents, plus an Admin-only **Recent Activity** feed.
  - **Categories**: Alphabetical listing with live `documentCount` (seeds `Contracts`, `Invoices`, `Reports`, `HR`, `Other` when empty) and Admin CRUD with deletion protection for in-use categories.
  - **User Management (Admin)**: Search/filter users and toggle active status or role while preventing self-lockout and deactivation/demotion of the last active Admin.
  - **Immutable Audit Logs (Admin)**: Tracks authentication, document, category, and user lifecycle events with server-side search, filters, date ranges, pagination, and a sanitized detail inspection modal.

- **Modern Angular UI & Theme Support**
  - Standalone components, Reactive Forms, Tailwind CSS v4, and `@lucide/angular` icons.
  - Persistent **Light Mode** and **Dark Mode** (`localStorage` key `dms_theme` with system-preference fallback and flash-free initialization).
  - Responsive sidebar, table, card, upload dropzone, and modal layouts across desktop, tablet, and mobile screens.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Angular 21, TypeScript, Angular Router, Reactive Forms, RxJS, Tailwind CSS v4, Lucide Icons (`@lucide/angular`), Vitest 4 |
| **Backend** | Node.js, Express 5, Mongoose 9, Multer 2, Cloudinary SDK v2, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `express-rate-limit`, `dotenv` |
| **Database & Storage** | MongoDB Atlas, Cloudinary |

---

## Project Structure

```text
Document-management-system/
├── backend/
│   ├── server.js                        # Server entrypoint, config & DB/Cloudinary checks
│   ├── .env.example                     # Backend environment variable template
│   └── src/
│       ├── app.js                       # Express app, CORS, middleware & route mounting
│       ├── config/                      # auth.js, cloudinary.js, database.js
│       ├── controllers/                 # Thin HTTP request/response handlers
│       ├── middleware/                  # auth, rateLimit, upload (Multer), errorHandler
│       ├── models/                      # User, Category, Document, AuditLog schemas
│       ├── routes/                      # Express REST API routers
│       ├── scripts/                     # seedAdmin.js, migrateLegacyDocuments.js
│       ├── services/                    # Business logic & Cloudinary integration
│       └── utils/                       # ApiError, fileValidation, tokenBlacklist
├── frontend/
│   ├── angular.json
│   └── src/
│       ├── environments/                # environment.development.ts, environment.ts, .example.ts
│       └── app/
│           ├── app.routes.ts            # Guarded standalone Angular routes
│           ├── core/                    # Guards, HTTP credentials/error interceptor, models, services
│           ├── features/                # auth, dashboard, documents, upload, categories, users, activity-logs
│           └── shared/                  # Layout shell, theme toggle, modals, icons, badges, toasts
└── documentation/
    ├── api-documentation.md             # REST API reference & RBAC rules
    ├── planning.md                      # Architecture, schemas & design notes
    ├── task-board.md                    # Implementation phases & task tracking
    └── testing-results.md               # Verified backend & frontend test reports
```

---

## Prerequisites

- **Node.js** (LTS recommended) and **npm**
- **MongoDB Atlas** connection string (or compatible MongoDB instance)
- **Cloudinary** account (`Cloud Name`, `API Key`, and `API Secret`)

> **Cloudinary Free Plan Note (PDF Delivery):** If uploaded PDFs fail to stream for preview or download on a free Cloudinary account, enable **Allow delivery of PDF and ZIP files** under **Cloudinary Console → Settings → Security**.

---

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd Document-management-system
```

### 2. Configure the Backend

Install dependencies and create `backend/.env` from `backend/.env.example`:

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and set your values:

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Backend HTTP port | `5000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Secret for signing JWTs (**minimum 16 chars**) | `replace_with_a_long_random_secret` |
| `JWT_EXPIRES_IN` | JWT & cookie lifetime | `1d` |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated | `http://localhost:4200` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `your_api_key` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `your_api_secret` |
| `ADMIN_NAME` | Seed script initial Admin display name | `System Administrator` |
| `ADMIN_EMAIL` | Seed script initial Admin email | `admin@example.com` |
| `ADMIN_PASSWORD` | Seed script Admin password (**minimum 8 chars**) | `replace_with_a_strong_password` |

### 3. Seed the Initial Admin Account

From inside `backend/` (safe and idempotent — re-running will not create duplicate Admins):

```bash
npm run seed:admin
```

*(Optional)* If migrating existing database records that predate the `User` `ObjectId` schema for `Document.uploadedBy`:

```bash
npm run migrate:documents
```

### 4. Start the Backend Server

```bash
npm run dev
```

Or for non-watch startup:

```bash
npm start
```

The API listens on `http://localhost:5000` by default and exposes a health endpoint at `GET /api/health`.

### 5. Configure & Start the Frontend

Open a second terminal, install frontend dependencies, verify `frontend/src/environments/environment.development.ts` points to your backend (`http://localhost:5000/api`), and start Angular:

```bash
cd frontend
npm install
npm start
```

Navigate to `http://localhost:4200/` in your browser.

---

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Start Express server with `nodemon`
- `npm start` — Start Express server with `node server.js`
- `npm run seed:admin` — Seed or reactivate the configured Admin account from `.env`
- `npm run migrate:documents` — Idempotently map legacy string `uploadedBy` documents to `User` references and sync indexes

### Frontend (`frontend/`)
- `npm start` — Start Angular dev server (`ng serve` on `http://localhost:4200/`)
- `npm run build` — Build production bundle into `frontend/dist/`
- `npm test` — Run unit & component test suite with Vitest (`ng test`)

---

## API & Application Routes Summary

### Backend REST API (`/api`)
- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Documents**: `GET /api/documents`, `POST /api/documents`, `GET /api/documents/:id`, `GET /api/documents/:id/preview`, `GET /api/documents/:id/download`, `DELETE /api/documents/:id`
- **Categories**: `GET /api/categories` *(authenticated)*; `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` *(Admin)*
- **Dashboard**: `GET /api/dashboard/stats`
- **Users *(Admin)***: `GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id/status`, `PATCH /api/users/:id/role`
- **Audit Logs *(Admin, Read-Only)***: `GET /api/audit-logs`

### Frontend Routes
- Public (Guest only): `/login`, `/register`
- Authenticated: `/dashboard`, `/documents`, `/upload`
- Admin only: `/categories`, `/users`, `/activity-logs`

---

## Documentation

Detailed references are available in the `documentation/` directory:

- [API Documentation](documentation/api-documentation.md)
- [Architecture & Schema Planning](documentation/planning.md)
- [Task Board](documentation/task-board.md)
- [Testing Results](documentation/testing-results.md)
