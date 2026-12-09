# Document Management System — Project Planning & Schema Design

## 1. Requirement Understanding

### Objective
Build a full-stack, authenticated Document Management System (DMS) for the **Spreadme AI-Driven Development Test** that enables authenticated users to upload, categorize, search, filter, sort, paginate, inspect metadata, preview, download, and manage documents, while Administrators manage categories and users.

### Reconciliation Summary (Original Brief vs. Updated `PROJECT_SPEC.md`)
1. **Database Choice**: Original assignment brief permits MongoDB or MySQL with optional Users; `PROJECT_SPEC.md` standardizes on **MongoDB Atlas (M0 free tier)** with Mongoose (`Users`, `Categories`, and `Documents` collections).
2. **Authentication & RBAC**: Added `User` model, `bcryptjs` password hashing, JWT authentication via `HttpOnly` cookies (with Bearer fallback for API testing and Origin/Referer CSRF protection on state-changing cookie requests), rate limiting on login/registration, and strict role-based authorization (`admin` vs. `user`).
3. **Cloudinary `raw` Delivery**: All uploaded documents are stored in Cloudinary as `resource_type: 'raw'` with `type: 'authenticated'` and streamed through backend `/download` and `/preview` endpoints using short-lived signed URLs so secrets and raw storage URLs never reach the browser.
4. **Legacy Document Migration**: `Document.uploadedBy` evolved from a free-text `String` to a required `ObjectId` referencing `User`. A non-destructive, idempotent migration script (`npm run migrate:documents`) maps legacy records by name/email or falls back to the seeded active Admin account without deleting files or metadata.

---

## 2. Application Architecture & Major Modules

```
[Angular 21 SPA (Vercel)]
        │  HTTPS / REST (HttpOnly Cookie + Credentials / FormData / Blob)
        ▼
[Express REST API (Render)] ──► [MongoDB Atlas M0] (Users, Categories, Documents)
        │
        └──► [Cloudinary Free Plan] (Authenticated Raw Binary Assets)
```

### Backend Modules (`backend/src/`)
- `config/`: `database.js` (Atlas connection, Windows DNS SRV fallback, default category seed), `cloudinary.js` (SDK init & ping), `auth.js` (JWT config, cookie options, allowed origins).
- `models/`: `User.js`, `Category.js`, `Document.js`, `AuditLog.js`.
- `middleware/`: `authMiddleware.js` (`authenticate`, `authorizeRoles`, CSRF origin check, suspicious auth auditing), `rateLimitMiddleware.js` (auth brute-force protection), `uploadMiddleware.js` (Multer temp storage, 10 MB limit, extension/MIME filter), `errorHandler.js` (centralized error mapping + temp file cleanup).
- `services/`: `authService.js`, `userService.js`, `categoryService.js`, `documentService.js`, `cloudinaryService.js`, `dashboardService.js`, `auditService.js`.
- `controllers/` & `routes/`: Thin HTTP adapters for `/api/auth`, `/api/users`, `/api/categories`, `/api/documents`, `/api/dashboard`, and `/api/audit-logs`.
- `scripts/`: `seedAdmin.js` (env-driven Admin bootstrap) and `migrateLegacyDocuments.js` (idempotent schema & index migration).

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

**Seeded Defaults** (when empty): `Contracts`, `Invoices`, `Reports`, `HR`, `Other`.

### C. `Documents` Collection
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, trimmed, max 150 chars |
| `description` | String | Optional, trimmed, max 1000 chars |
| `category` | ObjectId | Required, ref `'Category'`, indexed |
| `uploadedBy` | ObjectId | Required, ref `'User'`, indexed (derived from JWT on upload) |
| `originalFileName` | String | Required, sanitized basename |
| `fileType` | String | Required, uppercase extension (`PDF`, `DOC`, `DOCX`, `XLS`, `XLSX`, `PNG`, `JPG`, `JPEG`) |
| `mimeType` | String | Required, lowercase MIME type |
| `fileSize` | Number | Required (bytes, max 10 MB) |
| `checksum` | String | Required, **unique index** (SHA-256 hex digest) |
| `cloudinaryPublicId` | String | Required, omitted from API DTOs |
| `cloudinaryAssetId` | String | Required, omitted from API DTOs |
| `cloudinaryResourceType` | String | Required (`'raw'`), omitted from API DTOs |
| `cloudinaryDeliveryType` | String | Required (`'authenticated'`), omitted from API DTOs |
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
| `createdAt` | Date | Immutable timestamp (`default: Date.now`), indexed descending |

**Indexes & Immutability**:
- `{ createdAt: -1 }`, `{ user: 1, createdAt: -1 }`, `{ entityType: 1, createdAt: -1 }`, `{ action: 1, createdAt: -1 }`, plus `status` single index.
- Mongoose pre-hooks block `save` on existing docs, `updateOne`, `updateMany`, `replaceOne`, `findOneAndUpdate`, `deleteOne`, `deleteMany`, and `findOneAndDelete` (`403`).

---

## 4. Data Flow & Security Strategy

### Authentication & Session Flow
1. User registers (`POST /api/auth/register` — forced `role: 'user'`) or logs in (`POST /api/auth/login`), rate-limited to 20 attempts per 15 min window.
2. Backend validates credentials with `bcryptjs`, verifies `isActive: true`, signs JWT with `JWT_SECRET`, and sets an `HttpOnly` cookie (`dms_token`, `SameSite=Lax` in dev, `SameSite=None; Secure` in prod). Raw JWTs are never returned in JSON bodies.
3. State-changing cookie requests validate `Origin`/`Referer` against `CLIENT_URL`.
4. `POST /api/auth/logout` revokes the JWT in memory and clears the cookie.

### Upload, Download & Delete Consistency
- **Upload**: Multer temp file (`os.tmpdir()`, UUID name) -> validate extension + MIME + 10 MB -> SHA-256 checksum -> reject duplicate (`409`) -> Cloudinary `raw`/`authenticated` upload -> MongoDB save (compensating Cloudinary delete on DB failure) -> `finally` temp file cleanup.
- **Download/Preview**: Backend verifies JWT, builds a 2-minute signed Cloudinary URL, and streams bytes with `Content-Disposition` (`attachment` or `inline`).
- **Delete**: Verifies `admin` or `doc.uploadedBy === req.user._id` (`403` otherwise) -> deletes Cloudinary asset first -> deletes MongoDB record only when Cloudinary deletion succeeds (or reports asset already absent).

---

## 5. Milestones & Implementation Decisions
- **Phase 1**: Project scaffolding & tooling (Done).
- **Phase 2**: Backend foundation, auth, RBAC, Cloudinary, categories, documents, dashboard, user management, and migration reconciliation (Done).
- **Phase 3/4**: Angular standalone UI (`frontend/` implemented with Bearer token interceptor; next step: align Angular `AuthService` & interceptor with `HttpOnly` cookie credentials + `PATCH /api/users/:id/status|role`).
- **Phase 5/6**: Full-stack integration testing & Render/Vercel deployment.
