# MASTER PROMPT — DOCUMENT MANAGEMENT SYSTEM
## Spreadme | AI-Driven Development Test

Act as a senior full-stack software engineer, solution architect, UI/UX designer, DevOps engineer, and QA engineer.

Your responsibility is to design, develop, test, and deploy a complete Document Management System according to the requirements below.

This is a real technical assessment for a company. The final result must be a fully functional, professionally designed application with an integrated Angular frontend, Node.js backend, MongoDB database, and Cloudinary file storage.

**IMPORTANT: Do not stop after planning, generating boilerplate, or creating UI mockups. You must implement the entire application, connect all components, test the functionality, fix errors, prepare documentation, and assist with deployment.**

The project must work both locally and after cloud deployment.

---

# 1. PROJECT OBJECTIVE

Build a modern Document Management System that allows users to:

- Upload documents.
- Organize documents into categories.
- Search and filter documents.
- View document details and metadata.
- Download documents.
- Delete documents.
- Manage document categories.
- View dashboard statistics.

The application should be intuitive, responsive, professional, secure, and fully functional.

# 2. TECHNOLOGY STACK

Use the following technologies.

### Frontend

- Angular with TypeScript.
- Angular standalone components.
- Angular Router.
- Angular Reactive Forms.
- Angular HttpClient.
- Tailwind CSS.
- Lucide icons or an appropriate Angular icon library.
- RxJS for asynchronous operations.

Use a stable Angular version compatible with the installed Node.js environment.

### Backend

- Node.js.
- Express.js.
- MongoDB with Mongoose.
- Multer for file uploads.
- Cloudinary Node.js SDK for cloud file storage.
- Crypto module for SHA-256 checksum generation.
- dotenv for environment variables.
- cors for cross-origin configuration.
- Centralized error handling.

### Database

MongoDB Atlas free M0 cluster.

### File Storage

Cloudinary free plan.

Use Cloudinary to store all uploaded documents, including PDFs, Word documents, Excel files, and images.

**Do not use the local backend filesystem for permanent document storage.**

The backend should temporarily process uploaded files and transfer them to Cloudinary. Temporary files must be cleaned up after processing.

The MongoDB database should store document metadata and Cloudinary asset references, not the actual binary files.

### Deployment

Use the following free-tier deployment architecture:

- Angular frontend: Vercel.
- Node.js backend: Render free web service.
- Database: MongoDB Atlas free M0.
- Document storage: Cloudinary free plan.

Do not introduce paid infrastructure or services unnecessarily.

---

# 3. APPLICATION ARCHITECTURE

Create a clean and maintainable project structure.

document-management-system/
│
├── frontend/
│   └── Angular application
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js
│   │   │   └── cloudinary.js
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   │   ├── documentService.js
│   │   │   └── cloudinaryService.js
│   │   ├── utils/
│   │   └── app.js
│   ├── server.js
│   └── package.json
│
├── documentation/
│   ├── planning.md
│   ├── task-board.md
│   ├── api-documentation.md
│   ├── ai-usage.md
│   ├── testing-results.md
│   └── deployment.md
│
├── README.md
└── .gitignore

You may improve the structure if there is a strong technical reason.

Keep controllers, services, models, routes, middleware, and configuration separated.

Avoid unnecessarily complicated architecture.

---

# 4. DATABASE DESIGN

Create the following MongoDB collections.

### A. Documents

Fields:

- name: String, required.
- originalFileName: String, required.
- fileType: String, required.
- fileSize: Number, required.
- category: ObjectId reference to Category.
- description: String.
- uploadedBy: String, required.
- uploadedAt: Date.
- checksum: String, required and uniquely indexed.
- cloudinaryPublicId: String, required.
- cloudinaryAssetId: String, required.
- cloudinaryResourceType: String, required.
- cloudinaryDeliveryType: String, required.
- secureUrl: String, optional and used only for internal reference where appropriate.

Never expose Cloudinary API secrets or sensitive storage information to the Angular frontend.

### B. Categories

Fields:

