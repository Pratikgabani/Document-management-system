# Document Management System — Project Planning

## 1. Requirement Understanding

### Objective
Build a full-stack Document Management System (DMS) for the **Spreadme AI-Driven Development Test** that enables users to upload, categorize, search, filter, sort, paginate, inspect metadata, preview, download, and delete documents, as well as manage categories and view live dashboard analytics.

### Functional Scope
- **Dashboard**: Real-time statistics from MongoDB (Total Documents, Documents Uploaded This Month, Total Categories, Total Storage Used), recently uploaded documents, recent document activity, category-wise document distribution, and quick navigation actions.
- **Document Upload**: Drag-and-drop and file-picker upload supporting `PDF`, `DOC`, `DOCX`, `XLS`, `XLSX`, `PNG`, `JPG`, `JPEG` up to **10 MB**. Form captures Document Name, Category, Description, Uploaded By (defaulting to `Admin`), and File Attachment. Enforces backend extension/MIME/size validation and SHA-256 checksum duplicate detection.
- **Document Listing & Details**: Server-side search (by name, description, uploader), category filter, upload date sorting (`newest`/`oldest`), and pagination with page size selection. Includes a Document Details view/modal with metadata and secure inline preview for PDFs and images, plus download and delete actions with confirmation.
- **Category Management**: Full CRUD for categories (`Contracts`, `Invoices`, `Reports`, `HR`, `Other` seeded by default), duplicate name prevention, per-category document counts, and deletion protection if documents are assigned to the category.
- **Security & Validation**: Server-side validation, input sanitization, safe unique storage IDs, no public/unrestricted Cloudinary URLs or secrets exposed to the client, and cleanup of temporary upload files.

### Identified Ambiguities & Technical Conflicts
1. **Database Selection (PDF vs. Spec)**:
   - *Conflict*: The original assignment PDF permits MongoDB or MySQL and lists an optional `Users` entity.
   - *Resolution*: `projec_spec.md` standardizes on **MongoDB Atlas (M0 free tier)** with Mongoose, using `Documents` and `Categories` collections without a `Users` collection (static `Admin` identity).
2. **File Storage & Cloudinary Delivery Type**:
   - *Conflict/Nuance*: `projec_spec.md` specifies `resource_type: 'raw'` for general document storage and requests private/authenticated delivery as well as inline previews for PDFs/images, while warning not to assume ordinary image URLs work for raw files. Additionally, Cloudinary free-tier accounts may restrict raw PDF delivery unless enabled in account security settings, and `raw` URLs do not automatically set inline/attachment headers for all file types.
   - *Resolution*: Upload all supported document types as `resource_type: 'raw'` with `type: 'authenticated'` (or `'private'`), generate unique UUID-based `public_id`s, and proxy both downloads (`Content-Disposition: attachment`) and inline previews (`Content-Disposition: inline` with stored MIME type) through Express backend endpoints using signed Cloudinary download URLs. This keeps credentials and raw Cloudinary URLs hidden from the frontend and ensures consistent headers across PDF, DOCX, XLSX, and images.
3. **Specification Filename Discrepancy**:
   - *Note*: The root specification file in the repository is named `projec_spec.md` (referred to as `PROJECT_SPEC.md` in instructions). It is kept intact as the single source of truth.
4. **Dashboard "Recent Document Activity"**:
   - *Ambiguity*: No separate `ActivityLog` collection is defined in the schema section.
   - *Resolution*: Derive recent document activity directly from recent document records (`uploadedAt` timestamps and metadata) to avoid unnecessary schema overengineering while keeping all dashboard metrics 100% database-driven.

---

## 2. Application Architecture

The system follows a decoupled three-tier web architecture:

- **Frontend (`frontend/`)**: Angular standalone-component SPA with TypeScript, Angular Router, Reactive Forms, HttpClient, Tailwind CSS, and Lucide icons. Deployed to **Vercel**.
- **Backend (`backend/`)**: Node.js + Express REST API using a layered MVC/Service structure (`config/`, `controllers/`, `services/`, `models/`, `routes/`, `middleware/`, `utils/`). Deployed to **Render** (free web service).
- **Database**: **MongoDB Atlas** (M0 free tier) accessed via Mongoose ODM.
- **Cloud File Storage**: **Cloudinary** (free plan) accessed strictly from the backend via the official Cloudinary Node.js SDK. Temporary uploads are handled via Multer (memory or `/tmp` with immediate cleanup) so no permanent files rely on Render's ephemeral filesystem.

