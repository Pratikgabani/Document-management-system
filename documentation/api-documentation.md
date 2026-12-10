# Document Management System — REST API Documentation

**Base URL (Local Development)**: `http://localhost:5000/api`  
**Base URL (Production)**: `https://docvault-backend-l3s1.onrender.com/api`  
**Content-Type**: `application/json` (except `POST /api/documents` using `multipart/form-data`, and `/download`/`/preview` streaming binary responses).

---

## Authentication, Cookies & Security

- **Session Transport**: `POST /api/auth/register` and `POST /api/auth/login` issue an **`HttpOnly` cookie** named `dms_token` (`SameSite=Lax` in development, `SameSite=None; Secure` in production behind proxy). Raw JWTs are never included in JSON response bodies.
- **CORS & Credentials**: Configured for `CLIENT_URL` allowlist (comma-separated, trailing slashes normalized automatically) with `credentials: true`. Browser requests must include `withCredentials: true`.
- **CSRF Mitigation**: State-changing cookie-authenticated requests (`POST`, `PUT`, `PATCH`, `DELETE`) verify exact `Origin` (or parsed `Referer` origin) equality against `CLIENT_URL`. (A `Bearer` `Authorization` header fallback is also accepted by `authenticate` for CLI/API tooling.)
- **Rate Limiting**: `POST /api/auth/register` and `POST /api/auth/login` are rate-limited (default 20 requests per 15-minute window per IP, returning `429 Too Many Requests`).

### Standard JSON Error Response Format
All error responses are formatted by `errorHandler.js` / `notFoundHandler`:
```json
{
  "success": false,
  "message": "Human-readable error description",
  "details": ["Optional validation error messages (only when applicable)"]
}
```
*(Stack traces are never included when `NODE_ENV=production`.)*

### Role-Based Access Control (RBAC)
- **`admin`**: Full access — manage categories (`POST/PUT/DELETE`), manage users (`GET/PATCH`), upload/view/download/preview documents, and delete **any** document.
- **`user`**: Standard access — view dashboard & categories, upload/view/download/preview documents, and delete **only their own** uploaded documents (`403` on others' documents, category mutations, or `/api/users`).

### HTTP Status Codes
- `200 OK`: Successful read, update, or deletion.
- `201 Created`: Resource successfully created.
- `400 Bad Request`: Validation failure, invalid ObjectId, or business rule violation (e.g., last active Admin guard).
- `401 Unauthorized`: Missing, expired, invalid, or logged-out JWT, or wrong login credentials.
- `403 Forbidden`: Deactivated user (`isActive: false`), CSRF origin mismatch, or insufficient role/ownership permission.
- `404 Not Found`: Resource or route does not exist.
- `409 Conflict`: Duplicate email, duplicate SHA-256 checksum, duplicate category name, or deleting an in-use category.
- `413 Payload Too Large`: File exceeds the 10 MB maximum upload limit.
- `415 Unsupported Media Type`: Unsupported file extension or MIME-type mismatch.
- `429 Too Many Requests`: Authentication rate limit exceeded.
- `502 Bad Gateway`: Upstream Cloudinary upload/download/deletion failure.
- `503 Service Unavailable`: Database unavailable on health check.

---

## 1. Health Check

### `GET /api/health` *(Public)*
Returns API and MongoDB connection status.

---

## 2. Authentication APIs

### `POST /api/auth/register` *(Public, Rate-Limited)*
Registers a regular user account (`role` is always forced to `"user"`), hashes the password with `bcryptjs`, and sets the `dms_token` `HttpOnly` cookie.

**Request Body**:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "StrongPassword123"
}
```
**Response (`201 Created`)**:
```json
{
  "success": true,
  "message": "Account registered successfully",
  "data": {
    "user": {
      "_id": "6758...",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "user",
      "isActive": true,
      "createdAt": "2026-12-09T17:25:00.000Z",
      "updatedAt": "2026-12-09T17:25:00.000Z"
    }
  }
}
```

### `POST /api/auth/login` *(Public, Rate-Limited)*
Validates credentials and `isActive: true`, then sets the `dms_token` `HttpOnly` cookie. Returns `{ user }` (`401` on wrong credentials, `403` if deactivated).

### `POST /api/auth/logout` *(Authenticated)*
Revokes the active JWT in the server revocation store and clears the `dms_token` cookie.

### `GET /api/auth/me` *(Authenticated)*
Returns the authenticated user's profile without password fields.

---

## 3. User Management APIs *(Admin Only)*

### `GET /api/users`
Lists users with optional search, filters, pagination, and uploaded `documentCount`.

**Query Parameters**:
- `search` (optional): Case-insensitive match on `name` or `email`.
- `role` (optional): `admin` or `user`.
- `isActive` (optional): `true` or `false`.
- `page` (optional, default `1`), `limit` (optional, default `20`, max `100`).

### `GET /api/users/:id`
Returns single user details with `documentCount` (`400` invalid ID, `404` missing).

### `PATCH /api/users/:id/status`
Activates or deactivates a user. Rejects self-deactivation and prevents deactivating the last active Admin (`400`).

**Request Body**:
```json
{ "isActive": false }
```

### `PATCH /api/users/:id/role`
Changes a user's role (`"admin"` or `"user"`). Rejects self-demotion and prevents demoting the last active Admin (`400`).

**Request Body**:
```json
{ "role": "admin" }
```

### `PATCH /api/users/:id`
Combined endpoint supporting partial updates to `role` and/or `isActive` (requires at least one of those fields; enforces the same self-protection and last-active-Admin checks).

**Request Body**:
```json
{ "role": "user", "isActive": true }
```

---

## 4. Dashboard API *(Authenticated)*

### `GET /api/dashboard/stats`
Returns live MongoDB statistics:
- `totalDocuments`, `documentsThisMonth`, `totalCategories`, `totalStorageUsed`
- `recentlyUploadedDocuments` (latest 5 with populated `category` and `uploadedBy: { _id, name, email }`)
- `categoryDistribution` (`_id`, `name`, `count`, `totalSize`)

---

## 5. Category APIs

### `GET /api/categories` *(Authenticated)*
Lists all categories sorted alphabetically with live `documentCount`.

### `POST /api/categories` *(Admin Only)*
Creates a new category (`409` on case-insensitive duplicate).

### `PUT /api/categories/:id` *(Admin Only)*
Updates a category's `name` and/or `description`.

### `DELETE /api/categories/:id` *(Admin Only)*
Deletes a category only when `documentCount === 0` (`409` if documents reference it).

---

## 6. Document APIs *(Authenticated)*

### `POST /api/documents`
Uploads a file (`multipart/form-data`). Derives `uploadedBy` strictly from `req.user._id`.
- Allowed extensions & MIME types: `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, `.jpeg` (`415` otherwise).
- Maximum file size: **10 MB** (`413` otherwise).
- SHA-256 duplicate checksum rejection (`409`).
- File-type-aware Cloudinary resource selection (`type: 'authenticated'`):
  - `PDF`, `PNG`, `JPG`, `JPEG` -> uploaded with `resource_type: 'image'` (with automatic `'raw'` fallback if a PDF is encrypted/password-protected or rejected by PDF rasterization).
  - `DOC`, `DOCX`, `XLS`, `XLSX` -> uploaded with `resource_type: 'raw'`.
