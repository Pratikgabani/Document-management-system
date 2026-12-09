# Testing Results

This file records actual executed verification commands and observed results. No test is marked as passed without execution.

---

## 1. Backend Reconciliation & Verification (MongoDB Atlas + Cloudinary)

**Command Executed**:
```powershell
node C:\Users\GABANI\.gemini\antigravity\brain\23ad4c37-6574-4e29-875b-0d3e58b6f058\scratch\test-backend-reconciled.js
```
**Result**: **PASS** (Exit code `0`, 21s against live MongoDB Atlas M0 and Cloudinary).

| Check | Expected Behavior | Observed Result |
|---|---|---|
| Repeatable Admin Seed | `node src/scripts/seedAdmin.js` creates Admin from env vars and avoids duplicates on rerun | **PASS** — Created on run 1; reported `already exists` on run 2 |
| Legacy Migration & Indexes | Drops stale indexes, migrates string `uploadedBy` to `User` ObjectId preserving metadata/Cloudinary fields, idempotent on rerun | **PASS** — Dropped 2 stale indexes, migrated synthetic legacy doc (`1/1`) preserving `cloudinaryPublicId`, `0` migrated on rerun |
| Last-Active-Admin Guard | Prevents deactivating or demoting the last active Admin (`400`) | **PASS** — Verified both `updateUserStatus` and `updateUserRole` reject with `400` |
| Registration & Bcrypt Hash | Forces `role: "user"`, rejects duplicate email (`409`), stores bcrypt hash (`$2...`), sets `HttpOnly` cookie, omits raw JWT from JSON body | **PASS** — Verified `201`, `409`, `$2...` in MongoDB, `Set-Cookie: ...; HttpOnly`, `data.token === undefined` |
| Login, `/api/auth/me` & CSRF | Validates password (`401` on wrong password), verifies `/auth/me` via cookie, rejects cross-origin state-changing cookie requests (`403`) | **PASS** — Verified `200`, `401`, and `403` CSRF rejection |
| User Management & Disabled User | Admin lists/searches/views users (`GET /api/users`, `GET /api/users/:id`); regular user blocked (`403`); disabled user receives `403` on login and `/me` | **PASS** — Verified `200` for Admin, `403` for regular user and deactivated account |
| Categories RBAC | Regular user blocked from `POST /api/categories` (`403`); Admin succeeds (`201`) | **PASS** — Verified `403` and `201` |
| Upload Validation (`415` / `413`) & SHA-256 | Rejects `.exe` (`415`), `>10 MB` (`413`), duplicate checksum (`409`); derives `uploadedBy` from JWT; stores in Cloudinary | **PASS** — Verified `415`, `413`, `409`, `201`, and populated `uploadedBy` (`name`, `email`) |
| Document Filters, Download & Delete RBAC | Filters by `fileType` and `uploadedBy`; unauthenticated download blocked (`401`); authenticated download matches bytes; ownership delete enforced | **PASS** — Verified all status codes, byte equality, and Cloudinary asset deletion |
| Dashboard API | `GET /api/dashboard/stats` returns live MongoDB aggregates | **PASS** — Verified `200` |
| Logout & Auth Rate Limiter | `POST /api/auth/logout` clears cookie and revokes JWT (`401` on replay); repeated `/api/auth/login` triggers `429` | **PASS** — Verified `401` after logout and `429 Too Many Requests` |

---

## 2. Frontend Production Build & Vitest Unit/Integration Suite

**Commands Executed**:
```powershell
cd d:\Document-management-system\frontend
npx ng build
npx ng test --watch=false
```

**Observed Results**:
- **`npx ng build`**: **PASS** (completed in `5.813s`; initial bundle `413.57 kB`, `89.51 kB` transfer size; lazy chunks built for all pages; 0 errors, 0 warnings).
- **`npx ng test --watch=false`**: **PASS** (`7` test files, `18` tests passed):
  - `src/app/core/services/auth.service.spec.ts` (4 tests): `withCredentials: true` on register/login/logout/`/me`, zero `localStorage` usage, role signals, deduplicated `/me`.
  - `src/app/core/interceptors/auth.interceptor.spec.ts` (4 tests): `withCredentials: true` on API requests, `401` redirect to `/login`, `/auth/me` loop prevention, deactivated `403` session cleanup.
  - `src/app/core/guards/auth.guard.spec.ts` (4 tests): `authGuard` session restoration via `/auth/me` and unauthenticated redirect, `guestGuard` redirect to `/dashboard`, `adminGuard` blocking regular users and allowing admins.
  - `src/app/shared/components/app-layout/app-layout.component.spec.ts` (2 tests): Sidebar hides `Categories` and `User Management` for regular users, displays authenticated user `name`/`email`/`role`, shows Admin links for admins.
  - `src/app/features/documents/documents-page.component.spec.ts` (2 tests): Regular users see Delete action only on their own documents; Admins can delete any document; populated uploader name/email rendered.
  - `src/app/features/users/users-page.component.spec.ts` (1 test): User table, self-protection, confirmation dialog, and `PATCH /api/users/:id/status`.
  - `src/app/app.spec.ts` (1 test): Root app creation.

---

## 3. Live Cross-Origin (`http://localhost:4200` -> `http://localhost:5000`) Integration Check

**Command Executed**:
```powershell
node C:\Users\GABANI\.gemini\antigravity\brain\23ad4c37-6574-4e29-875b-0d3e58b6f058\scratch\test-fullstack-cors-cookies.js
```
**Observed Results**:
- **PASS**: Angular dev server (`http://localhost:4200`) returned HTTP `200` SPA HTML across `/`, `/login`, `/register`, `/dashboard`, `/documents`, `/upload`, `/categories`, and `/users`.
- **PASS**: Backend CORS preflight (`OPTIONS /api/auth/login`) returned `Access-Control-Allow-Origin: http://localhost:4200` and `Access-Control-Allow-Credentials: true`.
- **PASS**: Full cookie-based lifecycle (`Origin: http://localhost:4200`) verified against live MongoDB Atlas and Cloudinary: register (`user`), `/auth/me` session restore, `403` on Admin routes, PDF upload, Admin login, `PATCH /api/users/:id/status` deactivation, `403` on deactivated user `/me`, document deletion, logout, and cleanup.

---

## 4. Interactive Chrome Browser Verification Status
- **Status**: **Not Executed (Blocked)**.
- **Reason**: Automated Chrome DevTools browser verification could not connect to Google Chrome (`Could not find DevToolsActivePort at C:\Users\GABANI\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` — Chrome remote debugging was not enabled on `chrome://inspect/#remote-debugging`).
- **Remaining Manual / Next Verification**: Open `http://localhost:4200` in Chrome (with backend running on port `5000`) or enable Chrome remote debugging to visually verify live DOM interactions and mobile responsiveness.
