# Security Plan & RBAC Matrix — Secure Customer Management System (SCMS)

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval)  
> **Owner:** Mahanth (Authentication & Security Developer), reviewed by Pavan (Lead)  
> **Core Principle:** Defense in Depth — never trust client input, UI button hiding, or default configurations.

---

## 1. Authentication Architecture

### 1.1 Password Security
- Hash algorithm: **`bcryptjs`** with cost factor (salt rounds) **`12`** (configurable via env `BCRYPT_SALT_ROUNDS`, minimum `10`).
- Minimum password policy (enforced by Zod):
  - At least 8 characters (max 72 to prevent bcrypt truncation DoS)
  - Contains uppercase, lowercase, digit, and special character
- `passwordHash` is marked `select: false` in Mongoose and stripped in `toJSON()`.
- Comparison uses `bcrypt.compare(plain, hash)` (constant-time comparison).

### 1.2 JWT Strategy
- Library: `jsonwebtoken` using HMAC `HS256` with a strong secret (`JWT_SECRET`, minimum 32 random bytes from `.env`).
- Minimal payload (never store passwords, PII, or full user objects):
  ```json
  { "sub": "<user._id>", "role": "staff", "iat": 1700000000, "exp": 1700086400 }
  ```
- Expiration: `JWT_EXPIRES_IN=1d` (or shorter `2h`–`8h` for stricter demo posture).
- Token Transport:
  - **Browser:** Set as `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`, `path: '/'` cookie (`scms_token`).
  - **API Clients / Postman:** Returned in login JSON response and accepted via `Authorization: Bearer <token>`.
- **Live Account Check:** On every protected request, `authMiddleware` verifies the signature/expiry **and** queries `users` (`_id`, `role`, `isActive`, `managerId`) so deactivated accounts or changed roles take effect **immediately**, not after token expiry.
- **Startup Check:** `backend/src/config/env.js` refuses to start the server if `JWT_SECRET` or `MONGODB_URI` is missing or weak (`JWT_SECRET.length < 32`).

### 1.3 Privilege Escalation Prevention
- `POST /api/auth/register` **always hardcodes `role: 'staff'`**, ignoring any `role` or `isActive` property in `req.body`.
- The initial Admin account is created **only** via `backend/src/utils/seedAdmin.js` reading `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` (never hardcoded in source control).

---

## 2. Role-Based Access Control (RBAC) Matrix

Every permission below is enforced **on the Express backend** using `requireAuth`, `requireRole(...)`, and service-level ownership checks.

| Capability / Endpoint | `admin` | `manager` | `staff` | Backend Enforcement Rule |
| :--- | :---: | :---: | :---: | :--- |
| Register / Login / Logout / `/auth/me` | Allow | Allow | Allow | Authenticated (register/login public) |
| List all users (`GET /api/users`) | All users | Assigned staff only | Deny (`403`) | Filter `{ managerId: req.user.id }` for `manager` |
| Change user roles (`PATCH /api/users/:id/role`) | Allow | Deny (`403`) | Deny (`403`) | Prevent demoting last active admin |
| Enable/disable user (`PATCH /api/users/:id/status`) | Allow | Deny (`403`) | Deny (`403`) | Prevent self-deactivation |
| Create customer (`POST /api/customers`) | Allow | Allow | Allow | `staff` forces `assignedTo = req.user.id` |
| View customers (`GET /api/customers`, `/:id`) | All | Own + assigned staff's | Assigned/created only | Query filter injected by service layer |
| Update customer (`PUT /api/customers/:id`) | All | Own + assigned staff's | Assigned/created only | Ownership check; `staff` cannot reassign `assignedTo` |
| Archive customer (`DELETE /api/customers/:id`) | Allow | Own + assigned staff's | Deny (`403`) | Soft archive (`status: 'archived'`) |
| Permanently delete (`DELETE ...?permanent=true`) | Allow | Deny (`403`) | Deny (`403`) | Explicit Admin-only check |
| Upload/view customer photo | All | Own + assigned staff's | Assigned/created only | Verified before streaming file |
| Add/view customer notes | All | Own + assigned staff's | Assigned/created only | Customer access checked first |
| Schedule follow-ups | All | Team | Own customers | `staff` defaults `assignedTo` to self |
| View/update follow-ups | All | Team | Assigned only | Ownership check on `PATCH /follow-ups/:id` |
| CSV Import & Export | Allow | Allow | Deny (`403`) | Role check prevents bulk data exfiltration |
| Import Logs (`GET /api/customers/import-logs`) | Allow | Allow | Deny (`403`) | Role check |
| Reports & Analytics (`/api/reports/*`) | Allow | Allow | Deny (`403`) | Role check |
| Activity Logs (`GET /api/activity-logs`) | Allow | Deny (`403`) | Deny (`403`) | Admin-only audit visibility |
| Trigger follow-up reminder email | Allow | Allow | Deny (`403`) | Role check |
| Test email (`POST /api/notifications/test`) | Allow | Deny (`403`) | Deny (`403`) | Admin only |
| System Settings (`/api/settings`) | Allow | Deny (`403`) | Deny (`403`) | Admin only |

> **Golden Rule:** Hiding a button or sidebar link in React is strictly for UX convenience. Every unauthorized call made directly via Postman or `curl` **must** return `401 Unauthorized` (no/bad token) or `403 Forbidden` (insufficient role/ownership).

---

## 3. Threat Model & Concrete Mitigations (OWASP Top 10 Aligned)

