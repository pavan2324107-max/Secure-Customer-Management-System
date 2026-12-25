import { useEffect, useState } from 'react';
import api from './services/api';

const TEAM_MEMBERS = [
  { name: 'Pavan', role: 'Lead, Architect & Integration', branch: 'main / develop' },
  { name: 'Karthik', role: 'Backend Developer', branch: 'feature/customer-apis' },
  { name: 'Giri Babu', role: 'Database Developer', branch: 'feature/database' },
  { name: 'Mahanth', role: 'Auth & Security Developer', branch: 'feature/auth-security' },
  { name: 'Rithesh', role: 'Frontend, Features & Testing', branch: 'feature/react-frontend' },
];

export default function App() {
  const [health, setHealth] = useState({ status: 'checking', message: 'Contacting API...' });

  async function checkHealth() {
    setHealth({ status: 'checking', message: 'Contacting API...' });
    try {
      const response = await api.get('/health');
      setHealth({
        status: 'ok',
        message: response.data?.message || 'SCMS API is running',
        database: response.data?.data?.database,
        timestamp: response.data?.data?.timestamp,
      });
    } catch (error) {
      setHealth({
        status: 'error',
        message: error.response?.data?.error?.message || 'Backend not reachable on localhost:5000',
      });
    }
  }

  useEffect(() => {
    checkHealth();
  }, []);

  const badgeClass =
    health.status === 'ok'
      ? 'badge badge-success'
      : health.status === 'error'
        ? 'badge badge-danger'
        : 'badge badge-warning';

  return (
    <main className="page-shell">
      <section className="header-card">
        <h1>Secure Customer Management System</h1>
        <p>Week 1 Starter Environment — React + Vite &amp; Express.js Ready for Team Development</p>
      </section>

      <section className="card-grid">
        <div className="card">
          <h2>Backend API Status</h2>
          <span className={badgeClass}>
            {health.status === 'ok' ? 'Connected' : health.status === 'error' ? 'Offline' : 'Checking'}
          </span>
          <p className="muted">{health.message}</p>
          {health.database && <p className="muted">Database mode: {health.database}</p>}
          <button type="button" className="btn" onClick={checkHealth}>
            Recheck /api/health
          </button>
        </div>

        <div className="card">
          <h2>Next Milestone (Week 2)</h2>
          <p className="muted">
            Giri Babu configures MongoDB Atlas, Mongoose models, and the standalone SQLite Module 2
            exercise while Karthik builds Customer CRUD, search, filter, and pagination APIs.
          </p>
        </div>
      </section>

      <section className="card">
        <h2>Team Ownership &amp; Branches</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Branch</th>
              </tr>
            </thead>
            <tbody>
              {TEAM_MEMBERS.map((member) => (
                <tr key={member.name}>
                  <td>{member.name}</td>
                  <td>{member.role}</td>
                  <td>
                    <code>{member.branch}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
