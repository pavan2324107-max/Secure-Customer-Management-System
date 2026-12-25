# Secure Customer Management System (SCMS)

A professional, secure, responsive, full-stack Customer Management System built by a 5-member B.Tech team covering all **10 modules of Backend Development Fundamentals (BDF)**.

> **Current Phase:** Week 1 — Starter Setup & Repository Preparation (Approved by Pavan)

---

## Tech Stack
- **Frontend:** React.js, Vite, React Router, Axios, Recharts *(planned Week 4–5)*, CSS3
- **Backend:** Node.js, Express.js 4, REST APIs, Mongoose 8, JWT, bcryptjs, Zod, Helmet, Rate Limiting, Multer, Nodemailer *(Weeks 2–5)*
- **Databases:**
  - **MongoDB Atlas** — primary live application database *(Week 2)*
  - **SQLite 3** — standalone relational exercise for **BDF Module 2** inside `database/sqlite/` *(Week 2)*
- **Tools:** Postman, Git/GitHub, DB Browser for SQLite, Google Antigravity

---

## Team Ownership & Branches
| Member | Role | Branch |
| :--- | :--- | :--- |
| **Pavan** | Lead, System Architect & Integration | `main`, `develop` |
| **Karthik** | Backend Developer | `feature/customer-apis` |
| **Giri Babu** | Database Developer | `feature/database` |
| **Mahanth** | Authentication & Security Developer | `feature/auth-security` |
| **Rithesh** | Frontend, Advanced Features & Testing | `feature/react-frontend`, `feature/advanced-features` |

---

## Project Structure
```text
Secure-Customer-Management-System/
├── frontend/          # React + Vite SPA
├── backend/           # Modular Express REST API
├── database/sqlite/   # Standalone BDF Module 2 relational exercise
├── documentation/     # Approved architecture, DB, API, security & QA docs
├── postman/           # Exported Postman collection & local environment
├── AGENTS.md          # Shared Antigravity workflow & coding rules
├── README.md
└── .gitignore
```

---

## Quick Start (Week 1 Starters)

### 1. Backend API (`http://localhost:5000`)
```bash
cd backend
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm install
npm run dev               # Runs node --watch server.js
```
Verify: Open `http://localhost:5000/api/health`.

### 2. Frontend App (`http://localhost:5173`)
```bash
cd frontend
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```
Verify: Open `http://localhost:5173` — the starter page checks `GET /api/health` and displays live connection status.

---

## Approved Documentation
- [Project Overview](documentation/PROJECT_OVERVIEW.md)
- [System Architecture](documentation/SYSTEM_ARCHITECTURE.md)
- [Database Design](documentation/DATABASE_DESIGN.md)
- [API Documentation](documentation/API_DOCUMENTATION.md)
- [Security Plan](documentation/SECURITY_PLAN.md)
- [Team Responsibilities](documentation/TEAM_RESPONSIBILITIES.md)
- [Development Roadmap](documentation/DEVELOPMENT_ROADMAP.md)
- [BDF 10-Module Mapping](documentation/BDF_MODULE_MAPPING.md)
- [Testing Plan](documentation/TESTING_PLAN.md)
- [AGENTS.md](AGENTS.md)

---

## Manual External Setup Checklist (Week 1)
- [ ] Create private GitHub repository `Secure-Customer-Management-System` and add `origin` remote.
- [ ] Create MongoDB Atlas M0 free-tier cluster and copy connection URI into local `backend/.env` (never commit!).
- [ ] Install **DB Browser for SQLite** for Week 2 Module 2 inspection.
- [ ] Configure Mailtrap / Ethereal / SMTP credentials in local `backend/.env` before Week 5 email testing.