| Threat / Vulnerability | Concrete Mitigation in SCMS | File / Layer |
| :--- | :--- | :--- |
| **Brute-force / Credential Stuffing** | Strict rate limiting on `/api/auth/login` (e.g., 10 req / 15 min per IP) and `/api/auth/register`; generic error message `"Invalid email or password"`; failed logins recorded in `activitylogs` | `middleware/rateLimiter.js`, `authService.js` |
| **NoSQL Injection (`$ne`, `$gt`, `$where`)** | Strict **Zod** schemas rejecting unexpected keys; custom `sanitizeInput` middleware recursively stripping keys starting with `$` or containing `.`; never pass raw `req.query`/`req.body` directly into Mongoose queries | `middleware/sanitize.js`, `validators/*.js` |
| **SQL Injection (Module 2 SQLite)** | 100% parameterized queries using `?` placeholders; zero string interpolation into SQL | `database/sqlite/sqliteDemo.js` |
| **ReDoS via Search Regex** | Escape all special regex metacharacters in `search` and `city` query params before building `new RegExp(escaped, 'i')`, cap max query length to 80 chars | `utils/escapeRegex.js`, `customerService.js` |
| **XSS (Cross-Site Scripting)** | `helmet()` security headers + CSP; React auto-escapes rendered text (avoid `dangerouslySetInnerHTML`); Zod rejects/trims unexpected control chars; serve uploaded files with `X-Content-Type-Options: nosniff` | `app.js`, `frontend/` |
| **CSV Formula Injection** | When exporting CSV, prefix values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) | `utils/csvStream.js` |
| **Broken Object Level Auth (IDOR)** | Every `/:id` customer, photo, note, and follow-up operation validates `ObjectId` format **and** verifies `req.user`'s role + ownership before reading/mutating | `services/*.js` |
| **Malicious File Upload** | Restrict extension (`.jpg`, `.jpeg`, `.png`, `.webp` for photos; `.csv` for import), verify MIME type, inspect **magic bytes** (`Buffer` signature check for JPEG/PNG/WebP), cap size (`2 MB` photo, `5 MB` CSV), generate UUID filenames (`crypto.randomUUID()`), block path traversal (`path.basename`), never execute uploaded files, serve photos only via authenticated endpoint | `config/multer.js`, `utils/fileSignature.js`, `services/fileService.js` |
| **CSRF (Cross-Site Request Forgery)** | `SameSite=Lax` cookie flag + strict CORS origin allowlist (`CLIENT_URL`) + `credentials: true` | `config/cors.js`, `authController.js` |
| **Clickjacking & MIME Sniffing** | `helmet()` sets `X-Frame-Options` / `frame-ancestors` and `X-Content-Type-Options: nosniff` | `app.js` |
| **Prototype Pollution** | Strip `__proto__`, `constructor`, and `prototype` keys in `sanitizeInput` middleware | `middleware/sanitize.js` |
| **Secrets Exposure** | `.env` in `.gitignore`; `.env.example` contains placeholders only; never put secrets in `frontend/` (`VITE_*` vars are public!); pre-commit checks | `.gitignore`, `config/env.js` |
| **Sensitive Data in Logs / Errors** | Custom logger redacts keys (`password`, `passwordHash`, `token`, `authorization`, `cookie`, `smtpPass`); production error handler omits `stack` traces | `utils/logger.js`, `middleware/errorHandler.js` |
| **Denial of Service (Large Payloads)** | `express.json({ limit: '1mb' })`, Multer size limits, pagination `limit` capped at `100`, global rate limiter | `app.js`, `config/multer.js` |

---

## 4. Environment Variable Policy

### Backend (`backend/.env` — NEVER committed)
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/scms
JWT_SECRET=<generate-64-char-random-hex-secret>
JWT_EXPIRES_IN=1d
BCRYPT_SALT_ROUNDS=12

SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM="SCMS Alerts <no-reply@example.com>"

ADMIN_NAME="System Admin"
ADMIN_EMAIL=admin@scms.local
ADMIN_PASSWORD=<strong-initial-password>

MAX_PHOTO_SIZE_MB=2
MAX_CSV_SIZE_MB=5
```

### Frontend (`frontend/.env` — NEVER committed, NO secrets!)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 5. Logging & Audit Separation
- **Application Logs (`backend/logs/access.log`, `backend/logs/error.log`):** Technical HTTP & runtime errors (written via `fs` async streams/promises, rotated/truncated periodically, gitignored). Zero passwords, tokens, or SMTP keys.
- **Business Audit Logs (`activitylogs` MongoDB collection):** Immutable who-did-what-when records visible only to `admin` via `GET /api/activity-logs`.

---

## 6. Security Verification Checklist (Week 6 Gate)
- [ ] `git status` & `git log` confirm no `.env`, `*.db`, real uploads, or credentials were ever committed.
- [ ] Unauthenticated requests to every protected endpoint return `401`.
- [ ] Expired / tampered JWT returns `401`.
- [ ] Deactivated user with an unexpired JWT is blocked (`401`/`403`).
- [ ] `staff` calling Admin/Manager routes (`/users`, `/activity-logs`, `/reports`, `/export`, `/import`, `DELETE /customers/:id`) returns `403`.
- [ ] `staff` sending `role: "admin"` in `POST /api/auth/register` still receives `role: "staff"`.
- [ ] `staff` trying to access/update another staff member's customer returns `403`.
- [ ] Login rate limit returns `429` after exceeding threshold.
- [ ] NoSQL injection payload `{ "email": { "$ne": "" }, "password": { "$ne": "" } }` returns `400`/`401` (never logs in).
- [ ] Uploading `.exe`/`.php`/renamed `.txt` as `.png` fails magic-byte check with `400`.
- [ ] CSV formula cell `=CMD|...` is escaped on export.
- [ ] Production-mode error responses do **not** expose stack traces.
