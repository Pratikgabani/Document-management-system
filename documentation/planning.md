# Document Management System — Project Planning & Schema Design

## 1. Requirement Understanding

### Objective
Build a full-stack, authenticated Document Management System (DMS) for the **Spreadme AI-Driven Development Test** that enables authenticated users to upload, categorize, search, filter, sort, paginate, inspect metadata, preview, download, and manage documents, while Administrators manage categories, user accounts, and immutable activity logs.

### Implementation Decisions (Original Brief + Specification)
1. **Database**: **MongoDB Atlas (M0 free tier)** with Mongoose managing `Users`, `Categories`, `Documents`, and `AuditLogs` collections.
2. **Authentication & RBAC**: Implemented `User` model, `bcryptjs` password hashing (salt rounds `12`), JWT authentication delivered via **`HttpOnly` cookie** (`dms_token`, with Bearer header fallback for API testing), rate limiting on public auth endpoints (`20` requests / `15` min window), exact `Origin`/`Referer` CSRF mitigation on state-changing cookie requests, token revocation on logout, and strict RBAC (`admin` vs. `user`).
3. **File-Type-Aware Cloudinary Delivery**:
   - `PDF`, `PNG`, `JPG`, `JPEG` assets are uploaded as `resource_type: 'image'`, `type: 'authenticated'` (with automatic fallback to `resource_type: 'raw'` when encrypted/password-protected PDFs cannot be rasterized).
   - `DOC`, `DOCX`, `XLS`, `XLSX` assets are uploaded as `resource_type: 'raw'`, `type: 'authenticated'`.
   - Downloads and previews stream securely through authenticated backend endpoints (`/api/documents/:id/download` and `/api/documents/:id/preview`) using short-lived signed Cloudinary URLs so credentials and private asset URLs never reach the browser. Both legacy `raw` and new `image`-type assets remain previewable and downloadable.
4. **Legacy Document Migration**: `Document.uploadedBy` evolved from a string to a required `ObjectId` referencing `User`. An idempotent migration script (`npm run migrate:documents`) resolves legacy records to matching users (or falls back to the seeded Admin) and synchronizes collection indexes without deleting files or metadata.

---

## 2. Application Architecture & Major Modules

```text
[Angular 21 SPA (Render Static / Vercel)]
        │  HTTPS REST (HttpOnly Cookie + Credentials / FormData / Blob)
        ▼
[Express 5 REST API (Render Web Service)] ──► [MongoDB Atlas M0] (Users, Categories, Documents, AuditLogs)
        │
        └──► [Cloudinary Free Plan] (Authenticated Assets: 'image' / 'raw')
```

### Backend Modules (`backend/src/`)
- `config/`: `database.js` (Atlas connection, Windows DNS SRV fallback, default category seed), `cloudinary.js` (SDK init & ping), `auth.js` (JWT config, origin normalization, proxy-aware cookie options, allowed origins).
- `models/`: `User.js`, `Category.js`, `Document.js`, `AuditLog.js`.
- `middleware/`: `authMiddleware.js` (`authenticate`, `authenticatePreview`, `authorizeRoles`, CSRF `Origin`/`Referer` check, suspicious auth auditing), `rateLimitMiddleware.js` (`authRateLimiter`), `uploadMiddleware.js` (Multer `os.tmpdir()` UUID staging, 10 MB limit, extension + MIME validation), `errorHandler.js` (centralized error mapping + temp file cleanup).
- `services/`: `authService.js`, `userService.js`, `categoryService.js`, `documentService.js`, `cloudinaryService.js`, `dashboardService.js`, `auditService.js`.
- `controllers/` & `routes/`: Thin HTTP adapters for `/api/auth`, `/api/users`, `/api/categories`, `/api/documents`, `/api/dashboard`, and `/api/audit-logs`.
- `utils/`: `ApiError.js`, `fileValidation.js`, `tokenBlacklist.js`.
- `scripts/`: `seedAdmin.js` (env-driven Admin bootstrap) and `migrateLegacyDocuments.js` (idempotent schema & index migration).

