# System Architecture — Secure Customer Management System (SCMS)

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval)  
> **Architectural Style:** Decoupled Client–Server SPA + Modular Layered REST API  
> **Communication:** HTTP/HTTPS JSON (plus `multipart/form-data` for uploads and `text/csv` streams for export)

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    User["Users (Admin / Manager / Staff)"]
    Frontend["React + Vite Frontend (SPA)<br/>React Router | Axios | Recharts"]
    
    subgraph Backend["Express.js Backend (Modular Layered API)"]
        direction TB
        SecMW["Global Middleware<br/>Helmet | CORS | Rate Limiter | JSON Parser | Logger"]
        AuthMW["Authentication Middleware (JWT Verify)"]
        RbacMW["Authorization Middleware (RBAC)"]
        ValMW["Validation Middleware (Zod)"]
        Routes["Routes Layer"]
        Controllers["Controllers Layer"]
        Services["Services Layer"]
        ErrMW["Centralized Error & 404 Handler"]
    end

    MongoDB[("MongoDB Atlas<br/>Primary NoSQL Database")]
    SQLite[("SQLite Database<br/>BDF Module 2 Exercise")]
    FS[("Local File System<br/>uploads/ | logs/")]
    SMTP["Email Service<br/>Nodemailer (SMTP)"]

    User --> Frontend
    Frontend -->|"HTTP / JSON / Cookies / Multipart"| SecMW
    SecMW --> Routes
    Routes --> AuthMW --> RbacMW --> ValMW --> Controllers --> Services
    Controllers --> ErrMW
    Services --> MongoDB
    Services --> FS
    Services --> SMTP
    Services -.->|"Isolated Module 2 CLI/Demo"| SQLite
