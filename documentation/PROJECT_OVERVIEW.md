# Project Overview — Secure Customer Management System (SCMS)

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval Before Coding)  
> **Project Type:** B.Tech Group Project (5 Members) — Backend Development Fundamentals (BDF)  
> **Primary Repository:** `Secure-Customer-Management-System` (Private GitHub Repo)  
> **Current Local Root:** `c:\Users\pavan\OneDrive\Documents\code\Secure Customer Management System`

---

## 1. Project Title & Abstract

**Title:** Secure Customer Management System (SCMS)

**Abstract:**  
Organizations routinely rely on scattered spreadsheets, messaging apps, and unsecured documents to manage customer records, resulting in data duplication, unauthorized access, missed follow-ups, and poor reporting visibility. The **Secure Customer Management System (SCMS)** is a full-stack, role-secured, responsive Customer Relationship Management (CRM) web application built with **React.js (Vite)**, **Node.js**, **Express.js**, **MongoDB Atlas (Mongoose)**, and a separate **SQLite** relational database module. The system centralizes customer lifecycle management, customer notes, scheduled follow-ups, CSV stream-based import/export, validated profile picture uploads, email notifications, audit activity logging, and visual analytics dashboards. Every feature is protected through **bcryptjs** password hashing, **JWT** authentication, **backend-enforced Role-Based Access Control (RBAC)** for Admin, Manager, and Staff roles, **Zod** request validation, **Helmet** security headers, and **Express rate limiting**. Designed specifically around the **complete 10-module Backend Development Fundamentals (BDF) syllabus**, SCMS serves both as a production-style organizational CRM and as a demonstrable academic artifact covering Node.js fundamentals through secure MongoDB API integration.

---

## 2. Problem Statement

Small and mid-sized organizations face several operational and security challenges when tracking customer information manually:

1. **Fragmented Data Storage:** Customer contact details, meeting notes, and follow-up dates are spread across spreadsheets and emails with no single source of truth.
2. **Weak Access Control:** Files shared over email or drives cannot enforce fine-grained permissions between Administrators, Managers, and Staff.
3. **Lack of Auditability:** Changes, deletions, and data exports leave no tamper-evident trail showing who acted and when.
4. **Manual Bulk Processing:** Importing/exporting customer lists frequently introduces duplicates, invalid records, and formatting errors.
5. **No Actionable Visibility:** Decision-makers lack real-time metrics on customer growth, status breakdown, regional distribution, and overdue follow-ups.

---

## 3. Project Objectives

1. Build a **modular, maintainable full-stack CRM** separating the React frontend and Express REST backend.
2. Enforce **strong authentication and RBAC strictly on the backend** for `admin`, `manager`, and `staff` roles.
3. Implement **MongoDB Atlas** as the primary NoSQL database with well-indexed Mongoose schemas, references, and validation.
4. Implement a **separate, working SQLite relational database exercise** (not a duplicate live customer store) to practically demonstrate relational schema design, constraints, parameterized queries, and SQL joins (BDF Module 2).
5. Support **Node.js asynchronous file operations (`fs`, Promises, `async/await`, Buffers)** and **streams (`Readable`, `Writable`, `Duplex`/`Transform`, piping)** via validated profile picture uploads and streaming CSV import/export (BDF Modules 6 & 7).
6. Provide **centralized audit logging**, **Nodemailer email notifications** with safe failure handling, and **interactive analytics dashboards**.
7. Supply complete **Postman collections**, positive/negative/security test cases, and B.Tech viva-ready documentation mapping every BDF module to real code.

---

## 4. Existing System vs. Proposed System