- name: String, required and unique.
- description: String.
- createdAt: Date.
- updatedAt: Date.

### Default Categories

Seed these categories during initial database setup:

1. Contracts
2. Invoices
3. Reports
4. HR
5. Other

Prevent deletion of categories that are currently assigned to documents.

Implement appropriate MongoDB indexes for searching and duplicate detection.

Ensure the checksum has a unique database index so duplicate detection remains reliable even if two upload requests arrive simultaneously.

---

# 5. FUNCTIONAL REQUIREMENTS

## A. Dashboard

Create an attractive dashboard containing four statistic cards:

1. Total Documents.
2. Documents Uploaded This Month.
3. Total Categories.
4. Total Storage Used.

Also include:

- Recently uploaded documents.
- Recent document activity.
- Category-wise document distribution.
- Quick Upload button.
- View All Documents button.

All dashboard statistics must come from actual backend APIs and MongoDB data.

Do not use hardcoded statistics or fake charts.

## B. Document Upload

Create a polished upload interface.

### Supported formats

- PDF
- DOC
- DOCX
- XLS
- XLSX
- PNG
- JPG
- JPEG

Maximum file size: 10 MB.

### Upload form fields

- Document Name.
- Category.
- Description.
- Uploaded By.
- File Attachment.

### Requirements

- Support drag-and-drop file upload.
- Provide a file selection button.
- Show selected filename and file size.
- Show upload progress where practical.
- Validate all required fields.
- Validate file extensions, MIME types, and file size on the backend.
- Generate SHA-256 checksum.
- Prevent duplicate file uploads.
- Display clear success and error notifications.
- Refresh document listings after successful uploads.

Never trust frontend validation alone.

Generate safe, unique storage identifiers. Never use user-provided filenames directly as storage paths.

### Upload Flow

Implement this exact workflow:

1. User selects a document in Angular.
2. Angular submits the document and metadata using FormData.
3. Express receives the file through Multer.
4. Backend validates the extension, MIME type, and file size.
5. Backend calculates the SHA-256 checksum.
6. Backend checks MongoDB for an existing checksum.
7. If a duplicate exists, reject the upload with a meaningful error.
8. If valid, upload the file to Cloudinary.
9. Cloudinary returns its asset information.
10. Backend saves document metadata and Cloudinary identifiers in MongoDB.
11. Backend returns the successful response to Angular.
12. Temporary files are cleaned up.

If Cloudinary upload succeeds but MongoDB insertion fails, delete the uploaded Cloudinary asset to avoid orphaned files.

Handle database duplicate-key errors gracefully.

## C. Cloudinary Integration

This is a critical part of the application.

Use the official Cloudinary Node.js SDK.

Configure Cloudinary using environment variables:

- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET

### Upload requirements

- Use Cloudinary resource_type: raw for general document storage.
- Use appropriate raw asset upload methods.
- Preserve the original filename as metadata where practical.
- Use a unique public_id for each asset.
- Store the Cloudinary public_id and asset_id in MongoDB.
- Store the resource type and delivery type.
- Do not expose API credentials in frontend code.
- Do not rely on local filesystem persistence.

Use private or authenticated asset delivery wherever supported by the Cloudinary account and SDK.

Uploaded documents should not be publicly accessible merely because someone obtains a database record.

### Download requirements

Implement a backend download endpoint.

The backend should:

1. Retrieve the document metadata from MongoDB.
2. Obtain the Cloudinary asset identifier.
3. Generate an appropriate secure, time-limited download URL or proxy the file through the backend.
4. Return the document with the correct filename and content type.
5. Handle missing or inaccessible Cloudinary assets gracefully.

Use the current Cloudinary SDK's supported methods for the selected resource and delivery types.

Do not assume that an ordinary image URL works for raw documents.

Test PDF, DOCX, XLSX, and image downloads independently.

### Delete requirements

When a document is deleted:

1. Retrieve its Cloudinary identifiers from MongoDB.
2. Delete the corresponding Cloudinary asset using the correct resource type and delivery type.
3. Remove the MongoDB document record.
4. Return a meaningful response.

