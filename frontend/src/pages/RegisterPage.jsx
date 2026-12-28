import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import PasswordChecklist from '../components/PasswordChecklist';

export default function RegisterPage() {
  const { register, dbStatus } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
      setSubmittedEmail(form.email);
      setForm({ name: '', email: '', phone: '', password: '' });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed'));
    } finally {
      setBusy(false);
    }
  }

  if (submittedEmail) {
    return (
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <CheckCircle2 size={44} color="#16a34a" style={{ marginBottom: '0.75rem' }} />
        <h2>Request Submitted</h2>
        <p className="muted" style={{ marginTop: '0.5rem' }}>
          Your account request for <strong>{submittedEmail}</strong> is now{' '}
          <strong>pending Admin approval</strong>. You will be able to sign in once an administrator
          activates your account in <em>Users &amp; Roles</em>.
        </p>
        <Link to="/login" className="btn btn-primary btn-block" style={{ marginTop: '1.25rem' }}>
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h2>Register Account</h2>
      <p className="muted" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
        New accounts start as <strong>Staff</strong> and require <strong>Admin approval</strong>{' '}
        before signing in.
      </p>

      {dbStatus === 'disconnected' && (
        <div className="banner banner-warning">
          <strong>MongoDB Atlas not connected.</strong> Configure <code>MONGODB_URI</code> and{' '}
          <code>JWT_SECRET</code> in <code>backend/.env</code> first.
        </div>
      )}

      {error && <div className="banner banner-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="name">Full Name</label>
          <input
            id="name"
            type="text"
            required
            className="input"
            placeholder="Ananya Rao"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="reg-email">Email Address</label>
          <input
            id="reg-email"
            type="email"
            required
            className="input"
            placeholder="ananya@company.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone (optional)</label>
          <input
            id="phone"
            type="text"
            className="input"
            placeholder="+919876543210"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="reg-password">Strong Password</label>
          <PasswordInput
            id="reg-password"
            required
            placeholder="Min 8 chars, upper, lower, digit, symbol"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <PasswordChecklist value={form.password} />
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          <UserPlus size={16} />
          {busy ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}
