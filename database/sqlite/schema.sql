PRAGMA foreign_keys = ON;

-- Standalone BDF Module 2 Relational Database Exercise
-- NOTE: Does NOT duplicate live MongoDB customer records.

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