Handle Cloudinary deletion failures and database failures carefully.

Do not silently report successful deletion if the file still exists in Cloudinary.

Document the consistency and recovery strategy for partial failures.

### Cloudinary limits

The assignment has a maximum upload size of 10 MB.

Respect the actual limits of the Cloudinary free plan, including its raw file size restrictions and monthly credits.

Do not claim unlimited file storage or bandwidth.

---

## D. Document Listing

Create a professional document listing page.

Display:

- Document Name.
- File Type.
- Category.
- Uploaded By.
- Upload Date.
- File Size.
- Actions.

Implement:

1. Search documents by name, description, or uploader.
2. Filter documents by category.
3. Sort by newest and oldest upload date.
4. Server-side pagination.
5. Page size selection.
6. Document details.
7. Download.
8. Delete.

Provide:

- Loading states.
- Empty states.
- Error states.
- Confirmation dialog before deletion.
- Responsive table or card layout for mobile devices.

Search, filtering, sorting, and pagination must happen on the backend using MongoDB queries.

Do not simply filter a hardcoded array in Angular.

## E. Document Details

Create a document details view or modal.

Display:

- Document name.
- Original filename.
- Category.
- Description.
- Uploaded by.
- Upload date.
- File type.
- File size.

Provide a download button.

Where practical, provide inline previews for PDF and image files through an appropriately secured backend route.

For formats that cannot be previewed in the browser, provide a download option.

Do not expose private Cloudinary credentials or unrestricted private asset URLs.

## F. Category Management

Create a dedicated category management page.

Features:

- Display all categories.
- Add category.
- Edit category.
- Delete category.
- Show document count for each category.
- Prevent duplicate category names.
- Prevent deletion of categories currently associated with documents.

Use proper confirmation dialogs and validation.

---

# 6. BACKEND REST API

Implement the following REST APIs.

### Document APIs

POST /api/documents

Upload a document.

GET /api/documents

Get documents with search, filtering, sorting, and pagination.

GET /api/documents/:id

Get document details.

GET /api/documents/:id/download

Securely download document from Cloudinary.

DELETE /api/documents/:id

Delete document from Cloudinary and MongoDB.

### Category APIs

GET /api/categories

Get all categories.

POST /api/categories

Create category.

PUT /api/categories/:id

Update category.

DELETE /api/categories/:id

Delete category with appropriate usage validation.

### Dashboard API

GET /api/dashboard/stats

Return:

- Total documents.
- Documents uploaded this month.
- Total categories.
- Total storage used.
- Recently uploaded documents.
- Category-wise document counts.

### API IMPLEMENTATION REQUIREMENTS

Use:

- Proper HTTP status codes.
- Consistent JSON response structures.
- Input validation.
- Centralized error-handling middleware.
- Async/await.
- Appropriate MongoDB queries.
- Proper handling of invalid ObjectIds.
- Correct handling of missing documents and files.
- Meaningful error messages.

Document listing endpoint should support:

?search=invoice&category=ID&sortBy=uploadedAt&order=desc&page=1&limit=10

Return pagination metadata, including total records and total pages.

---

# 7. FRONTEND UI/UX DESIGN

Create a premium, modern SaaS-style interface rather than a generic generated admin dashboard.

### Design Direction

- Light theme.
- White and soft off-white backgrounds.
- Deep navy typography.
- Professional blue accent color.
- Subtle borders and shadows.
- Consistent spacing.
- Rounded cards and buttons.
- Minimal visual clutter.
- Modern typography.
- Lucide icons.

The application should feel like a professionally designed enterprise SaaS product.

Avoid:

- Excessive gradients.
- Unnecessary animations.
- Too many colors.
- Oversized headings.
- Generic dashboard templates.
- Excessive empty space.
- Emoji icons.
- Fake charts and fake data.

### Main Layout

Create a persistent sidebar and top navigation.

Sidebar:

- Brand / Application Logo.
- Dashboard.
- All Documents.
- Categories.
- Upload Document.

