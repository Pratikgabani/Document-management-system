# AI Usage & Engineering Review Log

This document records truthfully how AI coding assistance was used across the project, key problems encountered, and the manual checks and engineering corrections made.

---

## 1. AI Tools Used

- **Antigravity AI Coding Agent**: Used throughout Phases 1–6 to analyze `PROJECT_SPEC.md`, scaffold Angular 21 & Express 5 modules, write Mongoose schemas/services/controllers, build Tailwind CSS v4 UI components, generate Vitest and Node integration test scripts, perform security/deployment audits, and draft technical documentation.

---

## 2. Summary of AI-Assisted Work by Phase

1. **Phase 1 — Project Analysis & Scaffolding**
   - Initialized `frontend/` (Angular 21 standalone architecture + Tailwind CSS v4 + `@lucide/angular`) and `backend/` (Express 5 + Mongoose 9 + Multer 2 + Cloudinary v2).
   - Generated `.env.example`, environment configurations, initial `planning.md`, and `task-board.md`.

2. **Phase 2 & Reconciled Backend — Auth, Storage, RBAC & Audit Logging**
   - Implemented `User`, `Category`, `Document`, and immutable `AuditLog` Mongoose models.
   - Built `HttpOnly` cookie JWT authentication (`dms_token`), `bcryptjs` hashing, `express-rate-limit` on public auth routes, CORS + `Origin`/`Referer` CSRF protection, RBAC middleware (`authorizeRoles`), last-active-Admin safeguards, and SHA-256 duplicate detection.
   - Created `seedAdmin.js` (environment-driven, no hardcoded secrets) and `migrateLegacyDocuments.js` (idempotent string-to-ObjectId migration).

3. **Phase 3 & 4 — Angular UI, Preview, Themes & Activity Logs**
   - Built standalone pages and shared components (`LoginPageComponent`, `RegisterPageComponent`, `DashboardPageComponent`, `DocumentsPageComponent`, `UploadPageComponent`, `CategoriesPageComponent`, `UsersPageComponent`, `ActivityLogsPageComponent`, `DocumentDetailsModalComponent`, `ActivityLogDetailsModalComponent`, `AppLayoutComponent`).
   - Added centralized `ThemeService` (`dms_theme`), flash-free dark/light pre-boot script in `index.html`, and responsive mobile/desktop styling.

4. **Phase 5 & 6 Prep — Testing, Review & Deployment Config**
   - Authored Vitest specs across services, guards, interceptors, and components using `HttpTestingController`.
   - Executed live Node integration tests against MongoDB Atlas & Cloudinary, fixed preview & UI defects found during testing, and prepared `render.yaml`, `frontend/vercel.json`, and documentation.

---

## 3. Real Technical Issues Encountered & Resolved

| Issue Encountered | Root Cause | Resolution Applied |
|---|---|---|
| MongoDB Atlas SRV connection failure on Windows (`querySrv ECONNREFUSED`) | Node.js `c-ares` DNS resolver defaulting to `127.0.0.1` | Added automatic DNS server fallback (`8.8.8.8`, `1.1.1.1`) for `mongodb+srv://` URIs in `backend/src/config/database.js`. |
| Legacy documents failing `Document` save/index creation after User ObjectId refactor | Stale compound text index including string `uploadedBy` & non-ObjectId legacy fields | Created idempotent `migrateLegacyDocuments.js` to drop stale indexes, sync indexes, and map string uploaders safely without data loss. |
| PDF/Image inline previews failing in browser when stored as Cloudinary `raw` | All files forced to `resource_type: 'raw'` plus download attachments | Switched to file-type-aware resource mapping (`'image'` for PDF/PNG/JPG/JPEG with `'raw'` fallback for encrypted PDFs; `'raw'` for Office files) and short-lived document-bound `?pt=` preview URLs. |
| Angular preview modal re-fetching PDF iframe repeatedly | `effect()` in `DocumentDetailsModalComponent` tracked signal resets inside the same reactive context | Wrapped signal resets and `loadPreview()` inside `untracked()` with clean subscription teardown. |
| Trailing slash in `CLIENT_URL` or proxy header edge cases in production | Exact array match on `CLIENT_URL` & prefix `referer.startsWith(...)` check | Normalized trailing slashes in `getAllowedOrigins()`, upgraded `Referer` validation to parse exact `new URL(referer).origin`, and parsed first hop of `x-forwarded-proto`. |
| Static hosting SPA path mismatch for Angular 21 `@angular/build:application` | Angular outputs compiled static bundle under `dist/frontend/browser` rather than `dist/frontend` | Explicitly set `staticPublishPath: dist/frontend/browser` in `render.yaml` and `outputDirectory: dist/frontend/browser` in `frontend/vercel.json`. |
| Chrome DevTools MCP blocked during later UI runs | Chrome remote debugging (`DevToolsActivePort`) not enabled on host | Recorded live Chrome checks honestly as `Blocked` in `documentation/testing-results.md` while keeping full Vitest coverage green. |
| SheetJS plain-text fallback & Mammoth Node vs browser `unzip` differences | `XLSX.read` falls back to CSV on corrupt plain bytes; `mammoth` uses `options.buffer` in Node (`lib/unzip.js`) vs `options.arrayBuffer` in browser (`browser/unzip.js`); `@xmldom` rejected XML missing space before `/>` in inline test fixtures | Added Excel container signature checks in `office-preview.utils.ts`, dual `{ arrayBuffer, buffer }` input support for `mammoth`, dynamic lazy chunking + `allowedCommonJsDependencies`, and strict `DOMPurify` XSS filtering. |

---

## 4. Manual Engineering & Deployment Actions

- **Environment & Secrets**: MongoDB Atlas credentials, JWT secrets, Cloudinary API keys, and initial Admin credentials are managed exclusively outside Git (`backend/.env` and Render environment settings).
- **External Service Configuration**: MongoDB Atlas cluster/network rules, Cloudinary PDF security checkbox (`Allow delivery of PDF and ZIP files`), and Render/Vercel dashboard linkage remain under manual operator control unless deployment CLI credentials are provided.
- **Verification Discipline**: All claims in `README.md` and `documentation/testing-results.md` reflect commands, builds, and HTTP checks actually executed and inspected directly in this workspace.
