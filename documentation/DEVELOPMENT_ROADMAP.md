# Six-Week Development Roadmap — SCMS

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval)  
> **Timeline:** 6 Weeks (Phased, Testable Milestones — Never Big-Bang Generation)

---

## 1. Visual Timeline Overview

```mermaid
flowchart LR
    W1["Week 1<br/>Planning, DB Design,<br/>GitHub & Starters"] --> W2["Week 2<br/>Express Core, SQLite,<br/>MongoDB & CRUD APIs"]
    W2 --> W3["Week 3<br/>Auth, bcrypt, JWT,<br/>RBAC & Security"]
    W3 --> W4["Week 4<br/>React Dashboard, Auth UI,<br/>Customer UI & Integration"]
    W4 --> W5["Week 5<br/>CSV Streams, Photos,<br/>Logs, Notes, Reports & Email"]
    W5 --> W6["Week 6<br/>Integration, Security/API QA,<br/>Docs, Demo & Viva"]
```

---

## 2. Weekly Deliverables & Exit Gates

### Week 1 — Requirements, Architecture, Setup & Starters
- **Goal:** Lock architecture, schemas, API contract, repo, and starter apps.
- **Key Deliverables:**
  - All 9 planning docs + `AGENTS.md` approved by Pavan.
  - Private GitHub repo `Secure-Customer-Management-System`, `.gitignore`, `README.md`, branches (`main`, `develop`, 5 feature branches).
  - MongoDB Atlas M0 cluster created; DB Browser for SQLite installed.
  - `backend/` Express starter (`/api/health` working) + `frontend/` Vite React starter rendering cleanly.
  - `.env.example` templates committed for both frontend & backend.
- **Exit Gate:** Both starter servers boot cleanly; Pavan approves Week 1 baseline on `develop`.

### Week 2 — Express Backend, SQLite (M2), MongoDB (M8) & Initial CRUD (M1, M3, M9)
- **Goal:** Working database layers + initial Customer REST APIs tested in Postman.
- **Key Deliverables:**
  - Standalone SQLite Module 2 database (`schema.sql`, `seed.sql`, `sqliteDb.js`, `sqliteDemo.js`) demonstrating PK/FK/constraints, parameterized CRUD, and JOINs.
  - MongoDB Atlas connected via Mongoose (`db.js`).
  - All 6 core Mongoose models (`users`, `customers`, `activitylogs`, `customernotes`, `followups`, `importlogs`) + `counters` + `settings` with indexes.
  - Express modular layout + centralized error handler + `AppError` + `asyncHandler` + Zod validator middleware.
  - Customer CRUD APIs (`POST`, `GET`, `GET /:id`, `PUT`, `DELETE` soft-archive) + search, filter, sort, pagination.
- **Exit Gate:** SQLite demo runs cleanly & opens in DB Browser; Customer CRUD & search verified in Postman.

