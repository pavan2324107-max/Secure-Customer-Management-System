# BDF 10-Module Syllabus Coverage Matrix — SCMS

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval)  
> **Purpose:** Connects every Backend Development Fundamentals (BDF) syllabus concept directly to SCMS features, planned source files, primary owners, and live viva demonstration evidence.  
> *(File paths reflect the approved architecture; mark Evidence Verified only after implementation and testing.)*

---

## Summary Coverage Table

| Module | BDF Syllabus Title | SCMS Feature Mapping | Planned Files (Evidence) | Primary Owner(s) |
| :---: | :--- | :--- | :--- | :--- |
| **M1** | Node.js & Express.js Fundamentals | Express REST server, modular routing, HTTP methods/status codes, JSON I/O, error handling | `backend/server.js`, `backend/src/app.js`, `backend/src/routes/index.js`, `backend/src/routes/healthRoutes.js` | Karthik (lead), Pavan |
| **M2** | SQLite & Relational Database Operations | Standalone relational DB exercise (Departments, Employees, Projects — NOT duplicating customers) | `database/sqlite/schema.sql`, `database/sqlite/seed.sql`, `database/sqlite/sqliteDb.js`, `database/sqlite/sqliteDemo.js` | Giri Babu |
| **M3** | RESTful API Development & Validation | Agreed REST contract, query/route params, Zod schemas, status codes, Postman suite | `backend/src/routes/*.js`, `backend/src/validators/*.js`, `backend/src/middleware/validate.js`, `postman/SCMS_API_Collection.json` | Karthik, Rithesh |
| **M4** | Authentication & User Management | Register, login, logout, `/me`, bcryptjs hashing, JWT issue/verify, auth middleware | `backend/src/services/authService.js`, `backend/src/controllers/authController.js`, `backend/src/middleware/auth.js`, `backend/src/models/User.js` | Mahanth |
| **M5** | Middleware, Authorization & Error Handling | Built-in/custom middleware pipeline, RBAC (`admin`/`manager`/`staff`), centralized error & logging | `backend/src/app.js`, `backend/src/middleware/authorize.js`, `requestLogger.js`, `rateLimiter.js`, `sanitize.js`, `errorHandler.js`, `utils/AppError.js`, `utils/logger.js` | Mahanth, Karthik |
| **M6** | File Handling & Asynchronous Operations | `fs`/`fs.promises` async logging, Multer profile photos, Buffer magic-byte validation, async/await email & DB ops | `backend/src/services/fileService.js`, `backend/src/utils/fileSignature.js`, `backend/src/utils/logger.js`, `backend/src/config/multer.js`, `backend/src/services/emailService.js` | Karthik, Rithesh |
| **M7** | Streams & Data Processing | Readable/Writable/Transform streams, piping, chunked CSV import validation & streaming CSV export with Buffer safety | `backend/src/utils/csvStream.js`, `backend/src/services/importExportService.js`, `backend/src/controllers/importExportController.js` | Karthik, Rithesh |
| **M8** | MongoDB & Node.js Integration | MongoDB Atlas connection, NoSQL modeling, Mongoose schemas, refs, validation & 6 core collections | `backend/src/config/db.js`, `backend/src/models/*.js` (`User`, `Customer`, `CustomerNote`, `FollowUp`, `ActivityLog`, `ImportLog`, `Counter`, `Setting`) | Giri Babu |
| **M9** | MongoDB CRUD APIs & Query Operations | Full CRUD, regex-escaped case-insensitive search, multi-field filter, sort, pagination, aggregation reports, Postman debugging | `backend/src/services/customerService.js`, `noteService.js`, `followUpService.js`, `reportService.js`, `utils/escapeRegex.js` | Karthik, Giri Babu, Pavan |
| **M10** | Secure MongoDB APIs & Backend Integration | End-to-end secured CRM APIs, bcrypt + JWT + RBAC + ownership checks + Helmet + rate limit + NoSQL/XSS/CSV/upload defense + final QA | `backend/src/app.js`, `middleware/*`, `services/*`, `frontend/src/services/api.js`, `documentation/SECURITY_PLAN.md`, `TESTING_PLAN.md` | Pavan, Mahanth, Full Team |

