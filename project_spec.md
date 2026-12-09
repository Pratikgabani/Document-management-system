# Document Management System — Project Specification

**Project:** Document Management System for Spreadme  
**Architecture:** Angular frontend + Node.js/Express backend + MongoDB + Cloudinary  
**Purpose:** Build a complete, functional, responsive document management application suitable for assessment and demonstration.

---

## 1. Instructions for the AI coding agent

Before writing code:

1. Inspect the complete existing repository and the original assignment brief, if it is present in the workspace.
2. Read this file fully and treat it as the source of truth for implementation.
3. Compare the assignment brief with this specification. If a requirement conflicts, follow the original assignment and clearly document the difference.
4. Create or update `documentation/planning.md`, `documentation/task-board.md`, `documentation/api-documentation.md`, `documentation/ai-usage.md`, and `documentation/testing-results.md`.
5. Work in small phases. Do not attempt to generate the entire application in one unverified step.
6. Preserve working code. Do not rewrite modules unnecessarily.
7. Do not use mock data as a substitute for backend functionality. Any seed data must be clearly identified.
8. Do not claim a feature, test, or deployment is complete unless it has actually been implemented and verified.
9. Prioritize correctness, security, and a working end-to-end application over decorative animations.
10. After each phase, summarize changed files, commands run, test results, known issues, and the next recommended phase.

## 2. Project objective

Build a Document Management System (DMS) that allows authenticated users to upload, organize, find, view, and download documents. Administrators manage users and document categories. The application must persist document metadata in MongoDB and store file contents in Cloudinary rather than on the backend server's local filesystem.

The application must be fully integrated: Angular UI → Express REST API → MongoDB / Cloudinary.

## 3. Technology stack

### Frontend
- Angular using standalone components.
- TypeScript.
- Angular Router.
- Reactive Forms and built-in validation.
- HttpClient and RxJS.
- Tailwind CSS.
- Lucide icons or a consistent icon library.
- Responsive desktop, tablet, and mobile layouts.

### Backend
- Node.js.
- Express.js.
- MongoDB with Mongoose.
- Multer for multipart file handling.
- Cloudinary Node SDK for persistent file storage.
- `bcrypt` or `bcryptjs` for password hashing.
- JWT authentication.
- `crypto` for SHA-256 checksums.
- `dotenv`, `cors`, and centralized error handling.

### Database and file storage
- MongoDB Atlas free M0 cluster for application data.
- Cloudinary free plan for document assets.
- Do not use Render's local filesystem as permanent storage; its free service filesystem is ephemeral.

## 4. User roles and authentication

A proper `User` model and authentication flow are part of this specification.

### 4.1 User model

Create a Mongoose `User` model with:

- `name`: required, trimmed string.
- `email`: required, unique, lowercase, trimmed string.
- `password`: required hashed password; never return it in API responses. Configure it with `select: false` where appropriate.
- `role`: enum `admin` or `user`, default `user`.
- `isActive`: boolean, default `true`.
- Mongoose timestamps (`createdAt`, `updatedAt`).

Add appropriate indexes, including a unique index on normalized email. Handle duplicate-email errors cleanly.

Never store plaintext passwords. Hash passwords with bcrypt using a suitable work factor. Compare submitted passwords with bcrypt during login.

### 4.2 Authentication API

Implement these endpoints:

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a regular user | Public |
| POST | `/api/auth/login` | Log in | Public |
| POST | `/api/auth/logout` | Log out / clear auth cookie | Authenticated |
| GET | `/api/auth/me` | Get current authenticated user | Authenticated |

Registration must never allow a client to choose the `admin` role. Public registration always creates a `user`.

Use JWT-based authentication. Prefer an HttpOnly, Secure cookie in production, with an appropriate `SameSite` policy and credentials-enabled CORS. If a bearer-token approach is selected instead, document the security trade-offs and do not store long-lived sensitive tokens in insecure browser storage. Never expose JWT secrets to Angular.

