# AGENTS.md — Project & Shared Workspace Rules (SCMS)

This file defines mandatory rules for **all 5 team members** and **Google Antigravity** when working inside the **Secure Customer Management System (SCMS)** repository.

Read this file **before** planning or editing any code.

---

## 1. Project Context
- **Project:** Secure Customer Management System (SCMS) — B.Tech 5-member BDF project.
- **Stack:** React + Vite (`frontend/`), Node.js + Express 4 + Mongoose 8 + Zod + JWT + bcryptjs (`backend/`), MongoDB Atlas (primary), SQLite 3 (standalone Module 2 exercise in `database/sqlite/`).
- **Architecture & Contracts:** Always follow the approved documents in `documentation/`:
  - `PROJECT_OVERVIEW.md`
  - `SYSTEM_ARCHITECTURE.md`
  - `DATABASE_DESIGN.md`
  - `API_DOCUMENTATION.md`
  - `SECURITY_PLAN.md`
  - `TEAM_RESPONSIBILITIES.md`
  - `DEVELOPMENT_ROADMAP.md`
  - `BDF_MODULE_MAPPING.md`
  - `TESTING_PLAN.md`

---

## 2. Team Ownership & Branches
| Member | Role | Branch | Primary Scope |
| :--- | :--- | :--- | :--- |
| Pavan | Lead, Architect & Integration | `main`, `develop` | Docs, reviews, merges, `reportService`/dashboard integration, QA |
| Karthik | Backend Developer | `feature/customer-apis` | Express core, Customer/Notes/Follow-up APIs, Email, Multer, CSV streams |
| Giri Babu | Database Developer | `feature/database` | MongoDB Atlas, Mongoose models & indexes, SQLite Module 2 exercise |
| Mahanth | Auth & Security Developer | `feature/auth-security` | Auth, bcrypt, JWT, RBAC middleware, rate limit, Helmet, sanitization, audit logs |
| Rithesh | Frontend, Features & Testing | `feature/react-frontend`, `feature/advanced-features` | React UI, charts, CSV/photo UI, Postman suite, integration tests |

---

## 3. Current Phase Gate
- **Status:** Week 1 Approved — Active Preparation & Development Phase.
- **Approval:** Pavan approved the 9 planning documents and Week 1 starter setup.
- **Rule:** Proceed strictly in **small, testable milestones** following `DEVELOPMENT_ROADMAP.md`. Do not generate the entire application in one step.

---

## 4. Mandatory Antigravity Shared-Workspace Workflow
This team uses **one shared computer** and **one shared Antigravity workspace**. Only **one member** may modify the repo at a time.

For every assigned task:
1. Identify the **responsible member** and active **feature branch**.
2. Run `git status` and inspect existing files before changing anything.
3. Read `AGENTS.md` and the relevant doc(s) in `documentation/`.
4. Analyze the task and draft a small, focused **implementation plan**.
5. Review the plan **before** writing code.
6. Implement **only** the assigned functionality. Never overwrite another member's completed work.
7. Run relevant tests / checks (never claim something works without testing it).
8. Report the exact list of changed files and any API/schema impact.
9. Commit with clear message and push to the feature branch (`feat(scope): ...`).
10. Let **Pavan** review and merge into `develop`.

**Do not generate the entire project in one step.** Work in small, testable milestones.

---

## 5. Non-Negotiable Architecture & Coding Rules
1. **Modular Backend Only:** Keep strict layering `Route -> Middleware -> Controller -> Service -> Model/Utility`. Do not put business logic in route files or DB queries in controllers.
2. **Consistent API Envelope:**
   - Success: `{ success: true, message, data, pagination? }`
   - Error: `{ success: false, error: { code, message, details } }`
3. **Agreed Field & Role Names:**
   - Roles: lowercase `'admin'`, `'manager'`, `'staff'`.
   - Customer status: `'active'`, `'inactive'`, `'archived'`.
   - Follow-up status: `'pending'`, `'completed'`, `'cancelled'`.
   - Customer ID code: `CUST-00001` (via atomic `Counter`).
4. **No SQLite Customer Duplication:** `database/sqlite/` is strictly for the standalone BDF Module 2 relational exercise (`departments`, `employees`, `projects`, `employee_projects`).
5. **Express Route Order:** Always declare `/import`, `/export`, and `/import-logs` **before** `/:id` in `customerRoutes.js`.
6. **Keep Code Simple & Understandable:** Prefer clean, well-commented JavaScript suitable for B.Tech viva explanation. Avoid unnecessary third-party libraries.

---

## 6. Non-Negotiable Security Rules
1. **Backend-Enforced RBAC:** Never rely on hiding frontend buttons. Every protected route checks JWT, live `isActive`, role, and ownership.
2. **Locked Public Registration:** `POST /api/auth/register` always assigns `role: 'staff'`.
3. **No Secrets in Git or Frontend:** Never commit `.env`, API keys, MongoDB URIs, JWT secrets, SMTP passwords, `*.db`, real user uploads, or log files. Never put secrets in `VITE_*` variables.
4. **Safe Queries:** Validate all inputs with **Zod**. Escape regex metacharacters for `$regex` search. Use `?` placeholders for all SQLite queries. Strip `$`/`.`/`__proto__` keys via `sanitizeInput`.
5. **Safe Files & Streams:** Check photo extension, MIME, size (`<= 2 MB`), and **magic bytes**. Rename with `crypto.randomUUID()`. Serve photos only through authenticated endpoint with `X-Content-Type-Options: nosniff`. Escape CSV formula cells on export (`=`, `+`, `-`, `@`). Always delete temp CSV files in `finally`.
6. **Safe Logging & Errors:** Never log passwords, hashes, JWTs, cookies, or SMTP credentials. Never expose stack traces when `NODE_ENV === 'production'`.
7. **Resilient Email:** Wrap Nodemailer calls so SMTP failures return `{ sent: false }` cleanly and never crash core flows.

---

## 7. Testing & Truthfulness Rule
- Every feature must have corresponding positive, negative, and security test cases (see `documentation/TESTING_PLAN.md`).
- **Never mark a test as PASS or claim a feature works until it has actually been run and verified.**