---

## Detailed Concept-by-Concept Mapping

### Module 1 — Node.js & Express.js Fundamentals
- **Node.js environment & NPM:** `backend/package.json`, `frontend/package.json`, npm scripts (`start`, `dev`, `seed:admin`, `sqlite:demo`).
- **HTTP server:** `backend/server.js` bootstrapping Express HTTP listener with graceful `SIGINT`/`SIGTERM` shutdown.
- **HTTP methods & status codes:** `GET`, `POST`, `PUT`, `PATCH`, `DELETE` mapped cleanly to `200`, `201`, `400`, `401`, `403`, `404`, `409`, `413`, `429`, `500`.
- **Express setup & modular routing:** `backend/src/app.js` + domain routers in `backend/src/routes/`.
- **Request/response & error handling:** Standardized JSON response envelope + `errorHandler.js`.
- **Viva Demo:** Hit `GET /api/health` and invalid route `GET /api/unknown` in Postman to show clean `200` and `404`.

### Module 2 — SQLite & Relational Database Operations
- **SQLite installation & integration:** Uses Node.js built-in **`node:sqlite` (`DatabaseSync`)** on Node 26 in `database/sqlite/sqliteDb.js` with `PRAGMA foreign_keys = ON` (avoids native C++ build tool failures on Windows while generating standard SQLite 3 `.db` files compatible with DB Browser for SQLite).
- **Tables, schemas, PK & constraints:** `departments`, `employees`, `projects`, `employee_projects` with `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL`, `CHECK`, `DEFAULT`.
- **SQL CRUD operations:** Full `INSERT`, `SELECT`, `UPDATE`, `DELETE` demonstrated in `sqliteDemo.js`.
- **Parameterized queries:** 100% `?` bound parameters preventing SQL injection.
- **Joins:** `INNER JOIN`, `LEFT JOIN ... GROUP BY`, and multi-table M:N junction `JOIN`.
- **Viva Demo:** Run `node database/sqlite/sqliteDemo.js` and open `database/sqlite/scms_module2.db` in **DB Browser for SQLite**.

### Module 3 — RESTful API Development & Validation
- **REST architecture & endpoints:** Resource-oriented URIs (`/api/customers`, `/api/customers/:id/notes`, `/api/follow-ups`, etc.).
- **Request & query params:** `:id` params, `req.body`, query filters (`?search=&status=&city=&sortBy=&order=&page=&limit=`).
- **Validation:** Zod schemas in `backend/src/validators/` run via `middleware/validate.js`.
- **JSON responses & Postman testing:** Uniform JSON envelope tested with `postman/SCMS_API_Collection.json`.
- **Viva Demo:** Show Postman rejecting malformed payload (`400 VALIDATION_ERROR`) and accepting valid payload (`201`).

### Module 4 — Authentication & User Management
- **Registration & login:** `POST /api/auth/register` (locked to `staff`) and `POST /api/auth/login`.
- **Password hashing:** `bcryptjs` (salt rounds `12`), `select: false` on `passwordHash`.
- **JWT generation & validation:** `jsonwebtoken` signed with `HS256` + `JWT_SECRET` from `.env`, verified on every request.
- **Authentication middleware:** `backend/src/middleware/auth.js` checking cookie/Bearer token and live `isActive` user status.
- **Viva Demo:** Show hashed password in MongoDB Atlas, decode JWT payload (confirm zero secrets inside), test invalid/missing token (`401`).

### Module 5 — Middleware, Authorization & Error Handling
- **Built-in & custom middleware:** `express.json`, `helmet`, `cors`, `cookieParser`, `requestLogger`, `rateLimiter`, `sanitize`, `validate`, `auth`, `authorize`.
- **Execution order:** Documented in `SYSTEM_ARCHITECTURE.md` Section 2.1 (`backend/src/app.js`).
- **Role-based authorization & protected routes:** `authorize('admin', 'manager')` + ownership helper blocking unauthorized access.
- **Centralized errors & error logging:** `AppError`, `asyncHandler`, `errorHandler`, sanitized log writes to `backend/logs/error.log`.
- **Viva Demo:** Login as `staff` and call `GET /api/activity-logs` or `DELETE /api/customers/:id` → show `403 FORBIDDEN`.

