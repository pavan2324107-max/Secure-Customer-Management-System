# Disadvantages, Fixes Applied & Future Enhancements — SCMS

A clear, honest engineering review suitable for the **B.Tech Final Project Report & Viva**.

---

## 1. Disadvantages Fixed Directly in This Upgrade Pass

| Limitation / Disadvantage | Impact | Fix Implemented Today |
| :--- | :--- | :--- |
| Uncaught UI render error showed blank white screen | Poor reliability | Added global [`ErrorBoundary.jsx`](../frontend/src/components/ErrorBoundary.jsx) wrapping `<App />` |
| Typing in search boxes fired an API query on every keystroke | Unnecessary MongoDB Atlas load & slower UX | Added 300ms [`useDebounce.js`](../frontend/src/hooks/useDebounce.js) hook on Customers & Users search |
| All React pages & Recharts bundled into one large JS file | Slower initial Login load | Converted all page routes in [`App.jsx`](../frontend/src/App.jsx) to `React.lazy()` + `<Suspense>` code splitting |
| CSV Import History & Archived Customer Restore missing in UI | Admins had to query DB or edit status manually | Added [`ImportLogsModal.jsx`](../frontend/src/components/ImportLogsModal.jsx) + one-click **Restore** button in [`CustomerListPage.jsx`](../frontend/src/pages/CustomerListPage.jsx) |
| Accidental clicks on Admin **Reject** / **Deactivate** | Unintended lockouts | Added `ConfirmDialog` confirmations + user search bar in [`UserManagementPage.jsx`](../frontend/src/pages/UserManagementPage.jsx) |
| Activity Logs only filtered by entity type | Hard to locate specific events | Added **Action** filter dropdown in [`ActivityLogsPage.jsx`](../frontend/src/pages/ActivityLogsPage.jsx) |
| No automated test script (`npm test`) | Regression risk on changes | Added [`backend/tests/core.test.js`](../backend/tests/core.test.js) using Node's built-in `node:test` |

---

## 2. Known Architectural Limitations & How to Overcome Them (Production Roadmap)

| # | Limitation | Why It Exists Today | How to Overcome in Production |
| :---: | :--- | :--- | :--- |
| 1 | **Local Disk File Storage** (`backend/uploads/`) | Simple, zero-cost BDF Module 6 demonstration | Move photos to **AWS S3 / Cloudinary / MongoDB GridFS** so files persist across restarts & multi-server scaling |
| 2 | **No Automated Email Scheduler (Cron)** | Reminders fire on creation or manual trigger | Add a background job (**node-cron** / BullMQ + Redis) sending daily digests for overdue/upcoming follow-ups |
| 3 | **Single 1-Day JWT (No Refresh Tokens / MFA)** | Keeps auth straightforward for B.Tech viva | Add short-lived **15-min Access Token + rotating Refresh Token**, token revocation list, and **TOTP 2FA** (Authenticator app) |
| 4 | **In-Memory Rate Limiter** | Built-in default of `express-rate-limit` | Switch to a **Redis** store (`rate-limit-redis`) when running multiple backend instances |
| 5 | **MongoDB Atlas Free Tier (M0) Latency** | Free cloud tier can occasionally spike (2–5s) | Upgrade to dedicated cluster (M10+), add Redis caching for dashboard aggregations, or colocate server & DB in same region |
| 6 | **Internal CRM Only (No Customer Self-Service Portal)** | Scope focused on internal roles (`admin`, `manager`, `staff`) | Add an isolated `'customer'` portal with read/request-only access to their own profile & appointments |
| 7 | **No Real-Time Push Notifications** | Uses standard HTTP REST polling on page load | Add **WebSockets (`Socket.IO`)** or Server-Sent Events (SSE) for instant pending-approval & follow-up alerts |
| 8 | **SMTP Credentials Required for Real Emails** | Gmail/Mailtrap account needed outside code | Use transactional email API (**Resend / SendGrid / AWS SES**) with verified domain & DKIM/SPF records |
| 9 | **No Full CI/CD Pipeline** | Shared local laptop + manual PR merges | Add **GitHub Actions** running `npm test` + `npm run build` automatically on every Pull Request |
