PRAGMA foreign_keys = ON;

INSERT OR IGNORE INTO departments (dept_name, location, budget) VALUES
  ('Engineering', 'Hyderabad', 2500000),
  ('Customer Success', 'Bengaluru', 1400000),
  ('Security & Compliance', 'Hyderabad', 1200000),
  ('Analytics', 'Pune', 800000);

INSERT OR IGNORE INTO employees (full_name, email, job_title, salary, dept_id) VALUES
  ('Pavan Kumar', 'pavan.org@scms.local', 'Solution Architect', 95000, 1),
  ('Karthik Reddy', 'karthik.org@scms.local', 'Backend Engineer', 78000, 1),
  ('Giri Babu', 'giri.org@scms.local', 'Database Engineer', 76000, 1),
  ('Mahanth Rao', 'mahanth.org@scms.local', 'Security Engineer', 82000, 3),
  ('Rithesh Nair', 'rithesh.org@scms.local', 'Frontend & QA Engineer', 75000, 2);

INSERT OR IGNORE INTO projects (project_name, status) VALUES
  ('SCMS Core Platform', 'active'),
  ('RBAC Security Audit', 'active'),
  ('Legacy Migration Archive', 'completed');

INSERT OR IGNORE INTO employee_projects (emp_id, project_id, assigned_role) VALUES
  (1, 1, 'Lead Architect'),
  (2, 1, 'API Developer'),
  (3, 1, 'Database Designer'),
  (4, 2, 'Security Lead'),
  (5, 1, 'Frontend & QA Lead'),
  (1, 2, 'Reviewer');
