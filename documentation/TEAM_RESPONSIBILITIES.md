# Team Responsibilities, Dependencies & Collaboration Guide — SCMS

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval)  
> **Team Size:** 5 Members | **Mode:** Shared Computer & Shared Antigravity Workspace

---

## 1. Detailed Five-Member Responsibility Chart

| Member | Role | Core Ownership & Deliverables | Owned Folders / Primary Files | Git Branch |
| :--- | :--- | :--- | :--- | :--- |
| **1. Pavan** | Team Leader, System Architect & Integration Lead | • Overall planning, architecture & API contract governance<br>• Repository setup, branch protection, PR code reviews & merges<br>• Frontend–backend integration coordination<br>• Dashboard data flow, reports & analytics integration<br>• Ensure 100% coverage of all 10 BDF modules<br>• Final QA sign-off, documentation consolidation & viva demo lead | `documentation/`, `AGENTS.md`, `README.md`, `backend/src/routes/index.js`, `backend/src/services/reportService.js`, `backend/src/controllers/reportController.js`, integration fixes | `main`, `develop` (plus PR merges) |
| **2. Karthik** | Backend Developer | • Node.js & Express.js server bootstrap (`server.js`, `app.js`)<br>• Modular routes, controllers, services & Zod validators<br>• Customer CRUD APIs + atomic `CUST-XXXXX` generator<br>• Search, filter, sort & pagination APIs<br>• Customer notes & follow-up APIs<br>• Centralized error handling & request logging<br>• Nodemailer email service & Multer/CSV backend integration (with Rithesh) | `backend/server.js`, `backend/src/app.js`, `backend/src/controllers/` (customer, note, followUp, notification, importExport), `backend/src/services/` (customer, note, followUp, email, importExport, file), `backend/src/validators/`, `backend/src/utils/` (csvStream, fileSignature, AppError, asyncHandler, logger) | `feature/customer-apis` |
| **3. Giri Babu** | Database Developer | • MongoDB Atlas cluster configuration & Mongoose connection (`db.js`)<br>• Mongoose schemas, models, validation, timestamps & references<br>• Collections: `users`, `customers`, `activitylogs`, `customernotes`, `followups`, `importlogs` (+ `counters`, `settings`)<br>• Compound & search/filter indexes<br>• Standalone SQLite Module 2 schema, seed data, parameterized CRUD, joins & demo script<br>• DB verification in Atlas & DB Browser for SQLite | `backend/src/config/db.js`, `backend/src/models/*.js`, `backend/src/utils/seedAdmin.js` (coordinated w/ Mahanth), `database/sqlite/*` | `feature/database` |
| **4. Mahanth** | Authentication & Security Developer | • User registration, login, logout, `/me`, change-password<br>• `bcryptjs` password hashing & JWT generation/verification<br>• `auth` & `authorize` (RBAC) middleware<br>• `admin`, `manager`, `staff` permissions & ownership helpers<br>• Helmet, CORS, rate limiting (esp. login) & input sanitization<br>• Activity log audit helper integration for auth/role actions<br>• Unauthorized access & security testing | `backend/src/config/cors.js`, `backend/src/middleware/` (auth, authorize, rateLimiter, sanitize), `backend/src/controllers/` (auth, user, activity), `backend/src/services/` (auth, user, activity), `backend/src/routes/` (auth, user, activity) | `feature/auth-security` |
| **5. Rithesh** | Frontend, Advanced Features & Testing Developer | • React + Vite SPA scaffold, layouts, routing & CSS design system<br>• Login, Register, Dashboard, Customer List/Form/Detail, Notes, Follow-ups, Reports, Users, Activity Logs & Settings UI<br>• Responsive layout, reusable components, loading/error states, confirmation dialogs<br>• CSV import/export UI & customer profile picture upload UI<br>• Recharts visualizations (wired with Pavan)<br>• Postman collection, positive/negative/integration testing & final report screenshots | `frontend/*`, `postman/*`, `documentation/TESTING_PLAN.md` (results updates) | `feature/react-frontend`, `feature/advanced-features` |

> **Collaboration Principle:** Ownership means **accountability**, not isolation. Dependent features (e.g., Auth + User Model, Customer API + RBAC, CSV Stream + Frontend Import Modal, Reports API + Recharts UI) require brief joint handoffs documented in PR notes.

---

## 2. RACI Matrix (Key Workstreams)

*(R = Responsible, A = Accountable, C = Consulted, I = Informed)*

| Workstream | Pavan | Karthik | Giri Babu | Mahanth | Rithesh |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Architecture & API Contract | A/R | C | C | C | C |
| MongoDB Schemas & Indexes | A | C | R | C | I |
| SQLite Module 2 Exercise | A | I | R | I | C |
| Express Server & Customer APIs | A | R | C | C | I |
| Auth, JWT, bcrypt & RBAC | A | C | C | R | I |
| Security Hardening & Rate Limiting | A | C | I | R | I |
| CSV Streams & Photo Uploads | A | R | C | C | R (UI) |
| Email Notifications (Nodemailer) | A | R | I | C | C (UI) |
| Activity Logs & Audit Trail | A | C | C | R | C (UI) |
| React Frontend & Responsive UI | A | C | I | C | R |
| Reports Aggregation & Charts | A/R | C | C | I | R (UI) |
| Postman & Integration Testing | A | C | C | C (Sec) | R |
| Final Docs & Viva Prep | A/R | C | C | C | C |