Top navigation:

- Current page title.
- Search shortcut if appropriate.
- User/profile display with a simple static Admin identity.
- Upload button.

Main content:

- Page-specific content.
- Consistent content width.
- Proper spacing and responsive behavior.

### Dashboard UI

Include:

- Welcome heading.
- Four statistic cards.
- Recent documents table.
- Category distribution chart.
- Quick actions.

### Documents UI

Include:

- File type icons.
- Category labels.
- Readable metadata.
- Action menus.
- Search input.
- Filter dropdown.
- Sorting.
- Pagination.

### Upload UI

Include:

- Drag-and-drop area.
- Form fields.
- File information.
- Validation messages.
- Upload progress.
- Submit and cancel buttons.

### Category UI

Use clean category cards or a table.

Provide clear Add, Edit, and Delete actions.

### Responsive Design

The application must work on:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Ensure the sidebar adapts appropriately on smaller screens.

---

# 8. FRONTEND-BACKEND INTEGRATION

Create Angular services for:

- DocumentService.
- CategoryService.
- DashboardService.

Use Angular HttpClient to communicate with the Express backend.

Configure the backend API base URL through Angular environment configuration.

Implement:

- Proper API request handling.
- Loading indicators.
- Error notifications.
- Form submission states.
- Document list refresh after CRUD operations.
- Correct file upload using FormData.
- Correct file download using Blob responses.
- Appropriate error handling for expired or unavailable download links.

Do not use mock APIs or localStorage as a substitute for database persistence.

All major application features must communicate with the actual backend.

---

# 9. SECURITY AND VALIDATION

Implement basic but meaningful security measures.

- Validate file extension and MIME type on the server.
- Enforce 10 MB maximum file size.
- Sanitize user inputs.
- Generate unique storage identifiers.
- Prevent path traversal.
- Avoid exposing filesystem paths.
- Restrict uploads to specified file formats.
- Handle malformed requests safely.
- Configure CORS appropriately.
- Keep MongoDB and Cloudinary credentials in environment variables.
- Never commit .env files.
- Never expose Cloudinary API secrets in Angular.
- Do not return unnecessary internal Cloudinary metadata to clients.
- Use secure document delivery.
- Handle failed uploads and deletions without silently losing data.

Authentication is not explicitly required by the assignment.

Do not waste development time implementing a complex authentication system. Use a simple Admin identity for the Uploaded By field.

Clearly document that this is a demonstration application and not a complete multi-user access-controlled document repository.

---

# 10. DEVELOPMENT TASK BOARD

Create documentation/task-board.md.

Track these tasks:

1. Set up Angular application.
2. Set up Node.js backend.
3. Design database/schema.
4. Configure Cloudinary.
5. Implement document upload and cloud storage.
6. Create Category APIs.
7. Create Document APIs.
8. Create document upload UI.
9. Create document listing and search/filter UI.
10. Implement download/delete functionality.
11. Create Dashboard.
12. Add validation, testing, and bug fixing.
13. Prepare deployment configuration.
14. Deploy frontend and backend.

Each task must have one of these statuses:

- To Do
- In Progress
- Completed

Update the task board as development progresses.

Do not mark a task Completed until it has actually been implemented and verified.

---

# 11. PLANNING DOCUMENT

Create documentation/planning.md.

Include:

- Requirement understanding.
- Application architecture.
- Database schema design.
- API list.
- Frontend pages and components.
- Data flow.
- Cloudinary integration strategy.
- Development approach.
- Assumptions.
- Technical decisions and reasoning.

Keep the document concise and professional.

---

# 12. AI-ASSISTED DEVELOPMENT DOCUMENTATION

Create documentation/ai-usage.md.

Document:

- AI tools used.
- Important prompts and approaches.
- Features where AI provided assistance.
- Issues or incorrect code generated by AI.
- How generated code was reviewed.
- How issues were corrected.
- How the application was tested.

Maintain factual records during development.

Do not invent issues, prompts, or test results.

---

# 13. TESTING

Test the complete application.

### Backend tests