| Aspect | Existing Manual / Basic Systems | Proposed SCMS |
| :--- | :--- | :--- |
| Data Storage | Unstructured Excel sheets, paper registers | Centralized MongoDB Atlas (NoSQL) + separate SQLite academic module |
| Authentication | Shared passwords or none | bcryptjs-hashed passwords + signed JWT + rate-limited login |
| Authorization | All-or-nothing file access | Backend-enforced RBAC (`admin`, `manager`, `staff`) |
| Search & Filtering | Manual Ctrl+F scanning | Indexed case-insensitive search, multi-field filter, sort, pagination |
| Audit Trail | None | Persistent `activitylogs` with actor ID, action, target, timestamp, IP |
| Bulk Operations | Copy-paste prone to duplicates | Node.js Transform-stream CSV import/export with validation & summary reports |
| Media Storage | Unvalidated email attachments | Validated image uploads (type/MIME/size/magic-byte) + metadata in MongoDB |
| Follow-ups | Personal reminders / sticky notes | Tracked follow-ups with status (`pending`/`completed`/`cancelled`) & email alerts |
| Reporting | Manual weekly summaries | Real-time MongoDB aggregation APIs rendered with Recharts |

---

## 5. Software & Hardware Requirements

### 5.1 Software Requirements
| Category | Tool / Technology | Recommended Version |
| :--- | :--- | :--- |
| Operating System | Windows 10/11 (team shared PC), Linux, or macOS | Windows 10/11 64-bit |
| Runtime | Node.js (LTS) & npm | Node v20 LTS or v22 LTS |
| Frontend | React.js, Vite, React Router, Axios, Recharts | React 18/19, Vite 5/6 |
| Backend | Express.js, Mongoose, JWT, bcryptjs, Zod, Multer, Nodemailer | Express 4.x, Mongoose 8.x |
| Primary Database | MongoDB Atlas (Cloud M0 Free Tier) | MongoDB 7.x |
| Relational DB | SQLite (`sqlite3` / `better-sqlite3` — see DB design) + DB Browser for SQLite | SQLite 3.x |
| Security Packages | `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `zod` | Latest compatible |
| API Testing | Postman | Latest desktop app |
| Version Control | Git + GitHub (private repo) | Git 2.40+ |
| Development IDE | Google Antigravity | Current workspace build |
| Browser | Google Chrome / Edge / Firefox | Latest |

### 5.2 Hardware Requirements (Minimum / Recommended)
- **Processor:** Dual-core i3 (min) / Quad-core i5 or Ryzen 5+ (recommended)
- **RAM:** 8 GB (min) / 16 GB (recommended for running Vite, Node, browser, Postman together)
- **Storage:** 2 GB free disk space (for `node_modules`, uploads, SQLite DB, logs)
- **Network:** Stable internet connection for MongoDB Atlas, GitHub, and SMTP testing

---

## 6. High-Level Scope & Core Feature Summary

| Code | Feature Area | Core Capabilities | Primary BDF Modules |
| :--- | :--- | :--- | :--- |
| A | Authentication | Register, login, logout, bcrypt hashing, JWT, `/me`, protected routes | M4, M5, M10 |
| B | Role-Based Access | `admin`, `manager`, `staff` enforced via backend middleware | M5, M10 |
| C | Customer Management | Full CRUD, soft archive/delete, unique `CUST-XXXXX` ID, status, profile page | M1, M3, M8, M9, M10 |
| D | Search & Filtering | Case-insensitive search (name/email/phone), filter (status/city), sort, pagination | M3, M9 |
| E | Activity Logs | Audit create/update/delete/auth/import actions with actor & timestamp (Admin read) | M5, M8, M9 |
| F | Notes & Follow-ups | Add/view notes, schedule/track/update pending & completed follow-ups | M3, M8, M9 |
| G | CSV Import & Export | Stream-based CSV parsing/export, row validation, duplicate handling, `importlogs` | M6, M7, M9 |
| H | Profile Pictures | Image upload, MIME/size/signature checks, secure disk storage, metadata in MongoDB | M6, M10 |
| I | Reports & Analytics | KPIs, city distribution, status breakdown, recent additions, growth & follow-up charts | M9, M10 |
| J | Email Notifications | Welcome emails, follow-up reminders, system alerts via Nodemailer with safe fallback | M1, M6, M10 |
| K | SQLite Exercise | Separate relational DB module with PK/FK/constraints, CRUD, parameterized SQL, joins | M2 |

---

## 7. Team Snapshot

| # | Member | Primary Role | Branch Ownership |
| :--- | :--- | :--- | :--- |
| 1 | **Pavan** | Team Leader, System Architect & Integration Lead | `main`, `develop`, reviews & dashboard/reports integration |
| 2 | **Karthik** | Backend Developer | `feature/customer-apis` |
| 3 | **Giri Babu** | Database Developer | `feature/database` |
| 4 | **Mahanth** | Authentication & Security Developer | `feature/auth-security` |
| 5 | **Rithesh** | Frontend, Advanced Features & Testing Developer | `feature/react-frontend`, `feature/advanced-features` |

See [TEAM_RESPONSIBILITIES.md](./TEAM_RESPONSIBILITIES.md) for the complete ownership chart, collaboration rules, and integration conflict matrix.

---

## 8. Requirement Analysis & Key Architectural Decisions

1. **Public Registration Role Lock:** `POST /api/auth/register` **always** assigns `role: "staff"`, ignoring any `role` field sent by the client. Admin accounts are seeded via `backend/src/utils/seedAdmin.js` using `.env` variables, preventing privilege escalation.
2. **Soft Delete / Archive by Default:** `DELETE /api/customers/:id` sets `status: "archived"` and `isArchived: true` rather than immediately erasing records, preserving historical notes, follow-ups, and audit integrity. Admin can optionally request permanent deletion only with explicit confirmation (`?permanent=true`).
3. **Zero Customer Data Duplication in SQLite:** Module 2 (`database/sqlite/`) implements a standalone **Organization Internal Reference Exercise** (`departments`, `employees`, `employee_projects`) demonstrating real relational modeling rather than mirroring live MongoDB `customers`.
4. **Resilient Email Handling:** Nodemailer calls are wrapped so SMTP outages or missing dev credentials log a sanitized warning and return status metadata without breaking registration or follow-up creation.
5. **Single Shared Workspace Discipline:** Because the team shares one PC and Antigravity workspace, only one member modifies the repo at a time, always on a feature branch, following [AGENTS.md](../AGENTS.md).

---

## 9. Planned Documentation Suite

| Document | Purpose |
| :--- | :--- |
| [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | Executive summary, requirements, scope, and core decisions (this file) |
| [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) | Backend, frontend, request pipeline, folder layout, diagrams |
| [DATABASE_DESIGN.md](./DATABASE_DESIGN.md) | MongoDB collections, indexes, ER/relationships, SQLite Module 2 schema |
| [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) | Complete REST API contract (agreed between all 5 members) |
| [SECURITY_PLAN.md](./SECURITY_PLAN.md) | Auth flow, RBAC matrix, threat mitigations, upload/CSV/log hardening |
| [TEAM_RESPONSIBILITIES.md](./TEAM_RESPONSIBILITIES.md) | Ownership, RACI, dependencies, conflict prevention, GitHub & Antigravity workflow |
| [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) | 6-week phased delivery plan & weekly task chart per member |
| [BDF_MODULE_MAPPING.md](./BDF_MODULE_MAPPING.md) | Complete 10-module BDF syllabus coverage matrix & evidence files |
| [TESTING_PLAN.md](./TESTING_PLAN.md) | Positive, negative, security, and integration test matrix + Postman plan |
| [AGENTS.md](../AGENTS.md) | Root rules for shared Antigravity AI-assisted development |

*(Final B.Tech report items such as screenshots, actual test execution results, conclusion, future enhancements, references, and viva Q&A will be populated/finalized in Week 6 once implementation is complete and verified.)*

---

## 10. Approval Gate

> **Next Step:** Pavan reviews all 10 planning documents above and signs off on:
> 1. Database schemas (MongoDB + SQLite exercise domain)
> 2. REST API contract & RBAC permission matrix
> 3. Folder layout & branch strategy
> 4. Week 1 task assignments
>
> **No application source code should be generated until this approval is granted.**
