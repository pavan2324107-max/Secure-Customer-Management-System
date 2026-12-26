# REST API Documentation (Team API Contract) — SCMS

> **Status:** Agreed Draft Contract (Pending Pavan's Approval)  
> **Base URL (Local):** `http://localhost:5000/api`  
> **Format:** JSON (`application/json`), except CSV Import / Photo Upload (`multipart/form-data`) and CSV Export (`text/csv`).  
> **Authentication Transport:**  
> - **Primary (Browser):** `httpOnly`, `SameSite=Lax` cookie named `scms_token` (`Secure` in production).  
> - **Secondary (Postman / API Clients):** `Authorization: Bearer <jwt_token>` header.  
> *(Backend `authMiddleware` checks cookie first, then `Authorization: Bearer` header.)*

---

## 1. Standard Error Response & Common Status Codes

All error responses follow:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": []
  }
}
```

| Status | Meaning | Typical `code` |
| :--- | :--- | :--- |
| `200 OK` | Request succeeded | — |
| `201 Created` | Resource created | — |
| `400 Bad Request` | Validation error, malformed ObjectId, invalid file/CSV | `VALIDATION_ERROR`, `INVALID_ID`, `INVALID_FILE` |
| `401 Unauthorized` | Missing, invalid, or expired JWT / wrong credentials | `UNAUTHORIZED`, `TOKEN_EXPIRED`, `INVALID_CREDENTIALS` |
| `403 Forbidden` | Authenticated, but role/ownership denies access | `FORBIDDEN` |
| `404 Not Found` | Resource or route does not exist | `NOT_FOUND` |
| `409 Conflict` | Duplicate email / unique constraint violation | `DUPLICATE_RECORD` |
| `413 Payload Too Large` | File exceeds size limit | `FILE_TOO_LARGE` |
| `429 Too Many Requests` | Rate limit exceeded | `RATE_LIMITED` |
| `500 Internal Server Error` | Unhandled server error (details hidden in prod) | `INTERNAL_ERROR` |

---

## 2. Endpoint Summary Matrix

| Group | Method | URL | Auth | Allowed Roles |
| :--- | :--- | :--- | :---: | :--- |
| Health | `GET` | `/api/health` | No | Public |
| Auth | `POST` | `/api/auth/register` | No | Public (always assigns `staff`, `approvalStatus: 'pending'`, no token issued until Admin approves) |
| Auth | `POST` | `/api/auth/login` | No | Public (rate-limited; blocks `pending`/`rejected`/`inactive`) |
| Auth | `POST` | `/api/auth/forgot-password` | No | Public (rate-limited; sends 15-min SHA-256 hashed reset link via Nodemailer) |
| Auth | `POST` | `/api/auth/reset-password` | No | Public (rate-limited; resets password using valid reset token) |
| Auth | `POST` | `/api/auth/logout` | Yes | Any authenticated |
| Auth | `GET` | `/api/auth/me` | Yes | Any authenticated |
| Auth | `PATCH` | `/api/auth/me` | Yes | Any authenticated |
| Auth | `PATCH` | `/api/auth/change-password` | Yes | Any authenticated |
| Users | `GET` | `/api/users` | Yes | `admin` (all; supports `?approvalStatus=pending|approved|rejected`), `manager` (assigned staff only) |
| Users | `PATCH` | `/api/users/:id/role` | Yes | `admin` |
| Users | `PATCH` | `/api/users/:id/status` | Yes | `admin` (approve/reject/activate/deactivate) |
| Users | `PATCH` | `/api/users/:id/reset-password` | Yes | `admin` (sets temporary strong password, flags `mustChangePassword`) |
| Customers | `GET` | `/api/customers` | Yes | `admin` (all), `manager` (team/all view*), `staff` (assigned/created) |
| Customers | `POST` | `/api/customers` | Yes | `admin`, `manager`, `staff` |
| Customers | `GET` | `/api/customers/export` | Yes | `admin`, `manager` |
| Customers | `POST` | `/api/customers/import` | Yes | `admin`, `manager` |
| Customers | `GET` | `/api/customers/import-logs` | Yes | `admin`, `manager` |
| Customers | `GET` | `/api/customers/:id` | Yes | `admin`, `manager`, `staff` (scoped) |
| Customers | `PUT` | `/api/customers/:id` | Yes | `admin`, `manager`, `staff` (assigned/created only) |
| Customers | `DELETE` | `/api/customers/:id` | Yes | `admin` (archive or `?permanent=true`), `manager` (archive only) |
| Photo | `POST` | `/api/customers/:id/photo` | Yes | `admin`, `manager`, `staff` (assigned/created only) |
| Photo | `GET` | `/api/customers/:id/photo` | Yes | `admin`, `manager`, `staff` (scoped) |
| Notes | `POST` | `/api/customers/:id/notes` | Yes | `admin`, `manager`, `staff` (scoped) |
| Notes | `GET` | `/api/customers/:id/notes` | Yes | `admin`, `manager`, `staff` (scoped) |
| Follow-ups | `POST` | `/api/customers/:id/follow-ups` | Yes | `admin`, `manager`, `staff` (scoped) |
| Follow-ups | `GET` | `/api/follow-ups` | Yes | `admin` (all), `manager` (team), `staff` (assigned) |
| Follow-ups | `PATCH` | `/api/follow-ups/:id` | Yes | `admin`, `manager` (team), `staff` (assigned) |
| Activity | `GET` | `/api/activity-logs` | Yes | `admin` |
| Reports | `GET` | `/api/reports/summary` | Yes | `admin`, `manager` |
| Reports | `GET` | `/api/reports/customers` | Yes | `admin`, `manager` |
| Notifications | `POST` | `/api/notifications/follow-up-reminder` | Yes | `admin`, `manager` |
| Notifications | `POST` | `/api/notifications/test` | Yes | `admin` |
| Settings | `GET` | `/api/settings` | Yes | `admin` |
| Settings | `PATCH` | `/api/settings` | Yes | `admin` |

> **Route Ordering Note (Important for Karthik):** Static routes `/api/customers/export`, `/api/customers/import`, and `/api/customers/import-logs` **MUST** be mounted **before** `/api/customers/:id` in Express so Express does not treat `"export"` or `"import"` as an `:id` parameter!

---

## 3. Detailed Endpoint Contracts

### 3.1 Health Check
- **`GET /api/health`**
  - **Purpose:** Verify server uptime and MongoDB connection state (returns minimal safe info).
  - **Auth / Role:** Public.
  - **Response (`200`):** `{ "success": true, "message": "SCMS API is running", "data": { "status": "ok", "database": "connected", "timestamp": "..." } }`
  - **Errors:** `503` if DB disconnected.

---

### 3.2 Authentication (`/api/auth`)

#### `POST /api/auth/register`
- **Purpose:** Register a new user account. **Always forces `role: "staff"`** (ignores any supplied `role`). Sends non-blocking welcome email.
- **Auth / Role:** Public (rate-limited).
- **Request Body:**
  ```json
  { "name": "Ananya Rao", "email": "ananya@example.com", "password": "StrongPassword@123", "phone": "+919876543210" }
  ```
- **Query Params:** None.
- **Response (`201`):**
  ```json
  {
    "success": true,
    "message": "Registration successful",
    "data": {
      "user": { "_id": "...", "name": "Ananya Rao", "email": "ananya@example.com", "role": "staff", "isActive": true },
      "token": "<jwt_for_postman_testing>",
      "emailSent": true
    }
  }
  ```
- **Status Codes & Errors:** `201`, `400` (`VALIDATION_ERROR` — weak password / invalid email), `409` (`DUPLICATE_RECORD` — email exists), `429` (`RATE_LIMITED`).

#### `POST /api/auth/login`
- **Purpose:** Authenticate user, verify bcrypt password hash, issue JWT + `httpOnly` cookie, record `AUTH_LOGIN` activity log.
- **Auth / Role:** Public (strict rate limit: e.g., 5–10 attempts / 15 min).
- **Request Body:** `{ "email": "ananya@example.com", "password": "StrongPassword@123" }`
- **Response (`200`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "user": { "_id": "...", "name": "Ananya Rao", "email": "ananya@example.com", "role": "staff" },
      "token": "<jwt_token>"
    }
  }
  ```