```
[Angular SPA (Vercel)]
        │  HTTPS / REST (JSON + FormData / Blob)
        ▼
[Express REST API (Render)] ──► [MongoDB Atlas M0] (Metadata & Categories)
        │
        └──► [Cloudinary Free Plan] (Authenticated Raw Binary Assets)
```

---

## 3. Database Schema Design (MongoDB / Mongoose)

### `Categories` Collection
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Auto-generated primary key |
| `name` | String | Required, trimmed, unique (case-insensitive check on write) |
| `description` | String | Optional, trimmed |
| `createdAt` | Date | Managed by Mongoose `timestamps: true` |
| `updatedAt` | Date | Managed by Mongoose `timestamps: true` |

**Default Seed Categories**: `Contracts`, `Invoices`, `Reports`, `HR`, `Other`.

### `Documents` Collection
| Field | Type | Constraints / Notes |
|---|---|---|
| `_id` | ObjectId | Auto-generated primary key |
| `name` | String | Required, trimmed |
| `originalFileName` | String | Required |
| `fileType` | String | Required (MIME type / normalized extension) |
| `fileSize` | Number | Required (bytes, max 10 MB) |
| `category` | ObjectId | Required, ref `'Category'`, indexed |
| `description` | String | Optional, trimmed |
| `uploadedBy` | String | Required (defaults to `'Admin'`) |
| `uploadedAt` | Date | Default `Date.now`, indexed for sorting |
| `checksum` | String | Required, **unique index** (SHA-256 hex) |
| `cloudinaryPublicId` | String | Required, excluded from public API projections where unnecessary |
| `cloudinaryAssetId` | String | Required |
| `cloudinaryResourceType` | String | Required (e.g., `'raw'`) |
| `cloudinaryDeliveryType` | String | Required (e.g., `'authenticated'` or `'private'`) |
| `secureUrl` | String | Optional internal reference (never exposed to Angular client) |

**Indexes**:
- `checksum`: `{ unique: true }` (prevents race-condition duplicates).
- `category`: `{ category: 1 }`.
- `uploadedAt`: `{ uploadedAt: -1 }`.
- Text/Search support: index or regex-escaped queries across `name`, `description`, and `uploadedBy`.

---

## 4. API List

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check for local & Render monitoring |
| `GET` | `/api/dashboard/stats` | Aggregated stats, recent documents, category distribution |
| `GET` | `/api/categories` | List all categories with document counts |
| `POST` | `/api/categories` | Create a new category |
| `PUT` | `/api/categories/:id` | Update category name/description |
| `DELETE` | `/api/categories/:id` | Delete category (blocked if assigned documents exist) |
| `POST` | `/api/documents` | Upload document (Multer + validation + SHA-256 + Cloudinary + MongoDB) |
| `GET` | `/api/documents` | List documents (`search`, `category`, `sortBy`, `order`, `page`, `limit`) |
| `GET` | `/api/documents/:id` | Retrieve single document metadata |
| `GET` | `/api/documents/:id/download` | Securely download document stream with original filename & MIME type |
| `GET` | `/api/documents/:id/preview` | Securely stream PDF/image inline for in-app preview |
| `DELETE` | `/api/documents/:id` | Delete asset from Cloudinary and metadata from MongoDB |

---

## 5. Frontend Pages & Components

### Layout Shell
- **Sidebar**: Application logo/brand (`DocVault` / DMS), navigation links (`Dashboard`, `All Documents`, `Upload Document`, `Categories`), responsive drawer toggle for mobile/tablet.
- **Top Navigation Bar**: Current page title, quick search trigger, static `Admin` profile badge, and `Upload Document` CTA button.

### Pages & Feature Components
- **DashboardPage**: 4 stat cards (Total Documents, Uploaded This Month, Total Categories, Total Storage Used), Category Distribution visualization (CSS/SVG progress bars backed by real counts), Recently Uploaded Documents table, Recent Activity list, and quick action buttons.
- **DocumentsListPage**: Search bar, category filter dropdown, sort selector (newest/oldest), page size selector, pagination controls, responsive table/card list, and action buttons (Details, Download, Delete).
- **DocumentDetailsModal / View**: Full metadata display, inline preview (`<iframe>` / `<img>` using authenticated blob/proxy route for PDF & images), download button, and fallback message for Office files (`DOC/DOCX/XLS/XLSX`).
- **UploadDocumentPage**: Drag-and-drop zone + file input, selected file summary, Reactive Form (Document Name, Category, Description, Uploaded By), validation messages, HTTP upload progress bar, and duplicate/error feedback.
- **CategoriesPage**: Category table/cards with document counts, Add/Edit category modal/form, and Delete confirmation dialog with dependency protection feedback.
- **Shared Components**: Confirmation Dialog, Toast/Notification Banner, Loading Spinner/Skeleton, File Type Badge.