- Saves metadata (including `cloudinaryResourceType`, `cloudinaryDeliveryType`, and `cloudinaryFormat`) in MongoDB (rolling back Cloudinary asset on DB error), cleans up temp file, and returns sanitized document metadata with populated `category` and `uploadedBy` (`name`, `email`).

### `GET /api/documents`
Lists documents with server-side search, filtering, sorting, and pagination.

**Query Parameters**:
- `search`: Matches `name`, `description`, `originalFileName`, or uploader `name`/`email`.
- `category`: Filter by Category ObjectId.
- `fileType`: Filter by normalized file extension (e.g., `PDF`, `DOCX`, `XLSX`, `PNG`).
- `uploadedBy`: Filter by Uploader User ObjectId.
- `sortBy`: `uploadedAt` (default), `name`, or `fileSize`.
- `order`: `desc` (default) or `asc`.
- `page` (default `1`), `limit` (default `10`, max `100`).

### `GET /api/documents/my`
Lists only documents uploaded by the authenticated user (`uploadedBy === req.user._id`), supporting server-side `search`, `category`, `fileType`, `sortBy` (`uploadedAt`), `order` (`desc` or `asc`), `page`, and `limit` (`max 100`).
- **Security**: Always derives the owner ID strictly from the verified JWT identity (`req.user._id`); any client-supplied `uploadedBy` query parameter is ignored.
- Returns `{ success, data, pagination }` with sanitized document metadata (`category` and `uploadedBy` populated; Cloudinary storage IDs omitted).

### `GET /api/documents/:id`
Returns sanitized document metadata (`category` and `uploadedBy` populated).

### `GET /api/documents/:id/download`
Streams the file securely from Cloudinary via short-lived signed download URL with `Content-Disposition: attachment` and stored MIME type.