Implement:
- Authentication middleware that verifies the JWT.
- Role authorization middleware, e.g. `authorizeRoles("admin")`.
- Rejection of disabled (`isActive: false`) users.
- Consistent 401 and 403 responses.
- Safe logout behavior.
- Token expiry and secret configuration through environment variables.

Do not include password hashes, JWTs, Cloudinary secrets, or private file credentials in API responses or logs.

### 4.3 Admin bootstrap / seed

Provide a secure seed script to create the initial Admin account.

- Read initial Admin name, email, and password from environment variables or a secure interactive setup process.
- Do not hardcode real credentials in source code.
- Hash the password before saving.
- Make the script safe to run more than once; it must not create duplicate Admin users.
- Document how to run it.
- Do not expose a public endpoint that lets anyone create an Admin.

### 4.4 Role permissions

Use the following default permission model. If the original assignment specifies different permissions, preserve the assignment and document the change.

| Capability | Admin | Regular user |
|---|---:|---:|
| Register / log in / log out | Yes | Yes |
| Upload documents | Yes | Yes |
| View and search documents | All documents | All documents |
| Download documents | Yes | Yes |
| Delete documents | Any document | Own documents only |
| Create / edit / delete categories | Yes | No |
| View dashboard | Full dashboard | General dashboard |
| List / manage users | Yes | No |
| Activate / deactivate users | Yes | No |

All permissions must be enforced on the backend. Hiding a button in Angular is not authorization.

### 4.5 User management

