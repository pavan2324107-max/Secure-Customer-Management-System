# Testing & Quality Assurance Plan — SCMS

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval)  
> **Lead Owner:** Rithesh (Postman, Integration Testing & Docs) with Mahanth (Security Testing), Karthik (API Tests), Giri Babu (DB Tests), and Pavan (Final QA Sign-off)  
> **Rule:** **Never mark a test case as PASS until it has actually been executed and verified against the running system.**

---

## 1. Testing Strategy Overview

| Testing Level | Tool / Approach | Owner |
| :--- | :--- | :--- |
| Backend API & Contract Testing | Postman Collections + Environment Variables (`postman/`) | Rithesh & Karthik |
| Security & RBAC Penetration Checks | Postman negative requests + manual tampering | Mahanth |
| Database Validation & Index Checks | MongoDB Atlas UI / Mongoose tests + DB Browser for SQLite | Giri Babu |
| Frontend Manual & Responsive QA | Chrome DevTools (desktop/tablet/mobile viewports) | Rithesh |
| End-to-End Integration Testing | Full React → Express → MongoDB/FS/SMTP user flows | Pavan & Full Team |

---

## 2. Postman Workspace Plan (`postman/`)
Committed files (no real secrets/passwords):
- `postman/SCMS_API_Collection.json` — organized into folders matching API groups:
  1. `01 - Health`
  2. `02 - Auth` (auto-saves `token` to collection variable on login!)
  3. `03 - Users & Roles`
  4. `04 - Customers CRUD`
  5. `05 - Search, Filter, Sort & Pagination`
  6. `06 - Customer Notes`
  7. `07 - Follow-ups`
  8. `08 - CSV Import & Export`
  9. `09 - Profile Pictures`
  10. `10 - Activity Logs`
  11. `11 - Reports & Analytics`
  12. `12 - Notifications & Settings`
  13. `13 - Security & Negative Tests`
- `postman/SCMS_Local.postman_environment.json` — variables: `baseUrl` (`http://localhost:5000/api`), `adminToken`, `managerToken`, `staffToken`, `customerId`, `followUpId`.

---

## 3. Comprehensive Test Case Matrix

*(All statuses start as `PENDING` until implementation & execution.)*

### 3.1 Authentication & Registration Tests
| ID | Category | Test Scenario | Input / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| TC-AUTH-01 | Positive | Valid registration | `POST /api/auth/register` with valid fields | `201`, role forced to `staff`, password hashed in DB | PENDING |
| TC-AUTH-02 | Security | Register privilege escalation attempt | Include `"role": "admin"` in body | `201`, created user still has `role: "staff"` | PENDING |
| TC-AUTH-03 | Negative | Duplicate email registration | Register same email twice | `409 DUPLICATE_RECORD` | PENDING |
| TC-AUTH-04 | Negative | Weak password / bad email | `password: "123"`, `email: "not-email"` | `400 VALIDATION_ERROR` with field details | PENDING |
| TC-AUTH-05 | Positive | Valid login | `POST /api/auth/login` | `200`, cookie set & JWT returned, `AUTH_LOGIN` logged | PENDING |
| TC-AUTH-06 | Negative | Wrong password | Valid email, wrong password | `401 INVALID_CREDENTIALS` (generic message) | PENDING |
| TC-AUTH-07 | Negative | Non-existent email | Unknown email + password | `401 INVALID_CREDENTIALS` (same generic message) | PENDING |
| TC-AUTH-08 | Security | Login rate limiting | Exceed threshold (e.g., 11 rapid attempts) | `429 RATE_LIMITED` | PENDING |
| TC-AUTH-09 | Positive | Current user profile | `GET /api/auth/me` with valid JWT | `200`, returns user without `passwordHash` | PENDING |
| TC-AUTH-10 | Security | Missing JWT | `GET /api/auth/me` without header/cookie | `401 UNAUTHORIZED` | PENDING |
| TC-AUTH-11 | Security | Expired / tampered JWT | Modify JWT signature or use expired token | `401 UNAUTHORIZED` / `TOKEN_EXPIRED` | PENDING |
| TC-AUTH-12 | Security | Deactivated user token | Admin sets `isActive: false`, user calls `/me` | `401`/`403` blocked immediately | PENDING |
| TC-AUTH-13 | Security | NoSQL injection login payload | `{"email":{"$ne":""},"password":{"$ne":""}}` | `400 VALIDATION_ERROR` (never logs in) | PENDING |
| TC-AUTH-14 | Positive | Logout | `POST /api/auth/logout` | `200`, cookie cleared, `AUTH_LOGOUT` logged | PENDING |

