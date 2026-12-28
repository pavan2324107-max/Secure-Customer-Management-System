import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';

export default function LoginPage() {
  const { login, dbStatus } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form);
      showToast('Welcome back!', 'success');
      navigate('/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-card-icon">
        <ShieldCheck size={22} />
      </div>
      <h2>Welcome back</h2>
      <p className="muted" style={{ marginTop: 0, marginBottom: '1.35rem' }}>
        Sign in to access your SCMS workspace
      </p>

      {dbStatus === 'disconnected' && (
        <div className="banner banner-warning">
          <strong>MongoDB Atlas not connected.</strong> Add your real <code>MONGODB_URI</code> and{' '}
          <code>JWT_SECRET</code> to <code>backend/.env</code> and restart the backend to sign in.
        </div>
      )}

      {error && <div className="banner banner-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            required
            className="input"
            placeholder="name@company.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordInput
            id="password"
            required
            placeholder="Enter password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          <LogIn size={16} />
          {busy ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="muted" style={{ marginTop: '0.85rem', textAlign: 'center' }}>
        <Link to="/forgot-password">Forgot your password?</Link>
      </p>

      <p className="muted" style={{ marginTop: '0.5rem', textAlign: 'center' }}>
        Need access? <Link to="/register">Register an account</Link> (requires Admin approval)
      </p>
    </div>
  );
}
