/**
 * Runnable BDF Module 2 Demonstration Script
 * Run: node database/sqlite/sqliteDemo.js
 *
 * Demonstrates:
 *  - Schema creation with PK, FK, UNIQUE, CHECK, NOT NULL constraints
 *  - Parameterized CRUD operations (? placeholders — SQL injection safe)
 *  - INNER JOIN, LEFT JOIN + GROUP BY, and M:N junction table JOIN
 *  - Constraint violation handling
 */
const { DB_PATH, openDatabase, initializeDatabase } = require('./sqliteDb');

function runDemo() {
  const db = openDatabase();
  try {
    console.log(`=== SCMS BDF Module 2: SQLite Demo (${DB_PATH}) ===\n`);

    initializeDatabase(db);
    console.log('[1] Schema initialized & seed records loaded (idempotent).');

    // CREATE (parameterized INSERT)
    const demoEmail = 'temp.analyst@scms.local';
    db.prepare('DELETE FROM employees WHERE email = ?').run(demoEmail);

    const insertStmt = db.prepare(
      'INSERT INTO employees (full_name, email, job_title, salary, dept_id) VALUES (?, ?, ?, ?, ?)'
    );
    const insertResult = insertStmt.run('Ananya Sharma', demoEmail, 'Data Analyst', 68000, 4);
    console.log(`[2] INSERT (parameterized) created emp_id=${insertResult.lastInsertRowid}`);

    // READ (parameterized SELECT)
    const fetched = db
      .prepare('SELECT emp_id, full_name, email, salary FROM employees WHERE email = ?')
      .get(demoEmail);
    console.log('[3] SELECT (parameterized):', fetched);

    // UPDATE (parameterized UPDATE)
    const updateResult = db
      .prepare('UPDATE employees SET salary = ? WHERE emp_id = ?')
      .run(72000, fetched.emp_id);
    console.log(`[4] UPDATE changed ${updateResult.changes} row(s).`);

    // INNER JOIN: Employees + Departments
    const empWithDept = db
      .prepare(
        `SELECT e.full_name, e.job_title, d.dept_name, d.location
         FROM employees e
         INNER JOIN departments d ON e.dept_id = d.dept_id
         ORDER BY d.dept_name, e.full_name`
      )
      .all();
    console.log('\n[5] INNER JOIN (Employees & Departments):');
    console.table(empWithDept);

    // LEFT JOIN + GROUP BY: Department headcount & avg salary
    const deptSummary = db
      .prepare(
        `SELECT d.dept_name, COUNT(e.emp_id) AS employee_count, ROUND(AVG(e.salary), 2) AS avg_salary
         FROM departments d
         LEFT JOIN employees e ON d.dept_id = e.dept_id
         GROUP BY d.dept_id
         ORDER BY employee_count DESC`
      )
      .all();
    console.log('[6] LEFT JOIN + GROUP BY (Department Summary):');
    console.table(deptSummary);

    // Multi-table M:N JOIN: Project assignments
    const projectAssignments = db
      .prepare(
        `SELECT p.project_name, p.status, e.full_name, ep.assigned_role
         FROM employee_projects ep
         INNER JOIN employees e ON ep.emp_id = e.emp_id
         INNER JOIN projects p ON ep.project_id = p.project_id
         ORDER BY p.project_name, e.full_name`
      )
      .all();
    console.log('[7] M:N JOIN (Employee Project Assignments):');
    console.table(projectAssignments);

    // Constraint Checks
    console.log('[8] Constraint Enforcement Tests:');
    try {
      db.prepare('INSERT INTO departments (dept_name, budget) VALUES (?, ?)').run('Bad Dept', -500);
    } catch (err) {
      console.log('    CHECK constraint caught:', err.message);
    }
    try {
      db.prepare('INSERT INTO departments (dept_name, budget) VALUES (?, ?)').run('Engineering', 1000);
    } catch (err) {
      console.log('    UNIQUE constraint caught:', err.message);
    }
    try {
      db.prepare('DELETE FROM departments WHERE dept_id = ?').run(1);
    } catch (err) {
      console.log('    FOREIGN KEY RESTRICT caught:', err.message);
    }

    // DELETE (cleanup temporary row so seed stays clean)
    const delResult = db.prepare('DELETE FROM employees WHERE email = ?').run(demoEmail);
    console.log(`\n[9] DELETE (parameterized) removed ${delResult.changes} temporary row(s).`);
    console.log('\nSQLite Module 2 demo completed successfully.');
    console.log('You can inspect scms_module2.db in DB Browser for SQLite.');
  } finally {
    db.close();
  }
}

runDemo();