### `GET /api/documents/:id/preview`
Supports two authenticated modes:
- **Metadata Mode (`?format=json`)**: Requires active user authentication (`HttpOnly` cookie or Bearer JWT). Returns previewability metadata and, for previewable formats (`PDF`, `PNG`, `JPG`, `JPEG`, `DOCX`, `XLSX`, `XLS`), a short-lived (120s) HMAC-signed `previewUrl` (`?pt=...`) bound strictly to `(documentId, userId)` with `previewMode` set to `"pdf"`, `"image"`, `"docx"`, or `"spreadsheet"`. For unsupported legacy binary Office files (`DOC`), returns `{ previewable: false, previewMode: "unsupported", previewUrl: null, message }`.
- **Stream Mode (default)**: Accepts either active user authentication or a valid, unexpired, document-bound `?pt=` token (`401` on expired/tampered token, `403` on wrong document ID or disabled user). Streams the file securely from Cloudinary with `Content-Disposition: inline` and stored MIME type (`400` for non-previewable `DOC` files). Note: Both legacy `raw` PDFs/images/Office assets and new `image`-type PDFs/images are streamed cleanly; `.xlsx`, `.xls`, and `.docx` streams are parsed safely client-side without recording false `DOCUMENT_DOWNLOAD` audit events.

### `DELETE /api/documents/:id`
Allowed for `admin` (any document) or `user` (`doc.uploadedBy === req.user._id`; `403` otherwise). Deletes from Cloudinary first, then MongoDB.

---

## 7. Audit Logs API *(Admin Only)*

Audit logs are strictly **immutable** at the model layer and read-only over HTTP (`POST`, `PUT`, `PATCH`, and `DELETE` endpoints are intentionally omitted and return `404`).

### `GET /api/audit-logs`
Lists activity and security audit logs ordered newest-first (`createdAt: -1` default) with server-side filtering and pagination.

- **Access**: Authenticated `admin` only (`401` unauthenticated, `403` regular user or deactivated account).
- **Query Parameters**:
  - `page` (optional, default `1`): Positive integer page number (`400` if invalid).
  - `limit` (optional, default `20`, max `100`): Positive integer page size capped at `100` (`400` if invalid).
  - `order` (optional, default `desc`): `desc` (newest first) or `asc`.
  - `search` (optional): Case-insensitive regex-escaped match on `actorName` or `actorEmail`.
  - `action` (optional): Enum value (`LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT_SUCCESS`, `REGISTER_SUCCESS`, `SUSPICIOUS_AUTH`, `DOCUMENT_UPLOAD`, `DOCUMENT_DOWNLOAD`, `DOCUMENT_DELETE`, `DOCUMENT_UPDATE`, `DOCUMENT_CATEGORY_CHANGE`, `CATEGORY_CREATE`, `CATEGORY_UPDATE`, `CATEGORY_DELETE`, `USER_ACTIVATE`, `USER_DEACTIVATE`, `USER_ROLE_CHANGE`, `USER_UPDATE`).
  - `entityType` (optional): `document`, `category`, `user`, or `authentication`.
  - `status` (optional): `success` or `failed`.
  - `user` (optional): MongoDB ObjectId of actor (`400` if malformed).
  - `startDate` / `endDate` (optional): ISO date/timestamp range (`YYYY-MM-DD` expands inclusively from `00:00:00.000Z` to `23:59:59.999Z`; returns `400` on invalid dates or `startDate > endDate`).

**Response (`200 OK`)**:
```json
{
  "success": true,
  "data": [
    {
      "_id": "6760...",
      "user": {
        "_id": "6758...",
        "name": "System Administrator",
        "email": "admin@example.com",
        "role": "admin"
      },
      "actorName": "System Administrator",
      "actorEmail": "admin@example.com",
      "actorRole": "admin",
      "action": "DOCUMENT_UPLOAD",
      "entityType": "document",
      "entityId": "675f...",
      "entityName": "Q4 Vendor Agreement",
      "description": "Uploaded document \"Q4 Vendor Agreement\" (PDF)",
      "status": "success",
      "ipAddress": "::1",
      "userAgent": "Mozilla/5.0...",
      "metadata": {
        "fileType": "PDF",
        "fileSize": 102400,
        "originalFileName": "agreement.pdf",
        "categoryName": "Contracts"
      },
      "createdAt": "2026-12-09T19:45:00.000Z"
    }
  ],
  "pagination": {
    "totalRecords": 1,
    "totalPages": 1,
    "currentPage": 1,
    "limit": 20,
    "hasNextPage": false,
    "hasPrevPage": false
  },
  "totalRecords": 1
}
```
