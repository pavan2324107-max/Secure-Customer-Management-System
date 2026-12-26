import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
      <div className="card" style={{ textAlign: 'center', maxWidth: 420 }}>
        <h1 style={{ margin: '0 0 0.5rem' }}>404</h1>
        <p className="muted">The page you are looking for does not exist.</p>
        <Link to="/dashboard" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