### Week 3 — Authentication, Security, RBAC & Protected Routes (M4, M5, M10)
- **Goal:** Complete backend security posture before connecting frontend screens.
- **Key Deliverables:**
  - `bcryptjs` password hashing & `jsonwebtoken` signing/verification.
  - `POST /api/auth/register` (locked to `staff`), `POST /api/auth/login`, `POST /api/auth/logout`, `GET/PATCH /api/auth/me`, `PATCH /api/auth/change-password`.
  - Controlled `seedAdmin.js` script reading env vars.
  - `auth` & `authorize` RBAC middleware + ownership helpers for `admin`, `manager`, `staff`.
  - `GET /api/users`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`.
  - `helmet`, strict `cors`, `rateLimiter` (stricter on login), `sanitizeInput` (NoSQL/prototype defense).
  - `activitylogs` recording wired into auth, role updates, and customer mutations.
- **Exit Gate:** All `TC-AUTH-*` and `TC-RBAC-*` Postman tests pass (`401`/`403`/`429` verified).

### Week 4 — React Frontend Core & Backend Integration
- **Goal:** Complete responsive UI for auth, dashboard shell, and customer management connected to live Express APIs.
- **Key Deliverables:**
  - CSS design system, `DashboardLayout` (sidebar + topbar), `AuthLayout`, `ProtectedRoute`, `RoleRoute`, `AuthContext`, Axios client (`withCredentials: true`).
  - Login & Registration pages with form validation and error feedback.
  - Dashboard page shell with live KPI cards (temporary basic stats until Week 5 reports).
  - Customer List page (search, status/city filter, sort, pagination, status badges, confirmation modal for archive).
  - Add/Edit Customer form page + Customer Detail page.
  - Responsive tablet/mobile navigation check.
- **Exit Gate:** Users can register, log in, log out, create/search/edit/archive customers end-to-end from the browser with backend RBAC enforced.

### Week 5 — Advanced Features: Streams, Files, Notes, Follow-ups, Reports & Email (M6, M7, M9, M10)
- **Goal:** Implement all differentiating full-stack & BDF Modules 6–7 features.
- **Key Deliverables:**
  - Notes (`POST/GET /api/customers/:id/notes`) & Follow-ups (`POST`, `GET`, `PATCH`) backend + UI tabs + dedicated Follow-ups page.
  - **File Handling (M6):** Async `fs` error/access logging + customer profile picture upload/download (`multer` + magic-byte `Buffer` check + UUID storage + MongoDB metadata) + UI dropzone/avatar.
  - **Streams (M7):** Streaming CSV import (`fs.createReadStream` → `Transform` validator → `importlogs` summary) & streaming CSV export (Mongoose cursor → escaping `Transform` → `res` pipe) + UI modal/buttons.
  - **Email (M6/M10):** Nodemailer service (welcome email, follow-up reminder, admin test endpoint) with safe non-blocking failure fallback.
  - **Reports & Analytics (M9):** MongoDB aggregation endpoints (`/reports/summary`, `/reports/customers`) + Recharts charts on Dashboard & Reports pages.
  - Admin pages: User Management, Activity Logs, Profile & System Settings UI.
- **Exit Gate:** Every feature listed in Section 3 (A–J) of the requirements works independently and in the browser.

### Week 6 — Full Integration, QA, Security Testing, Docs & Viva Prep
- **Goal:** Stabilize, verify, document, and rehearse for B.Tech evaluation.
- **Key Deliverables:**
  - Full PR merge to `develop` → regression testing → release merge to `main`.
  - Complete execution of `TESTING_PLAN.md` (positive, negative, security, RBAC, CSV, upload, email failure, SQLite).
  - Finalized `postman/SCMS_API_Collection.json` + environment JSON.
  - Bug fixing & UI polish (empty states, loading spinners, error banners, no console errors).
  - Final B.Tech report updates: screenshots, actual test results, conclusion, future enhancements, references, installation guide, and viva Q&A.
  - Full 5-member live demo rehearsal (each member explains their owned modules + overall architecture).
- **Exit Gate:** Stable `main` branch, zero critical bugs, complete documentation & viva readiness.

---

## 3. Weekly Task Chart by Team Member

| Week | Pavan (Lead / Architect) | Karthik (Backend) | Giri Babu (Database) | Mahanth (Auth & Security) | Rithesh (Frontend & QA) |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **W1** | Finalize docs, create GitHub repo/branches, enforce `.gitignore`, review starters | Scaffold `backend/` Express starter (`/api/health`), package setup | Create MongoDB Atlas cluster, install DB Browser for SQLite, draft schemas | Document JWT/RBAC rules, review `env.example` & security middleware plan | Scaffold `frontend/` Vite React starter, CSS tokens, wireframe layouts |
| **W2** | Review `feature/database` & `feature/customer-apis` PRs, track API contract alignment | Modular routes/controllers/services, error handler, Zod validation, Customer CRUD, search/filter/sort/paginate | Build Mongoose models + indexes (`db.js`) AND standalone SQLite M2 (`schema.sql`, `seed.sql`, `sqliteDemo.js`) | Design `sanitize`, `rateLimiter`, `cors` configs; prepare RBAC ownership helper spec | Build Postman skeleton collection + reusable UI components (`DataTable`, `Modal`, `Pagination`, `Layout`) |
| **W3** | Merge DB, API, Auth branches to `develop`; run cross-module integration smoke check | Wire `auth`/`authorize` + ownership helper into Customer routes; test duplicate & error cases | Seed sample Atlas data (`seedAdmin.js` support), verify Atlas indexes & query plans | Implement register/login/logout/`/me`/change-password, bcrypt, JWT, RBAC middleware, Helmet, CORS, rate limit, `activitylogs` | Build Login/Register pages, `AuthContext`, Axios interceptor, `ProtectedRoute`/`RoleRoute`, execute Auth/RBAC Postman tests |
| **W4** | Coordinate frontend–backend integration, fix contract mismatches, review UI/UX PRs | Support frontend bugs; finalize Notes & Follow-ups backend APIs | Optimize search/filter/follow-up indexes; verify ref integrity & archive flags | Verify backend blocks unauthorized calls directly from Postman (`401`/`403`/`429`) | Build Dashboard shell, Customer List/Search/Filter/Sort/Pagination, Add/Edit/Detail pages; verify responsiveness |
| **W5** | Build `reportService`/`reportController` aggregations, integrate Recharts dashboard/reports data flow | Implement `fileService`, `csvStream` (M7), profile photo upload/download (M6), Nodemailer service & import/export endpoints | Verify `importlogs`, `customernotes`, `followups`, `settings` collections & aggregation performance | Audit upload security (magic bytes), CSV formula escaping, auth on photo GET, Activity Logs API, Settings API RBAC | Build Notes/Follow-ups UI, CSV Import modal & Export button, Photo upload UI, Reports charts, Admin Users/Logs/Settings pages |
| **W6** | Final merge to `main`, full QA sign-off, finalize README & project report, lead demo rehearsal | Fix API/stream/email bugs; polish code comments & BDF M1/M3/M6/M7 viva notes | Prepare Atlas & DB Browser for SQLite live demo; verify M2/M8/M9 viva notes | Run full `SECURITY_PLAN.md` checklist & secret audit; prepare M4/M5/M10 viva notes | Run full `TESTING_PLAN.md`, finalize Postman JSON, capture screenshots, prepare UI & QA viva notes |

---

## 4. Risk Register & Contingency Buffer
| Risk | Likelihood | Impact | Mitigation |
| :--- | :---: | :---: | :--- |
| MongoDB Atlas network/IP block during college demo | Medium | High | Whitelist demo network IP early; keep a local MongoDB backup or hotspot ready as contingency. |
| SMTP email provider blocks app passwords | Medium | Low | Safe fallback wrapper guarantees app works with `emailSent: false` even offline/unconfigured; use Mailtrap or Ethereal for reliable dev testing. |
| Native module compile error for SQLite on Windows | Low–Med | Medium | Use `sqlite3` prebuilt binary or verify `node database/sqlite/sqliteDemo.js` in Week 2 (early fail-fast). |
| Merge conflicts on shared PC | Medium | Medium | Follow strict single-active-member rule and branch hygiene in `AGENTS.md`. |
| Scope creep (e.g., real-time WebSockets, payment gateways) | Medium | High | Strictly defer non-syllabus extras to "Future Enhancements" in the Week 6 report. |
