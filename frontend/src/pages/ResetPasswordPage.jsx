import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { authApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import PasswordChecklist from '../components/PasswordChecklist';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!token) {
      setError('Missing reset token in URL. Please request a new reset link.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await authApi.resetPassword(token, newPassword);
      setDone(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired reset link'));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <CheckCircle2 size={44} color="#16a34a" style={{ marginBottom: '0.75rem' }} />
        <h2>Password Reset</h2>
        <p className="muted">Your password has been updated. You can now sign in securely.</p>
        <Link to="/login" className="btn btn-primary btn-block" style={{ marginTop: '1.25rem' }}>
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h2>Set New Password</h2>
      <p className="muted" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
        Choose a strong password (min 8 chars, uppercase, lowercase, number, and symbol).
      </p>

      {error && <div className="banner banner-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="rp-new">New Password</label>
          <PasswordInput
            id="rp-new"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <PasswordChecklist value={newPassword} />
        </div>
        <div className="field">
          <label htmlFor="rp-confirm">Confirm New Password</label>
          <PasswordInput
            id="rp-confirm"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          <KeyRound size={16} />
          {busy ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>

      <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
        <Link to="/login">Back to Sign In</Link>
      </p>
    </div>
  );
}