Admin-only user management endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/users` | List users with pagination/search |
| GET | `/api/users/:id` | Get user details |
| PATCH | `/api/users/:id/status` | Activate/deactivate a user |
| PATCH | `/api/users/:id/role` | Change a user's role, if permitted |

Protect against privilege escalation:
- A regular user cannot change their own role.
- Public registration cannot create Admins.
- Prevent accidental removal/deactivation of the last active Admin.
- Validate IDs and request bodies.
- Do not return password fields.
- Consider preventing an Admin from disabling their own account if that would leave no active Admin.

Only implement role editing if it is needed; a simpler Admin user list with activate/deactivate is acceptable if time is limited.

## 5. Document management

### 5.1 Supported files and limits

Support:
- PDF
- DOC, DOCX
- XLS, XLSX
- PNG, JPG, JPEG

Maximum upload size: **10 MB per file**.

Validate file extension and MIME type on the backend. Do not trust the browser-provided MIME type alone. Reject unsupported formats and oversized files with clear messages.

### 5.2 Upload form

Required or supported fields:
- Document name.
- Category.
- Description.
- File.
- `uploadedBy`, derived from the authenticated user on the server — never trusted from the client request.

The frontend may show the authenticated user's name as the uploader, but the backend must set `uploadedBy` from the verified JWT identity.

### 5.3 Document model

Create a Mongoose `Document` model with fields such as:

- `name`: required string.
- `description`: optional string.
- `category`: required ObjectId reference to `Category`.
- `uploadedBy`: required ObjectId reference to `User`.
- `originalFileName`: required string.
- `fileExtension`: required string.
- `mimeType`: required string.
- `fileSize`: required number in bytes.
- `checksum`: required SHA-256 hex digest.
- `cloudinaryPublicId`: required string.
- `cloudinaryAssetId`: optional string.
- `cloudinaryResourceType`: required string, normally `raw` for document files.
- `cloudinaryDeliveryType`: required string reflecting the selected access mode.
- `createdAt` and `updatedAt`: Mongoose timestamps.

Do not accept `uploadedBy`, Cloudinary identifiers, checksum, or storage URLs as authoritative client-supplied values. Generate or obtain them on the server.

Add indexes that support common operations such as category filtering, uploader filtering, date sorting, and checksum lookup. Avoid unnecessary duplicate indexes.

### 5.4 Duplicate detection

- Calculate a SHA-256 checksum from the actual uploaded file bytes on the backend.
- Check for an existing document with the same checksum before storing a new asset.
- Return a clear conflict response (HTTP 409) when a duplicate exists.
- Do not rely on filename matching for duplicate detection.
- Consider a unique checksum index if the product rule is that identical file contents may exist only once. If duplicates are allowed in different categories or for different owners, define the uniqueness rule explicitly before adding a unique index.

### 5.5 Cloudinary integration

Use Cloudinary for persistent document storage.

Important:
- Upload documents as raw assets using the correct Cloudinary resource type (`raw`) and appropriate SDK/API options.
- Do not assume image upload settings work for PDFs, Office files, or other raw documents.
- Keep `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` only on the backend.
- Never expose the Cloudinary API secret in Angular or public environment files.
- Use private/authenticated delivery where supported and appropriate. Do not make confidential documents publicly accessible by default.
- Generate secure, time-limited download access on the backend, or proxy downloads through an authenticated backend endpoint.
- Do not trust a `secure_url` supplied by the browser.
- Store the Cloudinary identifiers and required metadata in MongoDB; avoid treating a public URL as the only record of a file.
- Confirm that the chosen Cloudinary delivery mode supports the required file types and download behavior under the configured account.

Handle failure cases:
1. If Cloudinary upload fails, do not create a document record.
2. If Cloudinary upload succeeds but MongoDB save fails, attempt to delete the newly uploaded Cloudinary asset to avoid an orphan.
3. If Cloudinary deletion fails, do not silently delete the MongoDB record and report complete success. Return a clear error or record a recoverable cleanup state.
4. Clean up temporary files or buffers safely after processing.
5. Log operational errors without logging secrets or sensitive file contents.

Use Multer memory storage or a safely managed temporary-file approach. Enforce the 10 MB limit before uploading to Cloudinary.

## 6. Category management

Create a Mongoose `Category` model with:
- `name`: required, trimmed, unique (case-insensitive behavior should be handled deliberately).
- `description`: optional.
- Timestamps.

Requirements:
- List categories.
- Create category.
- Update category.
- Delete category only when no documents reference it.
- Reject duplicate category names.
- Validate all IDs and inputs.
- Category management is Admin-only.

## 7. Dashboard

Display dashboard statistics based on real MongoDB data:

- Total documents.
- Documents uploaded this month.
- Total categories.
- Total storage used (sum of stored document sizes).
- Recently uploaded documents.
- Category distribution.

Admin dashboard can show system-wide information. A regular user's dashboard may show system-wide document statistics and recent documents, consistent with the default permission model. If the original brief expects per-user statistics, implement those instead and document the behavior.

Do not use hardcoded chart values or placeholder statistics.

## 8. Document listing, search, filtering, and pagination

Document list should show:
- Document name.
- File type.
- Category.
- Uploader name.
- Upload date.
- File size.
- Available actions.

Implement server-side:
- Search by document name and, where useful, original filename or description.
- Filter by category.
- Filter by file type.
- Filter by uploader where permitted.
- Sort by supported fields and direction.
- Pagination with page and limit.
- Safe defaults and maximum page size.

Populate category and uploader information without exposing sensitive user fields.

## 9. Required REST API

Use a consistent JSON response structure and centralized error handling. The following is the minimum API surface; add endpoints where needed for authentication and user management.

### Documents

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/documents` | Upload document | Authenticated |
| GET | `/api/documents` | List/search/filter/paginate documents | Authenticated |
| GET | `/api/documents/:id` | Get document details | Authenticated |
| GET | `/api/documents/:id/download` | Secure download | Authenticated |
| DELETE | `/api/documents/:id` | Delete document | Admin or document owner |

### Categories

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/api/categories` | List categories | Authenticated |
| POST | `/api/categories` | Create category | Admin |
| PUT | `/api/categories/:id` | Update category | Admin |
| DELETE | `/api/categories/:id` | Delete category | Admin |

### Dashboard

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/api/dashboard/stats` | Get dashboard statistics | Authenticated |