Verify:

- MongoDB connection.
- Cloudinary connection/configuration.
- Category creation.
- Category update.
- Category deletion.
- Document upload.
- Invalid file rejection.
- Oversized file rejection.
- Duplicate file rejection.
- Cloudinary upload success.
- Cloudinary upload failure.
- MongoDB insertion failure after Cloudinary upload.
- Document search.
- Category filtering.
- Sorting.
- Pagination.
- Document details.
- Secure file download.
- Document deletion.
- Cloudinary asset cleanup.
- Dashboard statistics.

### Frontend tests

Verify:

- Navigation.
- Dashboard data loading.
- Upload form validation.
- Successful file upload.
- Search.
- Filters.
- Sorting.
- Pagination.
- Category CRUD.
- Document details.
- Download.
- Delete confirmation.
- Error handling.
- Responsive layout.

Test the complete upload-download-delete lifecycle using actual Cloudinary storage.

Fix all critical bugs before completion.

Create documentation/testing-results.md containing actual test results.

Do not claim a test passed if it was not executed.

---

# 14. README AND FINAL DOCUMENTATION

Create a professional README.md containing:

- Project overview.
- Technology stack.
- Key features.
- Project architecture.
- Prerequisites.
- Installation instructions.
- Environment variable configuration.
- MongoDB setup.
- Cloudinary setup.
- Backend startup instructions.
- Frontend startup instructions.
- API overview.
- Cloud storage explanation.
- Testing instructions.
- Deployment instructions.

Include example environment files without actual secrets.

### Backend environment variables

Create an example `.env.example` containing:

PORT=
MONGODB_URI=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLIENT_URL=
NODE_ENV=

### Frontend environment configuration

Configure:

API_BASE_URL=

Use separate development and production API URLs.

Never put private credentials in Angular environment files.

---

# 15. FREE-TIER DEPLOYMENT

Deployment is an important deliverable.

Use the following architecture:

### Frontend — Vercel

Deploy the Angular production build to Vercel.

Requirements:

- Connect the GitHub repository.
- Configure the correct frontend root directory.
- Configure the production build command.
- Configure the output directory.
- Add SPA fallback routing so Angular routes work after page refresh.
- Configure the production backend API URL.
- Verify that all pages load correctly.

### Backend — Render

Deploy the Express backend as a Render web service.

Requirements:

- Connect the GitHub repository.
- Configure the backend root directory.
- Configure the start command.
- Configure all environment variables.
- Connect MongoDB Atlas.
- Connect Cloudinary.
- Configure CORS to allow the deployed Vercel frontend.
- Implement a health-check endpoint.
- Handle service startup and database connection failures correctly.

IMPORTANT:

Render free web services have an ephemeral filesystem and can spin down after inactivity.

Therefore:

- Never rely on local filesystem storage for permanent uploaded documents.
- Use Cloudinary for all permanent document storage.
- Temporary upload files must be cleaned up.
- The application must remain functional after backend restarts and redeployments.

Document free-tier sleep behavior and possible initial request delays.

### Database — MongoDB Atlas

Requirements:

- Create a free M0 cluster.
- Configure a database user.
- Configure network access appropriately.
- Set the MongoDB connection string in Render environment variables.
- Verify successful connection from the deployed backend.

Never expose the database connection string in frontend code or GitHub.

### File Storage — Cloudinary

Requirements:

- Create a Cloudinary account.
- Configure cloud name, API key, and API secret.
- Store credentials in Render environment variables.
- Verify uploads using the deployed backend.
- Verify downloads and deletion.
- Monitor the free-plan usage limits.

Respect Cloudinary's actual free-tier limits. Do not claim unlimited storage, bandwidth, or file uploads.

### Deployment documentation

Create documentation/deployment.md containing:

- Account setup instructions.
- Deployment sequence.
- Environment variables.
- Build commands.
- Start commands.
- CORS configuration.
- Production API URL configuration.
- Common deployment errors and fixes.
- Post-deployment testing checklist.
- Free-tier limitations.