---

## 6. Data Flow

### Document Upload Flow
1. User drops/selects a file and fills metadata in Angular Reactive Form.
2. Angular sends `multipart/form-data` (`FormData`) via `HttpClient` (`reportProgress: true`) to `POST /api/documents`.
3. Express + Multer receives the file (enforcing 10 MB limit) into temporary storage/buffer.
4. Backend validates file extension, MIME type, size, and required fields (including valid Category ObjectId).
5. Backend computes SHA-256 checksum via Node `crypto`.
6. Backend checks MongoDB for an existing document with the same checksum; if found, cleans up temp file and returns `409 Conflict`.
7. Backend uploads file to Cloudinary (`resource_type: 'raw'`, authenticated/private delivery, unique `public_id`).
8. Backend inserts document metadata + Cloudinary identifiers into MongoDB.
9. *Compensating rollback*: If MongoDB insertion fails (including `11000` duplicate key race condition), backend deletes the newly uploaded Cloudinary asset before returning an error.
10. Temp file is always cleaned up in a `finally` block; backend returns `201 Created` with sanitized document metadata.

### Document Download & Delete Flow
- **Download**: Angular requests `GET /api/documents/:id/download` (`responseType: 'blob'`). Backend fetches metadata from MongoDB, generates a time-limited signed Cloudinary URL, streams/fetches the binary, and sends it to the browser with `Content-Disposition: attachment` and original filename/MIME type.
- **Delete**: User confirms deletion in Angular dialog -> `DELETE /api/documents/:id` -> Backend fetches metadata -> Deletes asset from Cloudinary first (verifying result is `ok` or `not found` handled explicitly) -> Removes MongoDB record -> Returns `200 OK`. If Cloudinary deletion fails, MongoDB record is preserved and an error is returned to prevent orphaned cloud files.

---

## 7. Cloudinary Integration Strategy

- Configured via `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/src/config/cloudinary.js`.
- Upload with `resource_type: 'raw'`, `type: 'authenticated'` (fallback/documented note if account settings require `'private'`), unique `public_id: "dms/<uuid><ext>"`, and `use_filename: false` so user filenames never dictate storage paths.
- Store `cloudinaryPublicId`, `cloudinaryAssetId`, `cloudinaryResourceType`, and `cloudinaryDeliveryType` in MongoDB; omit `secureUrl` and internal Cloudinary fields from API responses to Angular.
- Respect free-plan limits (10 MB max per raw/image file, monthly credit/bandwidth quotas).

---

## 8. Development Approach, Assumptions & Technical Decisions

- **Approach**: Phased delivery (Phase 1: Analysis & Setup -> Phase 2: Backend & DB/Cloudinary -> Phase 3: Angular UI & Integration -> Phase 4: End-to-End Testing -> Phase 5: Docs & Deployment).
- **Assumptions**:
  - Single-workspace demonstration app with static `Admin` identity (no multi-user auth/RBAC, per spec Section 9).
  - Local development requires user-supplied MongoDB Atlas URI and Cloudinary credentials in `backend/.env`.
  - Multer `memoryStorage` or temporary `os.tmpdir()` with `fs.unlink` cleanup is used so Render's ephemeral filesystem never accumulates files; since max file size is 10 MB, `os.tmpdir()` or `memoryStorage` is safe and fast. Using `os.tmpdir()` + streaming or `memoryStorage` + `upload_stream` avoids disk leftovers altogether; we will evaluate `memoryStorage` + `upload_stream` vs temp file in `os.tmpdir()` during Phase 2 (`os.tmpdir()` with `finally` cleanup works cleanly with `cloudinary.uploader.upload` and `fs.createReadStream` for SHA-256).
- **Key Technical Decisions**:
  - **Standalone Angular Components + Tailwind CSS**: Modern Angular architecture without NgModule boilerplate, paired with utility-first Tailwind styling for a clean enterprise SaaS aesthetic.
  - **Backend Download/Preview Proxy**: Prevents leaking signed/private Cloudinary URLs to the frontend and avoids CORS/header issues when previewing PDFs or downloading `raw` assets with original filenames.
  - **Lucide Icons (`lucide-angular`)**: Consistent, crisp vector iconography without emojis.