### Users

Use the user-management endpoints in Section 4.5.

### Audit logs

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/api/audit-logs` | Search, filter, and paginate immutable activity logs | Admin |

Tracked audit events:
- **Authentication**: `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT_SUCCESS`, `REGISTER_SUCCESS`, `SUSPICIOUS_AUTH` (nullable `user` for unauthenticated/failed logins; never stores passwords, tokens, or cookies).
- **Documents**: `DOCUMENT_UPLOAD`, `DOCUMENT_DOWNLOAD` (recorded when authorized stream delivery begins), `DOCUMENT_DELETE` (recorded only after deletion outcome is established; resource metadata captured beforehand), plus `DOCUMENT_UPDATE` and `DOCUMENT_CATEGORY_CHANGE` in schema.
- **Categories**: `CATEGORY_CREATE`, `CATEGORY_UPDATE`, `CATEGORY_DELETE`.
- **User management**: `USER_ACTIVATE`, `USER_DEACTIVATE`, `USER_ROLE_CHANGE`, `USER_UPDATE`.

Security and immutability rules:
- `AuditLog` documents reject application-level updates and deletions via Mongoose middleware hooks and have no `POST`, `PUT`, `PATCH`, or `DELETE` API routes.
- Metadata is recursively sanitized before persistence to strip passwords, tokens, cookies, API secrets, and private storage URLs.
- Only verified Admin identities can query `GET /api/audit-logs`; regular users receive `403`.

### API quality requirements

- Use appropriate HTTP status codes (200, 201, 400, 401, 403, 404, 409, 413, 415, 500).
- Validate request bodies, query parameters, MongoDB ObjectIds, and uploaded files.
- Do not leak stack traces or internal secrets in production responses.
- Use centralized async error handling.
- Add basic rate limiting to public authentication endpoints.
- Configure CORS for the actual frontend origin; do not use unrestricted origins with credentials.
- Keep API routes, controllers, services, models, middleware, and configuration organized.

## 10. Angular frontend requirements

Build a professional, clean, responsive SaaS-style interface. Focus on clarity and usability rather than unnecessary visual effects.

### 10.1 Pages

- Login.
- Registration.
- Dashboard.
- Documents list.
- Upload document.
- Document details.
- Categories management (Admin only).
- User management (Admin only).
- Not found / unauthorized states.

### 10.2 Shared UI

- Responsive sidebar/navigation.
- Header with current user's name and role.
- Logout action.
- Loading indicators.
- Empty states.
- Error and success notifications.
- Confirmation dialog before destructive actions.
- Reusable form controls and document/category components.

### 10.3 Angular architecture

- Use standalone components.
- Use Angular Router.
- Use Reactive Forms.
- Use HttpClient services for all backend communication.
- Use route guards for authenticated and Admin-only pages.
- Use an HTTP interceptor for credentials or bearer-token handling as appropriate.
- Keep API base URL configurable through Angular environment configuration.
- Handle expired sessions and unauthorized responses gracefully.
- Do not hardcode API responses or dashboard statistics.
- Enforce UI role visibility for usability, while relying on backend middleware for actual security.

## 11. Security and validation checklist

- Passwords hashed with bcrypt.
- JWT secret stored only in backend environment variables.
- HttpOnly cookie preferred for browser sessions; configure Secure, SameSite, CORS, and credentials correctly.
- If cookie authentication is used, assess CSRF protection and implement an appropriate strategy.
- Validate and normalize email addresses.
- Prevent public Admin registration.
- Enforce role permissions on every protected API endpoint.
- Derive `uploadedBy` from authenticated identity.
- Validate upload size, file extension, and MIME type.
- Use SHA-256 calculated from file bytes.
- Keep Cloudinary credentials private.
- Use authenticated/time-limited document delivery.
- Prevent path traversal and unsafe filename handling.
- Validate MongoDB ObjectIds and sanitize search inputs.
- Avoid returning password hashes and secrets.
- Rate-limit login and registration.
- Handle duplicate keys and storage failures safely.

## 12. Environment variables

Create `.env.example` files with placeholders only. Never commit real `.env` files or secrets.

Backend example:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:4200

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_strong_password
```

