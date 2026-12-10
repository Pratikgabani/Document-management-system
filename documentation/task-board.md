# Development Task Board

Status Legend: `Todo` | `In Progress` | `Done` | `Blocked`

| # | Task | Phase | Status | Notes |
|---|---|---|---|---|
| 1 | Inspect workspace, specs, and scaffold Angular + Express apps | Phase 1 | Done | Angular 21 + Tailwind v4 + Express 5 initialized and verified |
| 2 | Configure MongoDB Atlas, Mongoose models (`User`, `Category`, `Document`), and seed scripts | Phase 2 | Done | Includes `seed:admin` and `migrate:documents` scripts |
| 3 | Implement JWT authentication (`HttpOnly` cookies), bcrypt hashing, rate limiting, and RBAC middleware | Phase 2 | Done | `/api/auth/register`, `/login`, `/logout`, `/me`, `authorizeRoles`, CSRF origin check |
| 4 | Configure Cloudinary `raw` / `authenticated` upload, signed streaming download/preview, and safe delete | Phase 2 | Done | Verified with live Cloudinary account; includes DB-failure rollback & temp cleanup |
| 5 | Implement Document APIs with SHA-256 duplicate detection, uploader `ObjectId` ref, search, filters, and pagination | Phase 2 | Done | Supports `search`, `category`, `fileType`, `uploadedBy`, `sortBy`, `order`, `page`, `limit` |
| 6 | Implement Category CRUD APIs with Admin-only write protection and in-use deletion guard | Phase 2 | Done | `GET` authenticated; `POST`/`PUT`/`DELETE` Admin only |
| 7 | Implement Dashboard aggregation API (`GET /api/dashboard/stats`) | Phase 2 | Done | Real MongoDB counts, monthly stats, storage sum, recent docs, category distribution |
| 8 | Implement Admin User Management APIs with last-active-admin protection | Phase 2 | Done | `GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id/status`, `PATCH /api/users/:id/role` |
| 9 | Build Angular frontend pages, services, guards, and role-based UI | Phase 4 | Done | `AuthService` (`withCredentials: true`, no `localStorage`), interceptor, guards, role-based nav, `UsersPageComponent`, `DocumentsPageComponent` format filter, `NotFoundPageComponent`, app-wide Dark/Light Mode (`ThemeService`, `ThemeToggleComponent`), and Linear/Stripe SaaS UI/UX redesign |
| 10 | Run full-stack UI + API integration tests & production builds | Phase 5 | Done | Phases 1–7 backend/Cloudinary/failure E2E, live preview suite, `ng build`, and 15 Angular Vitest suites (`38` tests) passed; live Chrome DevTools walkthrough of the redesigned Dark/Light UI awaits `chrome://inspect/#remote-debugging` |
| 11 | Implement backend & Angular frontend Audit Logging / Activity Logs (`AuditLog`, `GET /api/audit-logs`, `/activity-logs`, Dashboard Recent Activity) | Phase 5 | Done | Immutable backend `AuditLog`, Admin `GET /api/audit-logs`, Angular `AuditLogService`, Admin-only `ActivityLogsPageComponent`, `ActivityLogDetailsModalComponent`, Dashboard `Recent Activity`, docs updated; `ng build` (`502.10 kB`) & `42` Vitest tests (`17` files) + live backend tests passed |
| 12 | Complete `README.md`, `ai-usage.md`, `planning.md`, `api-documentation.md`, and `testing-results.md` | Phase 5 | Done | Root `README.md`, `documentation/ai-usage.md`, `planning.md`, `api-documentation.md`, `testing-results.md`, and `task-board.md` updated and verified against codebase & latest test runs |
| 13 | Configure Render / Vercel deployment files and verify cloud deployment | Phase 6 | Blocked | Production CORS/proxy hardening, `render.yaml`, and `frontend/vercel.json` completed and locally verified; live cloud deployment awaits operator Render/Vercel login & production URL linkage |
| 14 | Implement browser-based `.xlsx`, `.xls`, and `.docx` preview with SheetJS, Mammoth & DOMPurify | Phase 5 | Done | Backend `/preview` extended cleanly (`spreadsheet` / `docx`, `.doc` unsupported fallback, zero download audit spam); frontend lazy chunks + `SpreadsheetPreviewComponent` + `DocxPreviewComponent` + `office-preview.utils.ts` implemented; `53` Vitest tests (`18` files) & live Atlas/Cloudinary E2E passed (Chrome DevTools blocked on remote debugging) |
