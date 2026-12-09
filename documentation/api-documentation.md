# Document Management System — REST API Documentation

**Base URL (Local Development)**: `http://localhost:5000/api`  
**Content-Type**: `application/json` (except document upload which uses `multipart/form-data` and download/preview which stream binary files).

---

## Authentication & Authorization

All API routes except `/api/health`, `/api/auth/register`, and `/api/auth/login` require a valid JWT Bearer token:

```http
Authorization: Bearer <jwt_token>
```

### Role-Based Access Control (RBAC)
- **`admin`**: Full access — manage categories (`POST/PUT/DELETE`), manage users (`GET/PATCH`), upload/view/download/preview documents, and delete **any** document.
- **`user`**: Standard access — view dashboard & categories, upload/view/download/preview documents, and delete **only their own** uploaded documents (`403` on others' documents, categories mutation, or `/api/users`).

### Common Error Codes
- `400 Bad Request`: Validation error, invalid ObjectId, unsupported file type/MIME mismatch, or file > 10 MB.
- `401 Unauthorized`: Missing, expired, invalid, or logged-out JWT token, or invalid login credentials.
- `403 Forbidden`: Deactivated account or insufficient role/ownership permissions.
- `404 Not Found`: Resource or route does not exist.
- `409 Conflict`: Duplicate email, duplicate SHA-256 checksum, duplicate category name, or deleting an in-use category.
- `502 Bad Gateway`: Upstream Cloudinary upload/download/deletion failure.
- `503 Service Unavailable`: Database connection unavailable on health check.

---

## 1. Health Check

### `GET /api/health` *(Public)*
Returns service and MongoDB connectivity status.

---

## 2. Authentication APIs

### `POST /api/auth/register` *(Public)*
Registers a new user account with `role: "user"` (ignores any client-supplied role) and returns a signed JWT and sanitized user profile.

**Request Body**:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "StrongPassword123"
}
```
- `name`: min 2 chars, max 80 chars.
- `email`: valid unique email address.
- `password`: min 8 chars (hashed with bcryptjs, cost factor 12).

**Response (`201 Created`)**:
```json
{
  "success": true,
  "message": "Account registered successfully",
  "data": {
    "token": "eyJhbGciOi...",
    "user": {
      "_id": "6758...",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "user",
      "isActive": true,
      "createdAt": "2026-12-09T17:00:00.000Z",
      "updatedAt": "2026-12-09T17:00:00.000Z"
    }
  }
}
```

### `POST /api/auth/login` *(Public)*
Authenticates an active user with email and password.

**Request Body**:
```json
{
  "email": "jane@example.com",
  "password": "StrongPassword123"
}
```
**Response (`200 OK`)**: Same `{ token, user }` envelope as register (`401` on invalid credentials, `403` if `isActive === false`).

### `POST /api/auth/logout` *(Authenticated)*
Revokes the active Bearer JWT so subsequent requests using that token return `401`.

### `GET /api/auth/me` *(Authenticated)*
Returns the currently authenticated user's profile (`password` is never returned).

---

## 3. User Management APIs *(Admin Only)*

### `GET /api/users`
Lists all users sorted by creation date (newest first) with each user's uploaded `documentCount`.

### `PATCH /api/users/:id`
Updates a user's `role` (`"admin"` or `"user"`) and/or `isActive` (`true` or `false`). Prevents an admin from demoting or deactivating their own account (`400`).

**Request Body**:
```json
{
  "role": "admin",
  "isActive": true
}
```

---

## 4. Dashboard API *(Authenticated)*

### `GET /api/dashboard/stats`
Returns live MongoDB aggregates:
- `totalDocuments`
- `documentsThisMonth`
- `totalCategories`
- `totalStorageUsed` (bytes)
- `recentlyUploadedDocuments` (latest 5, with populated `category.name` and `uploadedBy: { _id, name, email }`)
- `categoryDistribution` (`_id`, `name`, `count`, `totalSize`)

---

## 5. Category APIs

### `GET /api/categories` *(Authenticated)*
Lists all categories sorted alphabetically with live `documentCount`. Default seeded categories: `Contracts`, `Invoices`, `Reports`, `HR`, `Other`.

### `POST /api/categories` *(Admin Only)*
Creates a new category (`409` on case-insensitive duplicate).

### `PUT /api/categories/:id` *(Admin Only)*
Updates an existing category (`400` invalid ID, `404` missing, `409` duplicate).

### `DELETE /api/categories/:id` *(Admin Only)*
Deletes a category only if `documentCount === 0` (`409` if documents are assigned).

---

## 6. Document APIs *(Authenticated)*

### `POST /api/documents`
Uploads a document using `multipart/form-data`. The uploader is derived automatically from the authenticated JWT (`req.user._id`).

**Form Fields**:
- `file` (File, **required**): `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.png`, `.jpg`, `.jpeg` with matching MIME type; max **10 MB**.
- `name` (String, **required**): Display name (max 150 chars).
- `category` (String ObjectId, **required**): Existing Category `_id`.
- `description` (String, optional): Max 1000 chars.

**Processing Pipeline**:
1. Multer writes to a UUID-named file in `os.tmpdir()` and validates extension, MIME type, and 10 MB limit.
2. Backend computes SHA-256 checksum and rejects duplicates (`409`).
3. Backend uploads to Cloudinary (`resource_type: 'raw'`, `type: 'authenticated'`, UUID `public_id`).
4. Backend saves metadata with `uploadedBy: req.user._id`; if MongoDB save fails, the Cloudinary asset is deleted.
5. Temporary file is always removed in `finally`.
6. Response populates `category` (`_id`, `name`) and `uploadedBy` (`_id`, `name`, `email`), while stripping internal Cloudinary fields.

### `GET /api/documents`
Supports server-side search (including uploader `name` and `email`), category filtering, sorting, and pagination:
`?search=invoice&category=ID&sortBy=uploadedAt&order=desc&page=1&limit=10`

### `GET /api/documents/:id`
Returns sanitized document metadata with populated `category` and `uploadedBy` (`name`, `email`).

### `GET /api/documents/:id/download`
Streams the file securely from Cloudinary via a short-lived signed URL with `Content-Disposition: attachment` and original filename/MIME type.

### `GET /api/documents/:id/preview`
Streams `PDF`, `PNG`, `JPG`, or `JPEG` with `Content-Disposition: inline` for in-app preview (`400` for non-previewable Office files).

### `DELETE /api/documents/:id`
- **Admin**: Can delete any document.
- **Regular User**: Can delete only documents where `uploadedBy === req.user._id` (`403` otherwise).
- Deletes from Cloudinary first, then removes the MongoDB record.
