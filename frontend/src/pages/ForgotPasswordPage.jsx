import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { authApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(true);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await authApi.forgotPassword(email);
      setSmtpConfigured(res.data?.data?.smtpConfigured ?? true);
      setDone(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not process reset request'));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <CheckCircle2 size={44} color="#16a34a" style={{ marginBottom: '0.75rem' }} />
        <h2>Check Your Email</h2>
        <p className="muted">
          If an approved account exists for <strong>{email}</strong>, a 15-minute password reset
          link has been requested.
        </p>
        {!smtpConfigured ? (
          <div className="banner banner-warning" style={{ textAlign: 'left', marginTop: '1rem' }}>
            SMTP email is not configured on this server yet. Configure <code>SMTP_*</code> in{' '}
            <code>backend/.env</code>, or ask an <strong>Admin</strong> to reset your password in{' '}
            <em>Users &amp; Roles</em>.
          </div>
        ) : (
          <div className="banner banner-warning" style={{ textAlign: 'left', marginTop: '1rem' }}>
            If no email arrives within a minute (for example, Render Free Tier blocks outbound SMTP
            ports 465/587), ask an <strong>Admin</strong> to issue a temporary password in{' '}
            <em>Users &amp; Roles</em>.
          </div>
        )}
        <Link to="/login" className="btn btn-primary btn-block" style={{ marginTop: '1.25rem' }}>
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h2>Forgot Password</h2>
      <p className="muted" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
        Enter your registered email to receive a reset link (or ask an Admin to issue a temporary
        password).
      </p>

      {error && <div className="banner banner-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="fp-email">Email Address</label>
          <input
            id="fp-email"
            type="email"
            required
            className="input"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          <Mail size={16} />
          {busy ? 'Sending request...' : 'Send Reset Link'}
        </button>
      </form>

      <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
        Remembered it? <Link to="/login">Back to Sign In</Link>
      </p>
    </div>
  );
}