- **Status Codes & Errors:** `200`, `400` (`VALIDATION_ERROR`), `401` (`INVALID_CREDENTIALS` — generic message preventing email enumeration), `403` (`ACCOUNT_DISABLED`), `429` (`RATE_LIMITED`).

#### `POST /api/auth/logout`
- **Purpose:** Clear `scms_token` cookie and log `AUTH_LOGOUT`.
- **Auth / Role:** Any authenticated user.
- **Response (`200`):** `{ "success": true, "message": "Logged out successfully", "data": null }`
- **Errors:** `401`.

#### `GET /api/auth/me`
- **Purpose:** Fetch the currently authenticated user's profile (never returns `passwordHash`).
- **Auth / Role:** Any authenticated user.
- **Response (`200`):** `{ "success": true, "message": "Profile fetched", "data": { "_id": "...", "name": "...", "email": "...", "role": "...", "phone": "...", "managerId": null, "lastLoginAt": "..." } }`
- **Errors:** `401`.

#### `PATCH /api/auth/me`
- **Purpose:** Update own profile fields (`name`, `phone` only — cannot edit `role`, `isActive`, or `managerId`).
- **Auth / Role:** Any authenticated user.
- **Request Body:** `{ "name": "Ananya R.", "phone": "+919876543210" }`
- **Response (`200`):** Updated user object.
- **Errors:** `400`, `401`.

