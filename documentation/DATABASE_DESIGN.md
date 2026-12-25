# Database Design — Secure Customer Management System (SCMS)

> **Status:** Planning & Architecture Phase (Pending Pavan's Approval)  
> **Primary Database:** MongoDB Atlas (NoSQL) via Mongoose 8.x  
> **Secondary Exercise Database:** SQLite 3 (Relational) — strictly for **BDF Module 2**

---

## 1. MongoDB Collection Overview & Relationship Diagram

SCMS defines **6 core collections** (`users`, `customers`, `activitylogs`, `customernotes`, `followups`, `importlogs`) plus **2 lightweight internal helper collections** (`counters` for atomic `CUST-00001` ID generation and `settings` for Admin system configuration).

```mermaid
erDiagram
    USERS ||--o{ CUSTOMERS : "createdBy / assignedTo"
    USERS ||--o{ USERS : "managerId (manages staff)"
    USERS ||--o{ ACTIVITYLOGS : "actorId"
    USERS ||--o{ CUSTOMERNOTES : "authorId"
    USERS ||--o{ FOLLOWUPS : "assignedTo / createdBy"
    USERS ||--o{ IMPORTLOGS : "uploadedBy"
    CUSTOMERS ||--o{ CUSTOMERNOTES : "customerId"
    CUSTOMERS ||--o{ FOLLOWUPS : "customerId"
    CUSTOMERS ||--o{ ACTIVITYLOGS : "entityId (when entityType=customer)"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role
        ObjectId managerId FK
        boolean isActive
        date lastLoginAt
        date createdAt
        date updatedAt
    }

    CUSTOMERS {
        ObjectId _id PK
        string customerCode UK
        string fullName
        string email UK
        string phone
        string company
        string city
        string address
        string status
        boolean isArchived
        object profilePhoto
        ObjectId assignedTo FK
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }

    CUSTOMERNOTES {
        ObjectId _id PK
        ObjectId customerId FK
        ObjectId authorId FK
        string content
        boolean isPinned
        date createdAt
        date updatedAt
    }

    FOLLOWUPS {
        ObjectId _id PK
        ObjectId customerId FK
        ObjectId assignedTo FK
        ObjectId createdBy FK
        string title
        string description
        date scheduledAt
        string priority
        string status
        date completedAt
        date createdAt
        date updatedAt
    }

    ACTIVITYLOGS {
        ObjectId _id PK
        ObjectId actorId FK
        string actorRole
        string action
        string entityType
        ObjectId entityId
        string description
        object metadata
        string ipAddress
        date createdAt
    }

    IMPORTLOGS {
        ObjectId _id PK
        ObjectId uploadedBy FK
        string originalFilename
        number totalRows
        number successCount
        number duplicateCount
        number failedCount
        string status
        array errors
        date createdAt
        date updatedAt
    }
```

> **Note on Referencing vs. Embedding:** We reference `customernotes`, `followups`, and `activitylogs` in separate collections instead of embedding unbounded arrays inside `customers` or `users`. This prevents hitting MongoDB's 16 MB document limit and enables efficient pagination, cross-customer follow-up queues, and indexed audit queries.

---

## 2. Detailed MongoDB Collection Schemas

*(All core schemas enable `{ timestamps: true }` to automatically manage `createdAt` and `updatedAt`.)*

### 2.1 `users` (Model: `User`)
| Field | Type | Required | Unique | Validation & Constraints | Default |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Yes | Primary key | Generated |
| `name` | `String` | Yes | No | `trim`, length `2–80` | — |
| `email` | `String` | Yes | Yes | `trim`, `lowercase`, valid email regex | — |
| `passwordHash` | `String` | Yes | No | bcrypt hash (`select: false` so it is never returned by default!) | — |
| `role` | `String` | Yes | No | enum: `['admin', 'manager', 'staff']` | `'staff'` |
| `phone` | `String` | No | No | `trim`, max length `20`, safe phone pattern | `null` |
| `managerId` | `ObjectId` | No | No | ref: `'User'` (assigned manager for `staff` users) | `null` |
| `isActive` | `Boolean` | Yes | No | Soft-disable compromised/departed accounts | `true` |
| `lastLoginAt` | `Date` | No | No | Updated on successful login | `null` |
| `createdAt` / `updatedAt` | `Date` | Auto | No | Mongoose timestamps | Auto |

**Indexes:**
- `{ email: 1 }` — `unique: true` (fast login lookup & duplicate guard)
- `{ role: 1, isActive: 1 }` — admin user filtering
- `{ managerId: 1 }` — fast lookup of staff assigned to a manager

**Security Rules:**
- `passwordHash` has `select: false` AND is stripped in `toJSON` transform.
- Never store plaintext passwords, JWTs, or reset secrets in `users`.

---

### 2.2 `customers` (Model: `Customer`)
| Field | Type | Required | Unique | Validation & Constraints | Default |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Yes | Primary key | Generated |
| `customerCode` | `String` | Yes | Yes | Pattern `/^CUST-\d{5,}$/` (generated atomically via `counters`) | Generated |
| `fullName` | `String` | Yes | No | `trim`, length `2–120` | — |
| `email` | `String` | Yes | Yes | `trim`, `lowercase`, valid email regex | — |
| `phone` | `String` | Yes | No* | `trim`, length `7–20`, digits/`+`/`-`/spaces *(duplicate warning + optional sparse unique check)* | — |
| `company` | `String` | No | No | `trim`, max length `120` | `''` |
| `city` | `String` | Yes | No | `trim`, length `2–80` | — |
| `address` | `String` | No | No | `trim`, max length `300` | `''` |
| `status` | `String` | Yes | No | enum: `['active', 'inactive', 'archived']` | `'active'` |
| `isArchived` | `Boolean` | Yes | No | Mirrors `status === 'archived'` for fast filtering | `false` |
| `notesCount` | `Number` | No | No | Cached counter (optional convenience, min `0`) | `0` |
| `profilePhoto` | `Object` | No | No | Embedded metadata: `{ filename, originalName, mimeType, sizeBytes, storagePath, uploadedAt }` | `null` |
| `assignedTo` | `ObjectId` | No | No | ref: `'User'` (staff/manager owning record) | creator's `_id` |
| `createdBy` | `ObjectId` | Yes | No | ref: `'User'` (immutable creator reference) | — |
| `archivedAt` | `Date` | No | No | Set when soft-archived | `null` |
| `archivedBy` | `ObjectId` | No | No | ref: `'User'` | `null` |
| `createdAt` / `updatedAt` | `Date` | Auto | No | Mongoose timestamps | Auto |

**Indexes (Search, Filtering, Sorting & Reports):**
- `{ customerCode: 1 }` — `unique: true`
- `{ email: 1 }` — `unique: true`
- `{ isArchived: 1, status: 1, city: 1 }` — compound filter index
- `{ assignedTo: 1, isArchived: 1 }` — RBAC ownership filter index for `staff`/`manager`
- `{ createdAt: -1 }` — default sorting & growth trend aggregation
- `{ fullName: 1 }` — alphabetical sorting (`A–Z`, `Z–A`)
- `{ phone: 1 }` — phone lookup & duplicate detection
- Text index (optional helper alongside escaped regex): `{ fullName: 'text', email: 'text', company: 'text', city: 'text' }` *(Note: Partial substring case-insensitive search uses **regex-escaped** `$regex` with `i` option so queries like `"ann"` match `"Ananya"` accurately without ReDoS.)*

---

### 2.3 `customernotes` (Model: `CustomerNote`)
| Field | Type | Required | Unique | Validation & Constraints | Default |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Yes | Primary key | Generated |
| `customerId` | `ObjectId` | Yes | No | ref: `'Customer'`, indexed | — |
| `authorId` | `ObjectId` | Yes | No | ref: `'User'` | — |
| `content` | `String` | Yes | No | `trim`, length `1–2000` | — |
| `isPinned` | `Boolean` | No | No | Highlight important notes | `false` |
| `createdAt` / `updatedAt` | `Date` | Auto | No | Mongoose timestamps | Auto |

**Indexes:**
- `{ customerId: 1, isPinned: -1, createdAt: -1 }` — retrieve a customer's note feed quickly

---

### 2.4 `followups` (Model: `FollowUp`)
| Field | Type | Required | Unique | Validation & Constraints | Default |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Yes | Primary key | Generated |
| `customerId` | `ObjectId` | Yes | No | ref: `'Customer'` | — |
| `assignedTo` | `ObjectId` | Yes | No | ref: `'User'` | — |
| `createdBy` | `ObjectId` | Yes | No | ref: `'User'` | — |
| `title` | `String` | Yes | No | `trim`, length `3–140` | — |
| `description` | `String` | No | No | `trim`, max length `1000` | `''` |
| `scheduledAt` | `Date` | Yes | No | Valid ISO date | — |
| `priority` | `String` | Yes | No | enum: `['low', 'medium', 'high']` | `'medium'` |
| `status` | `String` | Yes | No | enum: `['pending', 'completed', 'cancelled']` | `'pending'` |
| `reminderSent` | `Boolean` | No | No | Tracks whether email reminder was dispatched | `false` |
| `completedAt` | `Date` | No | No | Set automatically when status → `'completed'` | `null` |
| `createdAt` / `updatedAt` | `Date` | Auto | No | Mongoose timestamps | Auto |

**Indexes:**
- `{ assignedTo: 1, status: 1, scheduledAt: 1 }` — staff/manager pending follow-up queue
- `{ customerId: 1, scheduledAt: -1 }` — customer detail follow-up tab
- `{ status: 1, scheduledAt: 1 }` — dashboard & overdue follow-up stats

---

### 2.5 `activitylogs` (Model: `ActivityLog`)
| Field | Type | Required | Unique | Validation & Constraints | Default |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Yes | Primary key | Generated |
| `actorId` | `ObjectId` | No | No | ref: `'User'` (`null` only for failed login with unknown email) | `null` |
| `actorEmail` | `String` | No | No | Masked/normalized email for traceability (never password!) | `''` |
| `actorRole` | `String` | No | No | enum: `['admin', 'manager', 'staff', 'anonymous']` | `'anonymous'` |
| `action` | `String` | Yes | No | Controlled list e.g. `AUTH_LOGIN`, `AUTH_LOGIN_FAILED`, `AUTH_REGISTER`, `AUTH_LOGOUT`, `USER_ROLE_UPDATED`, `CUSTOMER_CREATED`, `CUSTOMER_UPDATED`, `CUSTOMER_ARCHIVED`, `CUSTOMER_DELETED`, `CUSTOMER_PHOTO_UPLOADED`, `NOTE_CREATED`, `FOLLOWUP_CREATED`, `FOLLOWUP_UPDATED`, `CUSTOMERS_IMPORTED`, `CUSTOMERS_EXPORTED`, `SETTINGS_UPDATED` | — |
| `entityType` | `String` | Yes | No | enum: `['auth', 'user', 'customer', 'note', 'followup', 'import', 'setting']` | — |
| `entityId` | `ObjectId` | No | No | Target document `_id` if applicable | `null` |
| `description` | `String` | Yes | No | Human-readable summary (max `500` chars, **never contains secrets**) | — |
| `metadata` | `Mixed` | No | No | Structured safe context (e.g., changed field names, import counts) | `{}` |
| `ipAddress` | `String` | No | No | Client IP from Express request | `''` |
| `createdAt` | `Date` | Auto | No | Append-only audit log (`updatedAt: false`) | Auto |

**Indexes:**
- `{ createdAt: -1 }` — newest-first admin log feed
- `{ actorId: 1, createdAt: -1 }` — filter by actor
- `{ action: 1, entityType: 1, createdAt: -1 }` — filter by action/module
- *(Optional TTL consideration)*: Do **not** auto-expire audit logs in demo; note retention policy in future enhancements.

---

### 2.6 `importlogs` (Model: `ImportLog`)
| Field | Type | Required | Unique | Validation & Constraints | Default |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `_id` | `ObjectId` | Auto | Yes | Primary key | Generated |
| `uploadedBy` | `ObjectId` | Yes | No | ref: `'User'` | — |
| `originalFilename` | `String` | Yes | No | Sanitized filename (basename only) | — |
| `fileSizeBytes` | `Number` | Yes | No | Positive integer | — |
| `totalRows` | `Number` | Yes | No | `>= 0` | `0` |
| `successCount` | `Number` | Yes | No | `>= 0` | `0` |
| `duplicateCount` | `Number` | Yes | No | `>= 0` | `0` |
| `failedCount` | `Number` | Yes | No | `>= 0` | `0` |
| `duplicateStrategy` | `String` | Yes | No | enum: `['skip', 'report']` | `'skip'` |
| `status` | `String` | Yes | No | enum: `['completed', 'partial', 'failed']` | `'completed'` |
| `errors` | `Array` | No | No | Capped at first 200 items: `[{ rowNumber, field, reason }]` | `[]` |
| `durationMs` | `Number` | No | No | Stream processing duration | `0` |
| `createdAt` / `updatedAt` | `Date` | Auto | No | Mongoose timestamps | Auto |

**Indexes:**
- `{ uploadedBy: 1, createdAt: -1 }`
- `{ status: 1, createdAt: -1 }`

---

### 2.7 Internal Helper Collections (Lightweight)
1. **`counters`** (`_id: String`, `seq: Number`): Atomically incremented via `findOneAndUpdate({ _id: 'customerCode' }, { $inc: { seq: 1 } }, { new: true, upsert: true })` to generate race-free `CUST-00001`, `CUST-00002`, etc.
2. **`settings`** (`key: String [unique]`, `value: Mixed`, `updatedBy: ObjectId`, `timestamps: true`): Stores Admin-configurable settings such as `organizationName`, `defaultPageSize`, `followUpReminderDays`.

---

## 3. Separate SQLite Relational Database Design (BDF Module 2)

> **Important Compliance Rule:** SQLite is implemented as a **standalone relational database exercise** inside `database/sqlite/` and does **NOT** duplicate live MongoDB customer records.  
> **Chosen Domain:** **Internal Organization Departments, Employees & Projects** (visually inspectable in **DB Browser for SQLite**).  
> **Recommended Node.js Driver:** `sqlite3` (pure callback/Promise-wrapped classic BDF driver) or `better-sqlite3` — we select **`sqlite3`** for easier cross-platform Windows installation without native C++ build tool headaches if prebuilds are checked, and wrap it cleanly in Promises inside `sqliteDb.js` (`PRAGMA foreign_keys = ON;`).

### 3.1 Relational ER Diagram (SQLite)

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : "department_id (1:N)"
    EMPLOYEES ||--o{ EMPLOYEE_PROJECTS : "employee_id (M:N)"
    PROJECTS ||--o{ EMPLOYEE_PROJECTS : "project_id (M:N)"

    DEPARTMENTS {
        INTEGER dept_id PK
        TEXT dept_name UK
        TEXT location
        REAL budget
        TEXT created_at
    }

    EMPLOYEES {
        INTEGER emp_id PK
        TEXT full_name
        TEXT email UK
        TEXT job_title
        REAL salary
        INTEGER dept_id FK
        TEXT hire_date
    }

    PROJECTS {
        INTEGER project_id PK
        TEXT project_name UK
        TEXT status
        TEXT start_date
    }

    EMPLOYEE_PROJECTS {
        INTEGER emp_id PK,FK
        INTEGER project_id PK,FK
        TEXT assigned_role
        TEXT assigned_at
    }
```

### 3.2 SQLite Schema DDL (`database/sqlite/schema.sql`)
Demonstrates `PRIMARY KEY AUTOINCREMENT`, `FOREIGN KEY ... ON DELETE`, `NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`, and a composite-key junction table:

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
    dept_id     INTEGER PRIMARY KEY AUTOINCREMENT,
    dept_name   TEXT    NOT NULL UNIQUE,
    location    TEXT    NOT NULL DEFAULT 'Hyderabad',
    budget      REAL    NOT NULL CHECK (budget >= 0),
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS employees (
    emp_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name   TEXT    NOT NULL,
    email       TEXT    NOT NULL UNIQUE,
    job_title   TEXT    NOT NULL,
    salary      REAL    NOT NULL CHECK (salary > 0),
    dept_id     INTEGER NOT NULL,
    hire_date   TEXT    NOT NULL DEFAULT (date('now')),
    FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS projects (
    project_id   INTEGER PRIMARY KEY AUTOINCREMENT,
    project_name TEXT    NOT NULL UNIQUE,
    status       TEXT    NOT NULL CHECK (status IN ('planned', 'active', 'completed')) DEFAULT 'planned',
    start_date   TEXT    NOT NULL DEFAULT (date('now'))
);

CREATE TABLE IF NOT EXISTS employee_projects (
    emp_id        INTEGER NOT NULL,
    project_id    INTEGER NOT NULL,
    assigned_role TEXT    NOT NULL DEFAULT 'Contributor',
    assigned_at   TEXT    NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (emp_id, project_id),
    FOREIGN KEY (emp_id)     REFERENCES employees(emp_id)    ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(project_id) ON DELETE CASCADE
);
```

### 3.3 SQLite Operations Demonstrated (`database/sqlite/sqliteDemo.js`)
1. **CREATE / Schema Initialization:** Reads `schema.sql` and seeds sample rows via `seed.sql` (idempotent `INSERT OR IGNORE`).
2. **Parameterized CRUD:** Every `INSERT`, `SELECT`, `UPDATE`, `DELETE` uses `?` placeholders (never string concatenation) to prevent SQL Injection.
3. **Joins:**
   - `INNER JOIN`: List employees with their department name & location.
   - `LEFT JOIN` + `GROUP BY`: Count employees and average salary per department (including departments with zero employees).
   - Multi-table `JOIN`: List all employees assigned to each project via `employee_projects`.
4. **Constraint Testing:** Intentionally tests duplicate `email` (`UNIQUE`), negative `budget` (`CHECK`), and deleting a department with active employees (`FOREIGN KEY RESTRICT`), demonstrating safe error handling.
5. **Cleanup/Verification:** `scms_module2.db` can be opened directly in **DB Browser for SQLite** during the B.Tech viva.