### 3.2 Role-Based Access Control (RBAC) & Authorization Tests
| ID | Category | Test Scenario | Input / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| TC-RBAC-01 | Security | Staff lists all users | `GET /api/users` as `staff` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-02 | Security | Manager promotes user to Admin | `PATCH /api/users/:id/role` as `manager` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-03 | Security | Staff reads activity logs | `GET /api/activity-logs` as `staff` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-04 | Security | Staff accesses reports | `GET /api/reports/summary` as `staff` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-05 | Security | Staff archives/deletes customer | `DELETE /api/customers/:id` as `staff` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-06 | Security | Manager permanent delete | `DELETE /api/customers/:id?permanent=true` as `manager` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-07 | Security | Staff reads unassigned customer (IDOR) | `GET /api/customers/:otherId` as `staff` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-08 | Security | Staff triggers CSV export/import | `GET /api/customers/export` as `staff` | `403 FORBIDDEN` | PENDING |
| TC-RBAC-09 | Positive | Admin reads activity logs & users | `GET /api/activity-logs`, `GET /api/users` as `admin` | `200 OK` | PENDING |
| TC-RBAC-10 | Positive | Manager accesses reports & assigned staff | `GET /api/reports/summary`, `GET /api/users` as `manager` | `200 OK` (scoped staff list) | PENDING |

### 3.3 Customer CRUD, Search, Filtering & Pagination Tests
| ID | Category | Test Scenario | Input / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| TC-CUST-01 | Positive | Create customer | `POST /api/customers` valid data | `201`, unique `CUST-XXXXX` code, audit log written | PENDING |
| TC-CUST-02 | Negative | Duplicate customer email | Create customer with existing email | `409 DUPLICATE_RECORD` | PENDING |
| TC-CUST-03 | Negative | Malformed ObjectId | `GET /api/customers/not-an-id` | `400 INVALID_ID` | PENDING |
| TC-CUST-04 | Positive | Update customer | `PUT /api/customers/:id` valid fields | `200`, updated fields & `updatedAt`, audit log | PENDING |
| TC-CUST-05 | Positive | Soft archive customer | `DELETE /api/customers/:id` as `admin`/`manager` | `200`, `status: "archived"`, excluded from default list | PENDING |
| TC-CUST-06 | Positive | Case-insensitive search | `?search=rahul` / `?search=RAHUL` / phone / email | Matches regardless of letter case | PENDING |
| TC-CUST-07 | Security | Special regex chars in search | `?search=.*(a+)+$` | Escaped safely, `200`, no crash/slowdown | PENDING |
| TC-CUST-08 | Positive | Filter + sort + paginate | `?status=active&city=Hyderabad&sortBy=fullName&order=asc&page=1&limit=5` | Accurate subset + valid `pagination` metadata | PENDING |