#### `PATCH /api/auth/change-password`
- **Purpose:** Verify `currentPassword`, hash and save `newPassword`.
- **Auth / Role:** Any authenticated user.
- **Request Body:** `{ "currentPassword": "OldPassword@123", "newPassword": "NewPassword@456" }`
- **Response (`200`):** `{ "success": true, "message": "Password updated successfully", "data": null }`
- **Errors:** `400`, `401` (`INVALID_CREDENTIALS`).

---

### 3.3 User Management (`/api/users`)

#### `GET /api/users`
- **Purpose:** List users. `admin` sees all users; `manager` sees only `staff` where `managerId === req.user.id`.
- **Auth / Role:** `admin`, `manager`.
- **Query Params:** `?role=staff&isActive=true&search=ananya&page=1&limit=20`
- **Response (`200`):** Paginated list of user DTOs (no `passwordHash`).
- **Errors:** `401`, `403`.

#### `PATCH /api/users/:id/role`
- **Purpose:** Update a user's role (`admin`, `manager`, `staff`) and optionally `managerId`. Logs `USER_ROLE_UPDATED`.
- **Auth / Role:** `admin` only. (Admin cannot demote themselves if they are the last active admin.)
- **Request Body:** `{ "role": "manager", "managerId": null }`
- **Response (`200`):** Updated user DTO.
- **Errors:** `400` (`INVALID_ID` / `VALIDATION_ERROR`), `401`, `403`, `404`.

#### `PATCH /api/users/:id/status`
- **Purpose:** Activate/deactivate a user account (`isActive: boolean`). Admin cannot deactivate self.
- **Auth / Role:** `admin` only.
- **Request Body:** `{ "isActive": false }`
- **Response (`200`):** Updated user DTO.
- **Errors:** `400`, `401`, `403`, `404`.

---

### 3.4 Customers (`/api/customers`)