### Frontend Modules (`frontend/src/app/`)
- `core/`: `authGuard`, `guestGuard`, `adminGuard`, `authInterceptor` (attaches `withCredentials: true`, handles `401`/deactivated `403` redirects cleanly), strongly typed models, `AuthService`, `DocumentService`, `CategoryService`, `DashboardService`, `UserService`, `AuditLogService`, `ThemeService` (`dms_theme`), and `ToastService`.
- `features/`: `auth` (`/login`, `/register`), `dashboard` (`/dashboard` with Admin `Recent Activity`), `documents` (`/documents`), `upload` (`/upload`), `categories` (`/categories`, Admin), `users` (`/users`, Admin), `activity-logs` (`/activity-logs`, Admin), and `not-found`.
- `shared/`: `AppLayoutComponent` (fixed-bottom sidebar profile & sign-out, mobile drawer, header breadcrumbs), `ThemeToggleComponent`, `DocumentDetailsModalComponent` (inline PDF iframe & zoomable image preview + Office fallback), `ActivityLogDetailsModalComponent`, `ConfirmDialogComponent`, `FileTypeIconComponent`, `FileTypeBadgeComponent`, `ToastContainerComponent`.

---

## 3. Database Schema Design (MongoDB / Mongoose)

### A. `Users` Collection
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, 2–80 chars |
| `email` | String | Required, **unique index**, lowercase, trimmed, regex-validated |
| `password` | String | Required, min 8 chars, `select: false`, `bcryptjs` hash (cost 12) |
| `role` | String | Enum `['admin', 'user']`, default `'user'` |
| `isActive` | Boolean | Default `true` |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

### B. `Categories` Collection
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, **unique index** (case-insensitive check on write), max 60 chars |
| `description` | String | Optional, trimmed, max 250 chars |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

**Seeded Defaults** (when collection is empty): `Contracts`, `Invoices`, `Reports`, `HR`, `Other`.

### C. `Documents` Collection
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, max 150 chars |
| `description` | String | Optional, trimmed, max 1000 chars |
| `category` | ObjectId | Required, ref `'Category'`, indexed |
| `uploadedBy` | ObjectId | Required, ref `'User'`, indexed (derived exclusively from verified JWT) |
| `originalFileName` | String | Required, sanitized basename |
| `fileType` | String | Required, uppercase extension (`PDF`, `DOC`, `DOCX`, `XLS`, `XLSX`, `PNG`, `JPG`, `JPEG`) |
| `mimeType` | String | Required, lowercase MIME type |
| `fileSize` | Number | Required (bytes, max 10 MB) |
| `checksum` | String | Required, **unique index** (SHA-256 hex digest) |
| `cloudinaryPublicId` | String | Required, omitted from API DTOs |
| `cloudinaryAssetId` | String | Required, omitted from API DTOs |
| `cloudinaryResourceType` | String | Required (`'image'` or `'raw'`), omitted from API DTOs |
| `cloudinaryDeliveryType` | String | Required (`'authenticated'`), omitted from API DTOs |
| `cloudinaryFormat` | String | Optional Cloudinary format string, omitted from API DTOs |
| `secureUrl` | String | Optional internal ref, `select: false` |
| `uploadedAt` | Date | Default `Date.now`, indexed descending (`{ uploadedAt: -1 }`) |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

**Indexes**:
- `checksum`: `{ unique: true }`
- `category`: `{ category: 1 }`
- `uploadedBy`: `{ uploadedBy: 1 }`
- `uploadedAt`: `{ uploadedAt: -1 }`
- Text index: `{ name: 'text', description: 'text' }`

### D. `AuditLogs` Collection (Immutable)
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `user` | ObjectId | Nullable ref `'User'`, indexed |
| `actorName` | String | Snapshot at event time (default `'Anonymous'`) |
| `actorEmail` | String | Snapshot lowercase email (nullable) |
| `actorRole` | String | Enum `['admin', 'user', 'anonymous']` |
| `action` | String | Required enum (`LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT_SUCCESS`, `REGISTER_SUCCESS`, `SUSPICIOUS_AUTH`, `DOCUMENT_*`, `CATEGORY_*`, `USER_*`), indexed |
| `entityType` | String | Required enum `['document', 'category', 'user', 'authentication']`, indexed |
| `entityId` | ObjectId | Nullable affected resource ObjectId |
| `entityName` | String | Resource display name snapshot |
| `description` | String | Required human-readable event summary |
| `status` | String | Required enum `['success', 'failed']`, indexed |
| `ipAddress` | String | Sanitized client IP |
| `userAgent` | String | Sanitized client User-Agent (capped at 300 chars) |
| `metadata` | Mixed | Sanitized non-sensitive key-value metadata (strips secrets, tokens, passwords, private URLs) |
| `createdAt` | Date | Immutable timestamp (`default: Date.now`), indexed |