### 3.4 Notes & Follow-ups Tests
| ID | Category | Test Scenario | Input / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| TC-NOTE-01 | Positive | Add & retrieve note | `POST` then `GET /api/customers/:id/notes` | `201` then `200`, populated author name | PENDING |
| TC-NOTE-02 | Negative | Empty note content | `POST` with `{ "content": "   " }` | `400 VALIDATION_ERROR` | PENDING |
| TC-FUP-01 | Positive | Schedule follow-up | `POST /api/customers/:id/follow-ups` | `201`, `status: "pending"` | PENDING |
| TC-FUP-02 | Positive | Complete follow-up | `PATCH /api/follow-ups/:id` `{ "status": "completed" }` | `200`, `completedAt` populated | PENDING |
| TC-FUP-03 | Positive | Filter pending/overdue follow-ups | `GET /api/follow-ups?status=pending&overdue=true` | Accurate scoped list | PENDING |

### 3.5 CSV Import/Export & Profile Picture Tests
| ID | Category | Test Scenario | Input / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| TC-CSV-01 | Positive | Import valid CSV | Upload 10 valid rows via `POST /api/customers/import` | `totalRows: 10`, `successCount: 10`, `importlogs` saved | PENDING |
| TC-CSV-02 | Negative | Import CSV with duplicates & bad rows | Mix valid, duplicate email, invalid email rows | Valid inserted, duplicates skipped, row errors returned | PENDING |
| TC-CSV-03 | Negative | Upload non-CSV file | Upload `.pdf` or `.exe` to import endpoint | `400 INVALID_FILE` | PENDING |
| TC-CSV-04 | Positive | Streamed CSV export | `GET /api/customers/export?city=Hyderabad` | `200`, `text/csv`, downloads matching records | PENDING |
| TC-CSV-05 | Security | CSV formula injection export | Customer name `=1+1` exported | Escaped as `'=1+1` in CSV output | PENDING |
| TC-IMG-01 | Positive | Upload valid PNG/JPEG (<= 2 MB) | `POST /api/customers/:id/photo` | `200`, UUID filename saved, metadata in MongoDB | PENDING |
| TC-IMG-02 | Security | Disguised executable as `.png` | Rename `.txt`/script to `.png` and upload | `400 INVALID_FILE` (magic-byte check fails) | PENDING |
| TC-IMG-03 | Negative | Oversized image (> 2 MB) | Upload 3 MB image | `413 FILE_TOO_LARGE` | PENDING |
| TC-IMG-04 | Security | Unauthenticated photo download | `GET /api/customers/:id/photo` without token | `401 UNAUTHORIZED` | PENDING |

### 3.6 Reports, Email, Database & Error Handling Tests
| ID | Category | Test Scenario | Input / Action | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| TC-RPT-01 | Positive | Summary & customer analytics | `GET /api/reports/summary`, `/reports/customers` | Accurate counts matching DB records | PENDING |
| TC-MAIL-01 | Positive | Welcome / reminder email (configured SMTP) | Register / trigger reminder | `emailSent: true` | PENDING |
| TC-MAIL-02 | Resilience | SMTP failure / invalid credentials | Break SMTP env & register/trigger reminder | Core action still succeeds (`201`/`200`), `emailSent: false` | PENDING |
| TC-DB-01 | Positive | SQLite Module 2 demo script | Run `node database/sqlite/sqliteDemo.js` | Tables created, CRUD + JOINs pass, constraint tests caught | PENDING |
| TC-ERR-01 | Negative | Unknown API route | `GET /api/nonexistent` | `404` standard JSON envelope | PENDING |
| TC-ERR-02 | Security | Production error leakage | Trigger error with `NODE_ENV=production` | No stack trace or internal secrets returned | PENDING |

---

## 4. Test Completion Exit Criteria (Week 6)
1. 100% of Critical Security (`TC-AUTH-*`, `TC-RBAC-*`) tests PASS.
2. All core CRUD, search, note, follow-up, report, CSV, upload, and email resilience tests PASS.
3. `database/sqlite/sqliteDemo.js` runs cleanly and opens properly in **DB Browser for SQLite**.
4. Screenshots of UI pages, Postman test runs, Atlas collections, and SQLite tables captured for final B.Tech report.
5. Zero console errors or unhandled promise rejections during a live end-to-end demo rehearsal.