### Module 6 — File Handling & Asynchronous Operations
- **Node.js `fs` module:** Reading, writing, checking existence, and unlinking files in `fileService.js` and `logger.js`.
- **Sync vs. async:** Intentional non-blocking `fs.promises` / streams at runtime (avoid blocking the Express event loop); clear explanation of why sync (`readFileSync`) is avoided in request handlers and only acceptable during one-time startup/CLI scripts like `sqliteDemo.js`.
- **Callbacks, Promises & `async/await`:** `async/await` controllers/services + Promise-wrapped SQLite helpers (`sqliteDb.js`) + callback-based stream/Nodemailer events noted cleanly.
- **Buffer management:** Reading file header bytes into a `Buffer` in `utils/fileSignature.js` to validate JPEG/PNG/WebP magic bytes.
- **Async error handling:** `asyncHandler` wrapper + `try/finally` temp-file cleanup + safe email failure catch.
- **Viva Demo:** Upload valid `.png` (`200`), then upload renamed `.txt` as `.png` (`400 INVALID_FILE`) and inspect saved UUID file + MongoDB metadata.

### Module 7 — Streams & Data Processing
- **Readable streams:** `fs.createReadStream(tempCsvPath)` for CSV import; Mongoose `.cursor()` for export.
- **Writable streams:** Express `res` object receiving streamed CSV chunks; `backend/logs/` write stream.
- **Duplex & Transform streams:** Custom `stream.Transform` classes in `utils/csvStream.js` handling chunked CSV parsing, row validation, duplicate checking, and CSV export formatting with formula-injection escaping.
- **Stream piping & error handling:** `pipeline()` (from `node:stream/promises`) for automatic backpressure, cleanup, and error propagation without memory leaks.
- **Buffer management:** Safe chunk boundary buffering so rows split across TCP/disk chunks are never corrupted.
- **Viva Demo:** Import a mixed valid/duplicate/invalid CSV and inspect the `importlogs` summary; export filtered customers as a streamed CSV download.

### Module 8 — MongoDB & Node.js Integration
- **MongoDB Atlas & NoSQL concepts:** Cloud M0 cluster, document modeling, referencing vs. embedding explained in `DATABASE_DESIGN.md`.
- **Connection & Mongoose:** `backend/src/config/db.js` connecting via `MONGODB_URI` with event listeners.
- **Schemas, models & collections:** `users`, `customers`, `customernotes`, `followups`, `activitylogs`, `importlogs` (+ `counters`, `settings`).
- **Viva Demo:** Show Atlas collections, schema validation rules, and indexes in MongoDB Atlas UI.

### Module 9 — MongoDB CRUD APIs & Query Operations
- **CRUD:** Create, Read, Update, Soft-Archive/Delete across customers, notes, and follow-ups.
- **Filtering & case-insensitive search:** Dynamic query builder for `status`, `city`, and regex-escaped `search` across `fullName`, `email`, `phone`, `customerCode`.
- **Sorting & pagination:** Whitelisted `sortBy`/`order`, `skip`/`limit`, total count & metadata.
- **Aggregation pipelines:** `reportService.js` calculating status counts, city distribution, monthly growth trends, and follow-up statistics.
- **Viva Demo:** Run compound Postman query `?search=rah&status=active&city=Hyderabad&sortBy=fullName&order=asc&page=1&limit=5` and hit `/api/reports/customers`.

### Module 10 — Secure MongoDB APIs & Backend Integration
- **Secure CRUD APIs:** Every DB route requires JWT + role + ownership check + Zod validation.
- **Full-stack integration:** React frontend (`Axios` + `AuthContext` + `Recharts`) seamlessly consuming secured MongoDB APIs.
- **Final security testing:** Complete `SECURITY_PLAN.md` checklist + `TESTING_PLAN.md` execution (NoSQL injection, XSS, CSV formula injection, IDOR, rate limiting, tampered JWT, malicious upload).
- **Viva Demo:** End-to-end live walkthrough across `admin`, `manager`, and `staff` accounts demonstrating different permissions and real-time analytics.