**Indexes & Immutability**:
- `{ createdAt: -1 }`, `{ user: 1, createdAt: -1 }`, `{ entityType: 1, createdAt: -1 }`, `{ action: 1, createdAt: -1 }`, plus `createdAt` and `status` single indexes.
- Mongoose pre-hooks block `save` on existing docs, `updateOne`, `updateMany`, `replaceOne`, `findOneAndUpdate`, `deleteOne`, `deleteMany`, and `findOneAndDelete` (`403`).

---

## 4. Data Flow & Security Strategy

### Authentication & Session Flow
1. User registers (`POST /api/auth/register` — forced `role: 'user'`) or logs in (`POST /api/auth/login`), rate-limited to 20 attempts per 15-minute window.
2. Backend validates credentials with `bcryptjs`, verifies `isActive: true`, signs JWT with `JWT_SECRET`, and sets an `HttpOnly` cookie (`dms_token`, `SameSite=Lax` in development, `SameSite=None; Secure` in production behind proxy). Raw JWTs are never returned in JSON bodies.
3. Angular attaches `withCredentials: true` via `authInterceptor`, never stores tokens in `localStorage`, and restores sessions via `GET /api/auth/me`.
4. State-changing cookie requests validate exact `Origin`/`Referer` origin equality against the normalized `CLIENT_URL` allowlist.
5. `POST /api/auth/logout` revokes the JWT in memory and clears the cookie.

### Upload, Preview, Download & Delete Consistency
- **Upload**: Multer temp file (`os.tmpdir()`, UUID name) → validate extension + MIME + 10 MB → compute SHA-256 checksum → reject duplicate (`409`) → upload to Cloudinary (`authenticated`, file-type-aware `'image'`/`'raw'`) → save MongoDB document (compensating Cloudinary delete on DB failure) → `finally` temp file cleanup → record `DOCUMENT_UPLOAD` audit event.
- **Preview & Download**: `?format=json` verifies JWT and issues a short-lived (default 120s), `(userId, docId)`-bound `?pt=` token for `PDF`, `PNG`, `JPG`, `JPEG`, `DOCX`, `XLSX`, and `XLS` (`previewMode`: `'pdf' | 'image' | 'docx' | 'spreadsheet'`; legacy `.doc` returns `'unsupported'`). Stream delivery validates JWT or `?pt=`, opens a 2-minute signed Cloudinary download stream, pipes bytes with `Content-Disposition` (`inline` or `attachment`), and records `DOCUMENT_DOWNLOAD` audit events on download initiation only. Angular dynamically lazy-loads `xlsx` (SheetJS) for `.xlsx`/`.xls` tabbed grid previews and `mammoth` + `DOMPurify` for XSS-sanitized `.docx` HTML previews.
- **Delete**: Captures snapshot → verifies `admin` or `doc.uploadedBy === req.user._id` (`403` otherwise) → deletes Cloudinary asset first → removes MongoDB record only on Cloudinary `'ok'` / `'not found'` → records `DOCUMENT_DELETE` audit event with final outcome.

---

## 5. Milestones & Implementation Status
- **Phase 1 — Project Scaffolding & Tooling**: **Done** (Angular 21 + Tailwind CSS v4 + Express 5 + documentation skeleton).
- **Phase 2 — Backend Auth, Models, Cloudinary & RBAC**: **Done** (`User`, `Category`, `Document`, `seedAdmin.js`, `migrateLegacyDocuments.js`, file-type-aware previews, RBAC guards).
- **Phase 3/4 — Angular Standalone UI, Themes & Audit Logging**: **Done** (`HttpOnly` cookie auth integration, dashboard stats, document library/filters/preview/upload, Admin category & user management, Light/Dark mode, SaaS UI refinement, immutable backend `AuditLog`, Admin Activity Logs UI & Dashboard Recent Activity).
- **Phase 5 — Integration Testing & Documentation**: **Done** (backend integration/failure/preview/audit suites, Vitest Angular suite, production build, and complete documentation suite).
- **Phase 6 — Production Deployment Configuration**: **Configured (`render.yaml`, `frontend/vercel.json`, CORS/proxy hardening)**; live Render/Vercel cloud provisioning depends on external account access.