```

### Key Architectural Principles
1. **Separation of Concerns:** Frontend (`frontend/`) and Backend (`backend/`) are independent Node packages with distinct `package.json` files and scripts.
2. **Layered Backend:** Every request flows cleanly through `Route -> Middleware -> Controller -> Service -> Model/Utility`. No monolithic `index.js` files.
3. **Fail-Closed Security:** Routes are protected by default; only explicitly public auth endpoints (`/api/auth/register`, `/api/auth/login`) and a minimal `/api/health` endpoint skip JWT verification.
4. **Database Isolation:** MongoDB Atlas stores all live CRM data. SQLite (`database/sqlite/`) is strictly an isolated BDF Module 2 relational database exercise and does **not** duplicate live customer records.

---

## 2. Express Backend Architecture (`backend/`)

### 2.1 Middleware Pipeline Order (`backend/src/app.js`)
Middleware order matters for security and error handling:

1. `helmet()` — sets HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, CSP, etc.).
2. `cors(corsOptions)` — allows only configured frontend origins (`CLIENT_URL`) with `credentials: true`.
3. `globalLimiter` — general API rate limiter (e.g., 100 requests / 15 min per IP; stricter limiter mounted on `/api/auth/login` and `/api/auth/register`).
4. `express.json({ limit: '1mb' })` & `express.urlencoded({ extended: true, limit: '1mb' })` — bounded body parsing to mitigate DoS.
5. `cookieParser()` — parses `httpOnly` auth cookie when present.
6. `sanitizeInput` — custom middleware stripping dangerous keys starting with `$` or containing `.` (NoSQL injection defense) and guarding against `__proto__` pollution.
7. `requestLogger` — logs HTTP method, route, status code, response time, and request ID (never logs passwords, tokens, cookies, or authorization headers).
8. **Static/Protected Upload Guard** — profile pictures are served through a dedicated authenticated route `GET /api/customers/:id/photo` (or validated path handler) rather than exposing the raw `/uploads` folder publicly.
9. **API Route Mounting** (`/api/health`, `/api/auth`, `/api/users`, `/api/customers`, `/api/follow-ups`, `/api/activity-logs`, `/api/reports`, `/api/notifications`, `/api/settings`, optional `/api/sqlite-lab`).
10. `notFoundHandler` — converts unmatched routes into a structured `404` `AppError`.
11. `errorHandler` — centralized error middleware normalizing Zod errors, Mongoose `CastError`/`ValidationError`/`11000` duplicate keys, Multer limits, JWT errors, and unexpected `500` errors into consistent JSON responses. Logs full details to `backend/logs/error.log` (sanitized) and hides stack traces when `NODE_ENV === 'production'`.

### 2.2 Layer Responsibilities

| Layer | Directory | Responsibility | Must NOT Do |
| :--- | :--- | :--- | :--- |
| Entrypoint | `backend/server.js` | Load env, connect MongoDB, start HTTP server, graceful shutdown (`SIGINT`/`SIGTERM`), handle unhandled rejections | Define routes or business logic |
| App Assembly | `backend/src/app.js` | Configure Express app, mount middleware, mount routers, register error handler | Open DB connections directly |
| Config | `backend/src/config/` | `env.js` (validated env vars), `db.js` (Mongoose connection), `cors.js`, `mailer.js`, `multer.js` | Hardcode secrets |
| Routes | `backend/src/routes/` | Map URLs + HTTP methods to middleware & controller functions | Contain SQL/Mongoose queries |
| Middleware | `backend/src/middleware/` | `auth.js`, `authorize.js`, `validate.js`, `rateLimiter.js`, `sanitize.js`, `upload.js`, `errorHandler.js`, `requestLogger.js` | Return inconsistent error shapes |
| Validators | `backend/src/validators/` | Zod schemas for body, params, and query strings | Mutate DB directly |
| Controllers | `backend/src/controllers/` | Parse validated input, call services, format HTTP status + JSON response | Duplicate heavy business logic |
| Services | `backend/src/services/` | Core business logic, DB orchestration, ownership checks, CSV streams, email sending, file ops, audit logging | Depend on `res.json()` |
| Models | `backend/src/models/` | Mongoose schemas, indexes, schema-level validation, hooks | Handle HTTP requests |
| Utilities | `backend/src/utils/` | `AppError.js`, `asyncHandler.js`, `logger.js` (`fs` async logging), `generateCustomerId.js`, `csvStream.js`, `fileSignature.js`, `seedAdmin.js` | Hold route state |

### 2.3 Standard Response Envelope
To simplify frontend integration (Rithesh) and Postman assertions:

- **Success (single item / action):**
  ```json
  {
    "success": true,
    "message": "Customer created successfully",
    "data": { ... }
  }
  ```
- **Success (paginated list):**
  ```json
  {
    "success": true,
    "message": "Customers fetched successfully",
    "data": [ ... ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 42,
      "totalPages": 5,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
  ```
- **Error:**
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Request validation failed",
      "details": [
        { "field": "email", "message": "Please provide a valid email address" }
      ]
    }
  }
  ```

### 2.4 Key Backend Subsystems
- **File Handling (`backend/src/utils/logger.js` & `backend/src/services/fileService.js`):** Demonstrates `fs.promises`, `fs.readFile`/`writeFile`/`unlink`, Buffer magic-byte checks (PNG/JPEG/WebP signatures), and async error handling (BDF Module 6).
- **Streaming CSV Pipeline (`backend/src/utils/csvStream.js` & `backend/src/services/importExportService.js`):**
  - *Import:* `fs.createReadStream(tempPath)` → custom `Transform` stream (line splitter, quote-aware CSV parser, row validator, formula-injection sanitizer, batch writer) → cleans up temp file in `finally` → writes summary to `importlogs`.
  - *Export:* Mongoose `.cursor()` → `Readable` stream → custom `Transform` stream (CSV serializer with formula-injection escaping) → piped directly to Express `res` (`Writable` stream) with `Content-Type: text/csv` and `Content-Disposition: attachment` (BDF Module 7).
- **Email Service (`backend/src/services/emailService.js`):** Wraps Nodemailer transport configured via `.env`. Provides `sendWelcomeEmail()`, `sendFollowUpReminder()`, and `sendSystemNotification()`. Every send is wrapped in `try/catch` returning `{ sent: boolean, reason?: string }`. When `SMTP_HOST` is omitted in local dev, logs a safe mock notice instead of crashing.
- **Activity Audit Service (`backend/src/services/activityService.js`):** Reusable helper invoked by Auth, Customer, User, Note, Follow-up, and Import services to record structured events into `activitylogs`.

---

## 3. React Frontend Architecture (`frontend/`)

### 3.1 Component & State Strategy
- **Routing:** React Router v6 with nested layouts:
  - `AuthLayout` — clean centered card layout for `/login` and `/register`.
  - `DashboardLayout` — persistent responsive Sidebar + Top Navbar + `<Outlet />` for authenticated routes.
- **Route Guards:**
  - `ProtectedRoute` — redirects unauthenticated users to `/login` while checking `/api/auth/me`.
  - `RoleRoute` — checks `allowedRoles` for UX routing (e.g., `/users` and `/activity-logs` only for `admin`; `/reports` for `admin` and `manager`). **Security is always enforced on the backend regardless of UI state.**
- **Global State (`frontend/src/context/`):**
  - `AuthContext.jsx` — stores current `user`, `isAuthenticated`, `isLoading`, `login()`, `register()`, `logout()`, `refreshUser()`. Keeps auth minimal (relies on `httpOnly` cookie or memory/session-safe token policy described in `SECURITY_PLAN.md`).
  - `ToastContext.jsx` (or reusable notification hook) — uniform success/error feedback toasts.
- **API Service Layer (`frontend/src/services/`):**
  - `api.js` — single Axios instance configured with `baseURL: import.meta.env.VITE_API_BASE_URL`, `withCredentials: true`, and response interceptor handling `401` (clears session, redirects to `/login`) and normalized error message extraction.
  - Domain modules: `authService.js`, `customerService.js`, `noteService.js`, `followUpService.js`, `reportService.js`, `userService.js`, `activityService.js`, `importExportService.js`, `settingsService.js`.
- **Charts & Analytics:** **Recharts** (`ResponsiveContainer`, `BarChart`, `PieChart`, `LineChart`/`AreaChart`, `Tooltip`) for crisp, responsive, React-native charts. *(Alternative noted: Chart.js; Recharts is selected for simpler React component composition.)*

### 3.2 Page & Route Map

| Route Path | Page Component | Allowed Roles (UX) | Purpose |
| :--- | :--- | :--- | :--- |
| `/login` | `LoginPage.jsx` | Public | Email/password login, validation, rate-limit feedback |
| `/register` | `RegisterPage.jsx` | Public | Self-registration (creates `staff` account) |
| `/` | Redirect → `/dashboard` | Authenticated | Default landing |
| `/dashboard` | `DashboardPage.jsx` | All | KPI cards, recent customers, follow-up summary, role-aware charts |
| `/customers` | `CustomerListPage.jsx` | All | Search, filter (status/city), sort, pagination, import/export actions |
| `/customers/new` | `CustomerFormPage.jsx` | All | Add customer with client + server validation |
| `/customers/:id/edit` | `CustomerFormPage.jsx` | All (backend checks scope) | Edit customer & upload/replace photo |
| `/customers/:id` | `CustomerDetailPage.jsx` | All (backend checks scope) | Full profile, photo, embedded notes & follow-up tabs, archive button |
| `/follow-ups` | `FollowUpsPage.jsx` | All (scoped) | View/filter pending/completed/cancelled follow-ups, mark complete, send reminder |
| `/reports` | `ReportsPage.jsx` | `admin`, `manager` | City distribution, growth trend, status breakdown, follow-up stats, CSV export |
| `/users` | `UserManagementPage.jsx` | `admin` | List users, update roles, assign manager, toggle active state |
| `/activity-logs` | `ActivityLogsPage.jsx` | `admin` | Filterable audit trail table (action, actor, date range) |
| `/settings` | `SettingsPage.jsx` | All (System tab `admin` only) | Personal profile, change password, Admin system settings |
| `*` | `NotFoundPage.jsx` | Public | Clean 404 screen |

### 3.3 Reusable UI Components (`frontend/src/components/`)
- `Sidebar.jsx`, `Navbar.jsx`, `Breadcrumbs.jsx`
- `StatCard.jsx`, `DataTable.jsx`, `Pagination.jsx`, `SearchFilterBar.jsx`
- `StatusBadge.jsx`, `Avatar.jsx`, `Modal.jsx`, `ConfirmDialog.jsx`
- `LoadingSpinner.jsx`, `EmptyState.jsx`, `ErrorBanner.jsx`, `FileDropzone.jsx`
- `ImportCsvModal.jsx` (displays validation summary & row-level error report)
- `ProtectedRoute.jsx`, `RoleRoute.jsx`

### 3.4 Styling & Design System (`frontend/src/styles/`)
- Modern, clean CSS3 with CSS Custom Properties (`variables.css`) — no unnecessary heavy UI framework bloat.
- Color Palette: Neutral slate surfaces (`#F8FAFC` background, `#FFFFFF` cards, `#E2E8F0` borders), crisp navy/indigo primary (`#1E3A8A` / `#2563EB`), semantic status tokens (green active/completed, amber pending, red danger/error, slate archived).
- Typography: `Inter` / system sans-serif stack, tabular numerals for KPI counts and table IDs.
- Responsive breakpoints: Desktop (`>= 1024px` fixed sidebar), Tablet (`768px–1023px` collapsible sidebar), Mobile (`< 768px` drawer navigation + horizontally scrollable tables).

---

## 4. Complete Project Folder Structure

> Note: Matches the specification in Section 10 of the project requirements. Additions (`validators/`, `scripts/`, `database/sqlite/` files) are small, well-isolated, and explained below.

```text
Secure Customer Management System/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── assets/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, db.js, cors.js, mailer.js, multer.js
│   │   ├── controllers/     # auth, user, customer, note, followUp, activity, report, importExport, notification, settings
│   │   ├── middleware/      # auth, authorize, validate, rateLimiter, sanitize, upload, errorHandler, requestLogger
│   │   ├── models/          # User, Customer, ActivityLog, CustomerNote, FollowUp, ImportLog, Counter, Setting
│   │   ├── routes/          # index.js + domain route files
│   │   ├── services/        # business logic, email, file, csv stream, audit log, report aggregations
│   │   ├── utils/           # AppError, asyncHandler, logger, generateCustomerId, csvStream, fileSignature, seedAdmin
│   │   ├── validators/      # Zod validation schemas per domain
│   │   └── app.js
│   ├── uploads/
│   │   ├── customers/       # Validated customer profile pictures (gitignored contents)
│   │   └── temp/            # Transient CSV upload staging (auto-deleted after stream)
│   ├── logs/                # access.log, error.log (gitignored contents)
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── database/
│   └── sqlite/              # Standalone BDF Module 2 relational exercise
│       ├── schema.sql       # DDL: tables, PK, FK, UNIQUE, CHECK constraints
│       ├── seed.sql         # Sample relational records
│       ├── sqliteDb.js      # Node.js connection helper
│       ├── sqliteDemo.js    # Runnable CRUD, parameterized query & JOIN demo
│       └── scms_module2.db  # Generated locally (gitignored)
│
├── documentation/           # All 9 architecture & planning markdown docs
├── postman/                 # Exported Postman collection & environment JSONs (no secrets)
├── AGENTS.md                # Shared Antigravity workflow & coding rules
├── README.md                # Setup, run instructions, repo overview (created in Week 1)
└── .gitignore               # Ignores .env, node_modules, uploads/*, logs/*, *.db
```

### Explained Adaptations vs. Initial Sketch
1. **`backend/src/models/Counter.js` & `Setting.js`:** Small internal helper models — `Counter` guarantees race-free sequential `CUST-00001` IDs; `Setting` backs Admin-only system settings.
2. **`backend/uploads/temp/`:** Staging directory for incoming CSV uploads so Node.js `fs.createReadStream` can stream rows and immediately unlink the temp file afterward.
3. **`frontend/.env.example` & `backend/.env.example`:** Safe committed templates documenting required env keys without secrets.

---

## 5. Cross-Cutting Request Sequence (Example: Create Customer)

```mermaid
sequenceDiagram
    actor Staff
    participant UI as React Frontend
    participant MW as Auth/RBAC/Zod MW
    participant Ctrl as customerController
    participant Svc as customerService
    participant DB as MongoDB Atlas
    participant Audit as activityService

    Staff->>UI: Submit Add Customer Form
    UI->>MW: POST /api/customers (JSON + Auth)
    MW->>MW: Verify JWT & role (admin/manager/staff)
    MW->>MW: Validate & sanitize body (Zod)
    MW->>Ctrl: Forward req.user + validated body
    Ctrl->>Svc: createCustomer(data, req.user)
    Svc->>DB: Check duplicate email/phone
    Svc->>DB: Generate unique CUST-XXXXX via Counter
    Svc->>DB: Insert Customer document
    Svc->>Audit: Log CUSTOMER_CREATED (non-blocking safe)
    Audit->>DB: Insert ActivityLog
    Svc-->>Ctrl: Saved customer DTO
    Ctrl-->>UI: 201 Created { success: true, data }
    UI-->>Staff: Toast success & navigate to profile
```

---

## 6. Deployment & Environment Topology (Local Demo / Optional Cloud)
- **Local Development & B.Tech Demo:**
  - Frontend: `http://localhost:5173` (Vite dev server)
  - Backend: `http://localhost:5000` (Express API)
  - MongoDB: MongoDB Atlas M0 cluster (IP allowlisted for demo environment)
  - SQLite: Local file `database/sqlite/scms_module2.db` inspected with **DB Browser for SQLite**
- **Optional Future Production Hosting:** Frontend on Vercel/Netlify, Backend on Render/Railway, with HTTPS enforced and `NODE_ENV=production`.
