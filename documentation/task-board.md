# Development Task Board

Status Legend: `To Do` | `In Progress` | `Completed`

| # | Task | Phase | Status | Notes |
|---|---|---|---|---|
| 1 | Set up Angular application | Phase 1 | Completed | Angular 21 workspace, Tailwind CSS v4, `@lucide/angular`, environments, and feature folders verified |
| 2 | Set up Node.js backend | Phase 1 | Completed | Express app, folder structure, dependencies, `/api/health`, and `.env.example` verified |
| 3 | Design database/schema | Phase 2 | Completed | Mongoose `Document` & `Category` models, unique `checksum` index, query indexes, and default category seeding verified |
| 4 | Configure Cloudinary | Phase 2 | Completed | Cloudinary SDK config, startup ping, and authenticated `raw` asset storage verified |
| 5 | Implement document upload and cloud storage | Phase 2 | Completed | Multer temp handling, extension/MIME/10MB validation, SHA-256 duplicate detection, Cloudinary upload/rollback, and temp cleanup verified |
| 6 | Create Category APIs | Phase 2 | Completed | `GET`, `POST`, `PUT`, `DELETE /api/categories` with live document counts & assignment protection verified |
| 7 | Create Document APIs | Phase 2 | Completed | `POST`, `GET` (search/filter/sort/paginate), `GET /:id`, `GET /:id/download`, `GET /:id/preview`, `DELETE /:id` verified |
| 8 | Create document upload UI | Phase 3 | Completed | Drag-and-drop, Reactive Form, validation, progress bar, and authenticated uploader display |
| 9 | Create document listing and search/filter UI | Phase 3 | Completed | Search, category filter, sort, pagination, responsive layout, details modal with preview |
| 10 | Implement download/delete functionality | Phase 3 | Completed | Blob download, inline PDF/image preview, role-aware delete, and confirmation dialog |
| 11 | Create Dashboard | Phase 3 | Completed | 4 live stat cards, category distribution, recent documents, and quick actions |
| 12 | Add validation, testing, and bug fixing | Phase 4 | In Progress | Backend Auth/RBAC/Cloudinary E2E and Angular unit/build verified; full browser UI integration test next |
| 13 | Prepare deployment configuration | Phase 5 | To Do | Vercel SPA fallback (`vercel.json`), Render config, `deployment.md`, `README.md` |
| 14 | Deploy frontend and backend | Phase 5 | To Do | Deploy to Render + Vercel and verify production environment |