Frontend:
- Configure only the backend API base URL.
- Never put MongoDB credentials, JWT secrets, Cloudinary API secrets, or Admin passwords in frontend environment files.

Use the actual local Angular port if it differs from the example.

## 13. Suggested repository structure

Adapt to the existing repository if it already has a sensible structure.

```text
document-management-system/
├── PROJECT_SPEC.md
├── README.md
├── frontend/
│   ├── src/
│   └── ...
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Document.js
│   │   │   ├── Category.js
│   │   │   └── AuditLog.js
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── utils/
│   │   └── app.js
│   ├── scripts/
│   │   └── seedAdmin.js
│   └── ...
└── documentation/
    ├── planning.md
    ├── task-board.md
    ├── api-documentation.md
    ├── ai-usage.md
    └── testing-results.md
```

## 14. Testing requirements

Test real behavior, not only whether the server starts.

### Authentication and users
- Register a regular user.
- Reject invalid registration data.
- Reject duplicate email.
- Verify password is hashed in MongoDB.
- Log in with valid credentials.
- Reject invalid credentials.
- Verify `/api/auth/me`.
- Verify logout/session invalidation behavior.
- Reject unauthenticated access to protected endpoints.
- Reject regular-user access to Admin endpoints.
- Verify disabled users cannot authenticate or continue using protected APIs.
- Verify public registration cannot create an Admin.

### Documents
- Upload each supported file type where practical.
- Reject unsupported types.
- Reject files larger than 10 MB.
- Verify checksum duplicate detection.
- Verify uploader is taken from the authenticated session, not the request body.
- Verify document list, search, filters, sorting, and pagination.
- Verify populated category and uploader information.
- Verify secure download requires authentication.
- Verify Admin can delete any document.
- Verify regular user can delete their own document but not another user's document.
- Verify Cloudinary cleanup and MongoDB behavior on failures.

### Categories
- Create, update, and list categories as Admin.
- Reject category operations by regular users.
- Reject duplicate category names.
- Prevent deletion of categories currently in use.

### Dashboard, users, and audit logs
- Verify statistics against actual database records.
- Verify user list and status management are Admin-only.
- Verify the last active Admin cannot accidentally be removed/deactivated.
- Verify Admin audit log listing, filtering, search, date ranges, immutability, and regular-user `403` rejection.

### Frontend and production build
- Verify login, registration, logout, route guards, and session handling.
- Verify all CRUD flows against the real backend.
- Verify responsive layouts and loading/error/empty states.
- Run Angular production build and backend checks.
- Record actual commands and outcomes in `documentation/testing-results.md`.

Do not mark tests as passed unless they were run and passed. If a test could not be run, mark it as not run and explain why.

## 15. Documentation requirements

### README.md
Include:
- Project overview and feature list.
- Technology stack.
- Prerequisites.
- Local setup instructions for frontend and backend.
- Environment variable setup.
- MongoDB Atlas setup.
- Cloudinary setup.
- Admin seed instructions.
- How to run the application.
- Testing instructions.
- Deployment links only after deployment is verified.

### planning.md
Include architecture, major modules, data flow, milestones, and implementation decisions.

### task-board.md
Track tasks as `Todo`, `In Progress`, `Done`, or `Blocked`. Update it as work progresses.

### api-documentation.md
Document endpoints, authentication requirements, roles, request formats, response formats, query parameters, and error cases.

### ai-usage.md
Document how AI tools were used, what was generated or assisted, and what was reviewed or changed manually. Be truthful and specific.

### testing-results.md
Record tests actually executed, commands, outcomes, and unresolved issues.