#### `GET /api/customers`
- **Purpose:** List customers with case-insensitive search, filtering, sorting, and pagination. Scoped by role (`admin`: all; `manager`: own + assigned staff's records; `staff`: `assignedTo` or `createdBy` equals self).
- **Auth / Role:** `admin`, `manager`, `staff`.
- **Query Params:**
  - `search` — case-insensitive match against `fullName`, `email`, `phone`, `customerCode` (regex-escaped!)
  - `status` — `active` | `inactive` | `archived` (default excludes `archived` unless requested)
  - `city` — case-insensitive exact/partial city filter
  - `assignedTo` — ObjectId (Admin/Manager only)
  - `sortBy` — `createdAt` | `fullName` | `city` | `status` (whitelisted, default `createdAt`)
  - `order` — `asc` | `desc` (default `desc`)
  - `page` — integer `>= 1` (default `1`)
  - `limit` — integer `1–100` (default `10`)
- **Response (`200`):** Standard paginated envelope with customer array + `pagination` object.
- **Errors:** `400`, `401`, `403`.

#### `POST /api/customers`
- **Purpose:** Create a new customer with atomically generated `customerCode` (`CUST-00001`). Records `CUSTOMER_CREATED`.
- **Auth / Role:** `admin`, `manager`, `staff`.
- **Request Body:**
  ```json
  {
    "fullName": "Rahul Sharma",
    "email": "rahul@acme.in",
    "phone": "+919812345678",
    "company": "Acme Pvt Ltd",
    "city": "Bengaluru",
    "address": "MG Road, Bengaluru",
    "status": "active",
    "assignedTo": "<optional_user_id_for_admin_manager>"
  }
  ```
- **Response (`201`):** `{ "success": true, "message": "Customer created successfully", "data": { "_id": "...", "customerCode": "CUST-00001", ... } }`
- **Errors:** `400` (`VALIDATION_ERROR`), `401`, `403`, `409` (`DUPLICATE_RECORD` — email already exists).

#### `GET /api/customers/:id`
- **Purpose:** Fetch single customer details with populated `assignedTo` and `createdBy` names/emails.
- **Auth / Role:** `admin`, `manager`, `staff` (ownership enforced on backend).
- **Response (`200`):** Customer DTO.
- **Errors:** `400` (`INVALID_ID`), `401`, `403`, `404`.

#### `PUT /api/customers/:id`
- **Purpose:** Update customer fields (`fullName`, `email`, `phone`, `company`, `city`, `address`, `status`, and `assignedTo` for `admin`/`manager`). Logs `CUSTOMER_UPDATED` with changed field names.
- **Auth / Role:** `admin`, `manager`, `staff` (assigned/created only).
- **Request Body:** Validated customer update payload.
- **Response (`200`):** Updated customer DTO.
- **Errors:** `400`, `401`, `403`, `404`, `409`.

#### `DELETE /api/customers/:id`
- **Purpose:** Soft-archive customer (`status: "archived"`, `isArchived: true`) by default. Logs `CUSTOMER_ARCHIVED`. If `?permanent=true` is passed by an `admin`, permanently deletes customer (and cascades notes/follow-ups/photo unlink) and logs `CUSTOMER_DELETED`.
- **Auth / Role:** `admin` (archive or permanent), `manager` (archive only — `?permanent=true` returns `403`). `staff` receives `403`.
- **Query Params:** `?permanent=true` (optional, Admin only).
- **Response (`200`):** `{ "success": true, "message": "Customer archived successfully", "data": { "_id": "...", "status": "archived" } }`
- **Errors:** `400`, `401`, `403`, `404`.

---

### 3.5 Customer Notes

#### `POST /api/customers/:id/notes`
- **Purpose:** Add a note to a customer record. Logs `NOTE_CREATED`.
- **Auth / Role:** `admin`, `manager`, `staff` (scoped to accessible customer).
- **Request Body:** `{ "content": "Client requested updated pricing brochure.", "isPinned": false }`
- **Response (`201`):** Created note with populated `authorId` (`name`, `role`).
- **Errors:** `400`, `401`, `403`, `404`.

#### `GET /api/customers/:id/notes`
- **Purpose:** Fetch notes for a customer (pinned first, then newest).
- **Auth / Role:** `admin`, `manager`, `staff` (scoped).
- **Query Params:** `?page=1&limit=20`
- **Response (`200`):** Paginated note list.
- **Errors:** `400`, `401`, `403`, `404`.

---

### 3.6 Follow-ups

#### `POST /api/customers/:id/follow-ups`
- **Purpose:** Schedule a follow-up for a customer. Attempts non-blocking reminder notification if due soon or requested. Logs `FOLLOWUP_CREATED`.
- **Auth / Role:** `admin`, `manager`, `staff` (scoped; `staff` defaults `assignedTo` to self).
- **Request Body:**
  ```json
  {
    "title": "Renewal discussion call",
    "description": "Confirm Q2 contract scope",
    "scheduledAt": "2026-12-30T10:30:00.000Z",
    "priority": "high",
    "assignedTo": "<optional_user_id>"
  }
  ```
- **Response (`201`):** Created follow-up DTO.
- **Errors:** `400`, `401`, `403`, `404`.

#### `GET /api/follow-ups`
- **Purpose:** List follow-ups across customers. Scoped by role (`admin`: all, `manager`: team, `staff`: assigned).
- **Auth / Role:** `admin`, `manager`, `staff`.
- **Query Params:** `?status=pending&priority=high&overdue=true&from=...&to=...&page=1&limit=20`
- **Response (`200`):** Paginated follow-ups with populated customer summary (`customerCode`, `fullName`, `city`) and `assignedTo`.
- **Errors:** `400`, `401`, `403`.

#### `PATCH /api/follow-ups/:id`
- **Purpose:** Update follow-up `status` (`pending`/`completed`/`cancelled`), `scheduledAt`, `priority`, `title`, or `description`. Sets `completedAt` when marked `completed`. Logs `FOLLOWUP_UPDATED`.
- **Auth / Role:** `admin`, `manager` (team), `staff` (assigned only).
- **Request Body:** `{ "status": "completed" }`
- **Response (`200`):** Updated follow-up DTO.
- **Errors:** `400`, `401`, `403`, `404`.

---

### 3.7 Activity Logs

#### `GET /api/activity-logs`
- **Purpose:** Paginated audit trail of security and CRM actions.
- **Auth / Role:** `admin` only.
- **Query Params:** `?action=CUSTOMER_CREATED&entityType=customer&actorId=...&from=...&to=...&page=1&limit=25`
- **Response (`200`):** Paginated activity log array with populated `actorId` (`name`, `email`, `role`).
- **Errors:** `400`, `401`, `403`.

---

### 3.8 Reports & Analytics

#### `GET /api/reports/summary`
- **Purpose:** Aggregate high-level KPI cards & follow-up statistics using MongoDB aggregation pipelines.
- **Auth / Role:** `admin`, `manager`.
- **Response (`200`):**
  ```json
  {
    "success": true,
    "message": "Summary report generated",
    "data": {
      "customers": { "total": 120, "active": 95, "inactive": 15, "archived": 10, "addedLast30Days": 18 },
      "followUps": { "total": 45, "pending": 20, "completed": 22, "cancelled": 3, "overdue": 4 },
      "recentCustomers": [ { "_id": "...", "customerCode": "CUST-00120", "fullName": "...", "city": "...", "createdAt": "..." } ]
    }
  }
  ```
- **Errors:** `401`, `403`.

#### `GET /api/reports/customers`
- **Purpose:** Chart-ready customer analytics: distribution by city, status breakdown, and monthly growth trend.
- **Auth / Role:** `admin`, `manager`.
- **Query Params:** `?months=6` (default `6`, max `24`)
- **Response (`200`):**
  ```json
  {
    "success": true,
    "message": "Customer analytics generated",
    "data": {
      "byCity": [ { "city": "Hyderabad", "count": 40 }, { "city": "Bengaluru", "count": 28 } ],
      "byStatus": [ { "status": "active", "count": 95 }, { "status": "inactive", "count": 15 } ],
      "monthlyGrowth": [ { "month": "2026-07", "count": 10 }, { "month": "2026-08", "count": 14 } ]
    }
  }
  ```
- **Errors:** `400`, `401`, `403`.

---

### 3.9 CSV Import & Export (Node.js Streams — BDF Module 7)

#### `POST /api/customers/import`
- **Purpose:** Upload a `.csv` file (`multipart/form-data`, field name: `file`, max 5 MB). Processes rows via `fs.createReadStream` → custom `Transform` stream validator. Skips duplicates (`email`), logs summary & row errors in `importlogs` and `activitylogs`, deletes temp CSV in `finally`.
- **Auth / Role:** `admin`, `manager`.
- **Expected CSV Columns:** `fullName,email,phone,company,city,address,status`
- **Response (`200` or `201`):**
  ```json
  {
    "success": true,
    "message": "CSV import processed",
    "data": {
      "importLogId": "...",
      "totalRows": 25,
      "successCount": 20,
      "duplicateCount": 3,
      "failedCount": 2,
      "status": "partial",
      "errors": [
        { "rowNumber": 7, "field": "email", "reason": "Invalid email format" },
        { "rowNumber": 14, "field": "phone", "reason": "Phone number is required" }
      ]
    }
  }
  ```
- **Errors:** `400` (`INVALID_FILE`, empty/bad headers), `401`, `403`, `413` (`FILE_TOO_LARGE`).

#### `GET /api/customers/export`
- **Purpose:** Stream filtered customers as downloadable CSV (`customers-export.csv`) using Mongoose cursor piped through a CSV-escaping `Transform` stream to `res`. Protects against CSV formula injection. Logs `CUSTOMERS_EXPORTED`.
- **Auth / Role:** `admin`, `manager`.
- **Query Params:** Accepts same filter params as `GET /api/customers` (`search`, `status`, `city`).
- **Response (`200`):** `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="customers-export.csv"`.
- **Errors:** `401`, `403`.

#### `GET /api/customers/import-logs`
- **Purpose:** View history of past CSV imports and their error summaries.
- **Auth / Role:** `admin`, `manager`.
- **Query Params:** `?page=1&limit=10`
- **Response (`200`):** Paginated `importlogs` list.

---

### 3.10 Profile Pictures

#### `POST /api/customers/:id/photo`
- **Purpose:** Upload/replace a customer profile picture (`multipart/form-data`, field name: `photo`). Validates extension (`.jpg`, `.jpeg`, `.png`, `.webp`), MIME type, magic-byte signature, and size (`<= 2 MB`). Renames using `crypto.randomUUID()`, deletes old photo safely if present, stores metadata in MongoDB. Logs `CUSTOMER_PHOTO_UPLOADED`.
- **Auth / Role:** `admin`, `manager`, `staff` (scoped).
- **Response (`200`):** `{ "success": true, "message": "Profile picture uploaded", "data": { "profilePhoto": { "originalName": "logo.png", "mimeType": "image/png", "sizeBytes": 48210, "uploadedAt": "..." } } }`
- **Errors:** `400` (`INVALID_FILE`), `401`, `403`, `404`, `413` (`FILE_TOO_LARGE`).

#### `GET /api/customers/:id/photo`
- **Purpose:** Stream the customer's stored image securely with `X-Content-Type-Options: nosniff` and proper `Content-Type` (prevents unauthorized unauthenticated access to `/uploads`).
- **Auth / Role:** `admin`, `manager`, `staff` (scoped).
- **Response (`200`):** Binary image stream.
- **Errors:** `401`, `403`, `404`.

---

### 3.11 Email Notifications & Settings

#### `POST /api/notifications/follow-up-reminder`
- **Purpose:** Trigger a Nodemailer follow-up reminder email for an existing follow-up. Fails gracefully if SMTP is unavailable.
- **Auth / Role:** `admin`, `manager`.
- **Request Body:** `{ "followUpId": "<ObjectId>" }`
- **Response (`200`):** `{ "success": true, "message": "Reminder processed", "data": { "emailSent": true, "reason": null } }` (never returns `500` solely for SMTP failure; reports `emailSent: false` with safe reason).
- **Errors:** `400`, `401`, `403`, `404`.

#### `POST /api/notifications/test`
- **Purpose:** Verify SMTP credentials by sending a test message to the authenticated Admin's email.
- **Auth / Role:** `admin` only.
- **Response (`200`):** `{ "success": true, "message": "Test email processed", "data": { "emailSent": true } }`

#### `GET /api/settings` & `PATCH /api/settings`
- **Purpose:** Read/update system configuration (`organizationName`, `defaultPageSize`, `followUpReminderDays`).
- **Auth / Role:** `admin` only.
- **Response (`200`):** Settings object.
- **Errors:** `400`, `401`, `403`.
