# B.Tech Viva Questions & Answers Guide — SCMS (5 Members)

Quick, accurate answers based directly on the implemented **Secure Customer Management System (SCMS)**.

---

## 1. General & Architecture (Pavan — Lead & Integration)

**Q1. What does CRM mean and why did you build SCMS?**  
CRM stands for **Customer Relationship Management**. Organizations often scatter customer details across spreadsheets and emails, causing duplicates, weak security, and zero audit history. SCMS centralizes customers, notes, follow-ups, CSV bulk operations, and analytics behind strict role-based security.

**Q2. Explain your system architecture.**  
Decoupled client–server: **React + Vite SPA** (`frontend/`) communicates over HTTP/JSON (`withCredentials: true`) with a **modular Express 4 REST API** (`backend/`) strictly layered as `Route → Middleware → Controller → Service → Model/Utility`, connected to **MongoDB Atlas** (primary DB), local file system (`uploads/`, `logs/`), **Nodemailer** (SMTP), and a standalone **SQLite** Module 2 database (`database/sqlite/`).

**Q3. Why did you keep Express route `/import`, `/export`, and `/import-logs` before `/:id`?**  
Express matches routes top-to-bottom. If `/:id` came first, Express would treat the string `"export"` or `"import"` as a MongoDB `ObjectId` parameter and return `400 INVALID_ID`.

---

## 2. Backend, Files & Streams (Karthik — Backend Developer)

**Q4. How do Node.js Streams help in CSV import/export (BDF Module 7)?**  
Instead of loading an entire large CSV into RAM with `fs.readFile`, we pipe `fs.createReadStream` → custom `CsvParseTransform` (`Transform` stream buffering split lines across chunks) → object-mode `Writable` consumer validating/inserting rows. On export, a Mongoose `.cursor()` pipes through `CustomerCsvExportTransform` directly to Express `res`, keeping memory usage low and escaping formula-injection characters (`=`, `+`, `-`, `@`).

**Q5. How do you validate uploaded profile pictures safely (BDF Module 6)?**  
Four layers: allowed extension (`.jpg`, `.jpeg`, `.png`, `.webp`), MIME type check, size limit (`<= 2 MB`), and **Buffer magic-byte signature check** in `backend/src/utils/fileSignature.js` (reads first 12 bytes to detect real JPEG/PNG/WebP headers). Files are renamed with `crypto.randomUUID()` and served only through the authenticated `GET /api/customers/:id/photo` endpoint with `X-Content-Type-Options: nosniff`.

**Q6. What happens if SMTP email fails during registration or follow-up scheduling?**  
All Nodemailer calls in `emailService.js` are wrapped in `try/catch` returning `{ sent: false, reason }`, so core CRM workflows never crash due to email outages.

---

## 3. Databases — MongoDB & SQLite (Giri Babu — Database Developer)

**Q7. Why do you have BOTH MongoDB Atlas and SQLite?**  
**MongoDB Atlas** is the primary NoSQL database storing live CRM collections (`users`, `customers`, `customernotes`, `followups`, `activitylogs`, `importlogs`, `counters`, `settings`). **SQLite** (`database/sqlite/`) is strictly a **standalone relational exercise for BDF Module 2** (`departments`, `employees`, `projects`, `employee_projects`) demonstrating PK, FK, `UNIQUE`, `CHECK`, parameterized `?` queries, and SQL JOINs—without duplicating live customer data.

**Q8. Why reference `customernotes`, `followups`, and `activitylogs` instead of embedding them inside `customers`?**  
Unbounded arrays can hit MongoDB's 16 MB document limit and slow down queries. Referencing separate collections enables efficient pagination, cross-customer follow-up queues, and indexed audit searches.

**Q9. How are unique IDs like `CUST-00001` generated safely without duplicates?**  
Via an atomic MongoDB `Counter.findOneAndUpdate({ _id: 'customerCode' }, { $inc: { seq: 1 } }, { returnDocument: 'after', upsert: true })` helper in `generateCustomerId.js`.

**Q10. Why did you use `node:sqlite` instead of `sqlite3`?**  
On Node.js v26 on Windows, `node:sqlite` (`DatabaseSync`) is built-in—eliminating native C++ compilation failures while still generating standard SQLite 3 `.db` files openable in **DB Browser for SQLite**.

---

## 4. Authentication & Security (Mahanth — Auth & Security)

**Q11. How do you prevent privilege escalation during public registration?**  
`POST /api/auth/register` ignores any client-supplied `role`, always creates accounts with `role: 'staff'`, `isActive: false`, `approvalStatus: 'pending'`, and issues **no JWT or cookie** until an **Admin** approves the account.

**Q12. Why check the user in MongoDB on every protected request (`auth.js`) instead of trusting the JWT payload alone?**  
If an Admin deactivates a user or changes their role, trusting the cached JWT alone would keep the old privilege active until expiry. Our live `.lean()` lookup ensures revocations and role changes apply immediately.

**Q13. How do you protect against NoSQL injection, ReDoS, and XSS?**  
- **NoSQL injection:** Zod strict schemas + `sanitizeInput` middleware stripping `$`, `.`, `__proto__`, `constructor`, `prototype` keys.
- **ReDoS:** `escapeRegex()` escapes regex metacharacters and caps search length to 80 characters.
- **XSS / Clickjacking / MIME sniffing:** `helmet()` headers, React default output escaping, `X-Content-Type-Options: nosniff`, and CSV formula-injection neutralization.

**Q14. How does Forgot Password work securely?**  
Generates a 32-byte random token, stores only its **SHA-256 hash** + 15-minute expiry in MongoDB (`select: false`), returns a generic message (preventing email enumeration), and emails the link via Nodemailer. An **Admin Reset PW** fallback sets a temporary bcrypt-hashed password with `mustChangePassword: true`.

---

## 5. Frontend, Analytics & QA (Rithesh — Frontend & Testing)

**Q15. How did you prevent a stale Admin UI when testing two accounts in the same browser?**  
`AuthContext.jsx` uses the browser's `BroadcastChannel` API to notify all open tabs whenever any tab logs in or out, triggering an immediate session re-sync with `/api/auth/me`.

**Q16. How did you optimize frontend performance and reliability?**  
- **Route-level code splitting** (`React.lazy` + `<Suspense>`) reduced the main bundle from **802 kB → 258 kB** (Recharts downloads only on Dashboard/Reports).
- **300ms `useDebounce`** on search boxes reduces MongoDB Atlas load.
- **Global `ErrorBoundary`** prevents blank screens on runtime UI crashes.

**Q17. What automated tests exist in the project?**  
`npm --prefix backend test` runs Node's built-in `node:test` suite (`backend/tests/core.test.js`) verifying CSV formula escaping, quote-aware parsing, regex ReDoS escaping, PNG/JPEG magic-byte detection, and Express HTTP envelopes (`200`/`404`/fail-closed protected routes).