## 16. Free deployment plan

Target architecture:

- Angular frontend: Vercel Hobby.
- Node/Express backend: Render free web service.
- MongoDB: MongoDB Atlas M0 free cluster.
- File storage: Cloudinary free plan.

Deployment considerations:
- Render free services may sleep after inactivity and have ephemeral local filesystems. All persistent documents must be stored in Cloudinary.
- Configure Render environment variables securely.
- Configure `CLIENT_URL` and CORS to allow the deployed frontend origin.
- Configure Angular's production API base URL to the deployed backend.
- Add SPA fallback/rewrites on Vercel if needed for Angular routes.
- Configure MongoDB Atlas network access appropriately. Avoid opening broad access unless necessary and understood.
- Verify Cloudinary raw document upload, access, and deletion using the deployed backend.
- Confirm current Cloudinary plan limits and delivery restrictions before relying on it for the assessment.
- Do not commit secrets or include them in screenshots.
- Do not claim deployment is successful until the deployed frontend and backend have been tested end to end.

## 17. Implementation phases and acceptance criteria

### Phase 1 — Inspect and scaffold
- Inspect assignment and repository.
- Create project structure and install dependencies.
- Configure Angular and Express.
- Add environment examples and documentation skeleton.
- Verify frontend and backend start.

**Acceptance:** Both applications run locally; project plan and task board exist.

### Phase 2 — Backend foundation, authentication, and data models
- Connect MongoDB.
- Implement User, Category, and Document models.
- Implement Admin seed script.
- Implement registration, login, logout, current-user endpoint.
- Implement authentication and role middleware.
- Verify authorization tests.

**Acceptance:** Authentication works; regular users cannot access Admin routes; database models and seed process work.

### Phase 3 — Document and category APIs
- Implement Cloudinary upload and cleanup.
- Implement SHA-256 duplicate detection.
- Implement document list, detail, download, delete.
- Implement categories and dashboard APIs.
- Implement user-management APIs.
- Test endpoints with an API client.

**Acceptance:** Backend flows work with real MongoDB and Cloudinary; access rules are enforced.

### Phase 4 — Angular frontend
- Implement authentication pages and session handling.
- Implement dashboard, documents, upload, details, categories, and user management.
- Add guards, interceptors, validation, loading, empty, and error states.
- Integrate all screens with actual APIs.

**Acceptance:** A user can complete the core workflows from the UI without mock data.

### Phase 5 — Integration, testing, and hardening
- Test complete flows using Admin and regular-user accounts.
- Fix authorization, upload, download, deletion, and UI issues.
- Run production builds.
- Update documentation with real test outcomes.

**Acceptance:** Core acceptance tests pass; known limitations are documented.

### Phase 6 — Deployment
- Deploy backend, frontend, and configure database/storage.
- Test login, upload, list, search, download, and delete on deployed URLs.
- Document deployment and environment configuration.

**Acceptance:** Deployed application works end to end, or any blocked deployment step is explicitly documented.

## 18. Deadline-aware prioritization

If time is limited, implement in this order:

**Must work**
1. User model, Admin seed, login, JWT middleware, role checks.
2. MongoDB connection and Category/Document models.
3. Cloudinary upload with 10 MB validation and SHA-256 duplicate detection.
4. Document list/search/filter, secure download, and permission-aware delete.
5. Angular login and core document workflows.

**Next priority**
6. Category management.
7. Dashboard statistics.
8. Admin user management.
9. Deployment and end-to-end verification.

**Polish after core functionality**
10. Animations, advanced charts, and nonessential visual refinements.

Do not remove backend authorization or file-storage correctness to save time. If a feature must be deferred, document it clearly.

---

## Final instruction to the coding agent

Start by inspecting the repository and assignment brief. Then implement **only Phase 1** and report the result. Wait for the next phase instruction before proceeding. Keep this specification updated if an implementation decision changes, and never silently omit a requirement.