---

## 3. Module Dependencies & Possible Integration Conflicts

Identifying dependencies **before coding** prevents rework and merge conflicts:

| # | Dependency / Potential Conflict | Affected Members | Prevention / Mitigation Rule |
| :--- | :--- | :--- | :--- |
| 1 | **`User` model fields** (`passwordHash`, `role`, `managerId`, `isActive`) needed by Auth | Giri Babu → Mahanth | Freeze `DATABASE_DESIGN.md` schema first. Giri merges `feature/database` models into `develop` **before** Mahanth codes auth services. |
| 2 | **`Customer` model fields** (`customerCode`, `assignedTo`, `isArchived`, `profilePhoto`) needed by CRUD, Notes, Follow-ups, Reports, CSV | Giri Babu → Karthik, Pavan, Rithesh | Agree on exact camelCase field names (`fullName`, `customerCode`, `assignedTo`, etc.) in `DATABASE_DESIGN.md` before coding. |
| 3 | **Shared Express `app.js` & `routes/index.js` edits** | Karthik, Mahanth, Pavan | Only **one** branch edits `app.js` at a time. Each domain exports its own router file; Pavan coordinates mounting them into `routes/index.js`. |
| 4 | **Express route shadowing (`/import`, `/export` vs `/:id`)** | Karthik, Rithesh | Mount static routes (`/import`, `/export`, `/import-logs`) **above** `/:id` in `customerRoutes.js`. |
| 5 | **Auth token transport mismatch (Cookie vs `Bearer`)** | Mahanth ↔ Rithesh | Contract locked in `API_DOCUMENTATION.md`: backend sets `httpOnly` cookie **and** accepts `Authorization: Bearer`. Frontend Axios uses `withCredentials: true`. |
| 6 | **Response JSON envelope drift** | Karthik, Mahanth ↔ Rithesh | All endpoints return `{ success, message, data, pagination? }` or `{ success: false, error: { code, message, details } }`. |
| 7 | **CORS & Vite port mismatch** | Mahanth, Karthik ↔ Rithesh | Lock `CLIENT_URL=http://localhost:5173` and `VITE_API_BASE_URL=http://localhost:5000/api` in `.env.example`. |
| 8 | **RBAC ownership rules (`staff` vs `manager` vs `admin`)** | Mahanth ↔ Karthik | Mahanth delivers reusable `authorize` middleware + `canAccessCustomer(user, customer)` helper; Karthik calls it instead of duplicating `if (role === ...)` checks. |
| 9 | **Git merge conflicts on shared PC** | All 5 members | Never leave uncommitted work from one member before another switches branches. Commit/push before handoff; Pavan merges into `develop`. |
| 10 | **`.env` / `uploads/` / `*.db` accidental commits** | All 5 members | Commit `.gitignore` on Day 1 before anyone writes code or installs packages. |

---

## 4. GitHub Collaboration Strategy

- **Private Repository Name:** `Secure-Customer-Management-System`
- **Branch Structure:**
  ```text
  main (stable, demo-ready releases only — protected)
   └── develop (active integration branch — PRs merge here)
        ├── feature/database          (Giri Babu)
        ├── feature/customer-apis     (Karthik)
        ├── feature/auth-security     (Mahanth)
        ├── feature/react-frontend    (Rithesh)
        └── feature/advanced-features (Rithesh + Karthik handoff)
  ```

### Branch & Pull Request Rules
1. Never push directly to `main` or `develop` (except initial repo setup/docs by Pavan).
2. Before starting work: `git checkout develop && git pull origin develop && git checkout <feature-branch> && git merge develop` (keep branches fresh).
3. Use clear commit prefixes:
   - `feat(customers): add search and pagination`
   - `fix(auth): block deactivated user tokens`
   - `docs(api): update follow-up contract`
   - `test(postman): add RBAC negative assertions`
4. Every PR must include:
   - Responsible member name & BDF module(s) touched
   - Short summary of changed files
   - Test evidence (Postman screenshot / CLI output / browser check)
5. **Pavan reviews and approves every PR** before merging to `develop`.
6. **Never commit:** `.env`, `node_modules/`, `backend/uploads/customers/*`, `backend/uploads/temp/*`, `backend/logs/*`, or `database/sqlite/*.db`.

---

## 5. Shared Computer & Shared Antigravity Workspace Protocol

Because all 5 members share **one computer** and **one Antigravity workspace**:

1. **One Active Turn:** Only **one** member actively edits files or runs Antigravity prompts at a time.
2. **Pre-Session Checklist:**
   - Announce who is starting and which task/branch is active.
   - Run `git status` to verify the workspace is clean.
   - Switch to the assigned feature branch.
   - Ensure Antigravity reads `AGENTS.md` and the relevant doc(s).
3. **11-Step Antigravity Task Loop:**
   1. Identify responsible member.
   2. Inspect existing project files.
   3. Read `AGENTS.md` and relevant documentation.
   4. Analyze the specific task.
   5. Prepare a small, focused implementation plan.
   6. Review the plan **before** generating code.
   7. Implement **only** the assigned functionality (do not touch other members' code).
   8. Run relevant tests / checks.
   9. Report exact changed files.
   10. Commit and push to the feature branch (leaving working tree clean for next member).
   11. Pavan reviews and integrates into `develop`.
4. **Never generate the entire project in one prompt.** Build in small, testable milestones.