Do not claim the application is deployed until the deployment has actually been completed and verified.

If external account credentials or manual dashboard configuration are required, prepare everything possible and provide me with precise instructions for the remaining steps.

---

# 16. EXECUTION STRATEGY

Work autonomously and implement the complete application.

Follow this sequence.

### PHASE 1: ANALYSIS AND PLANNING

- Inspect the existing workspace.
- Understand all requirements.
- Create project structure.
- Prepare planning document.
- Create task board.
- Identify external credentials required.

### PHASE 2: BACKEND DEVELOPMENT

- Set up Express.
- Connect MongoDB.
- Configure Cloudinary.
- Create database models.
- Create category APIs.
- Create document APIs.
- Implement Cloudinary upload.
- Implement secure download.
- Implement Cloudinary deletion.
- Implement validation and duplicate detection.
- Implement dashboard APIs.
- Test backend APIs.

### PHASE 3: FRONTEND DEVELOPMENT

- Set up Angular.
- Configure routing.
- Create application layout.
- Build dashboard.
- Build document listing.
- Build upload functionality.
- Build category management.
- Build document details.
- Integrate all APIs.

### PHASE 4: INTEGRATION AND TESTING

- Run frontend and backend.
- Verify MongoDB operations.
- Verify Cloudinary operations.
- Test complete upload/download/delete flow.
- Test validation and edge cases.
- Fix runtime and compilation errors.
- Verify responsive behavior.

### PHASE 5: FINALIZATION AND DEPLOYMENT

- Complete README.
- Complete API documentation.
- Complete AI usage notes.
- Complete testing results.
- Update task board.
- Prepare deployment configuration.
- Deploy frontend and backend where credentials and account access permit.
- Verify production functionality.

---

# 17. IMPORTANT DEVELOPMENT RULES

1. Do not stop after producing a plan. Execute the implementation.
2. Do not generate a frontend that uses fake data.
3. Do not leave buttons or forms non-functional.
4. Do not use hardcoded dashboard statistics.
5. Do not ignore backend validation.
6. Do not use local storage as permanent document storage.
7. Do not expose Cloudinary API secrets to the frontend.
8. Do not expose unrestricted private document URLs.
9. Do not create unnecessary features outside the assignment.
10. Do not overengineer authentication.
11. Keep code modular, readable, and maintainable.
12. Avoid unnecessary dependencies.
13. Run build commands and resolve errors.
14. Verify API and frontend integration.
15. Maintain the task board throughout development.
16. Never claim functionality is complete without testing it.
17. Diagnose and fix dependency or configuration issues instead of silently skipping functionality.
18. Do not overwrite existing project files without inspecting them first.
19. Maintain compatibility with local development and cloud deployment.
20. Document important technical decisions so that I can explain them during the company evaluation.

If an operation requires external credentials, prepare the necessary code and configuration and tell me exactly which values I need to provide.

If a technical assumption is required, choose the simplest reliable approach and document it.

Do not wait for approval after every phase. Continue autonomously wherever possible.

---

# FINAL EXPECTATION

At the end, I expect:

- Complete Angular application.
- Working Node.js and Express REST API.
- Connected MongoDB Atlas database.
- Cloudinary file storage integration.
- Functional document upload.
- Functional document download.
- Functional document deletion.
- Functional duplicate detection.
- Search, filtering, sorting, and pagination.
- Functional category management.
- Dashboard with real statistics.
- Proper validation and error handling.
- Responsive professional UI.
- Complete project documentation.
- AI usage notes.
- Testing results.
- Updated task board.
- Deployment-ready configuration.
- Deployed frontend and backend, where external account setup permits.

Most importantly, I must be able to run the project locally and demonstrate its major functionalities without errors.

The deployed version must also support real document uploads, downloads, and deletions through Cloudinary.

Start by inspecting the workspace and creating the implementation plan. Then proceed with development phase by phase.

**Your ultimate objective is to deliver a working, testable, professionally designed Document Management System that satisfies the Spreadme AI-Driven Development Test, not merely a project that looks complete in the code editor.**