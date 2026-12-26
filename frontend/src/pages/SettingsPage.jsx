import { useEffect, useState } from 'react';
import { Mail, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi, notificationApi, settingsApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import PasswordChecklist from '../components/PasswordChecklist';

export default function SettingsPage() {
  const { user, refreshSession } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [sysSettings, setSysSettings] = useState({
    organizationName: '',
    defaultPageSize: 10,
    followUpReminderDays: 2,
  });

  useEffect(() => {
    if (!isAdmin) return;
    settingsApi
      .get()
      .then((res) => setSysSettings(res.data?.data || {}))
      .catch(() => {});
  }, [isAdmin]);

  async function saveProfile(e) {
    e.preventDefault();
    try {
      await authApi.updateMe(profile);
      await refreshSession();
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update profile'), 'error');
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    try {
      await authApi.changePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      await refreshSession();
      showToast('Password updated', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update password'), 'error');
    }
  }

  async function saveSystemSettings(e) {
    e.preventDefault();
    try {
      await settingsApi.update(sysSettings);
      showToast('System settings saved', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save settings'), 'error');
    }
  }

  async function handleTestEmail() {
    try {
      const res = await notificationApi.testEmail();
      const sent = res.data?.data?.emailSent;
      showToast(sent ? 'Test email sent' : res.data?.data?.reason || 'SMTP unavailable', sent ? 'success' : 'info');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Test email failed'), 'error');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Profile &amp; Settings</h1>
          <p>Manage your account details, password, and organization preferences.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>My Profile</h3>
          <form onSubmit={saveProfile}>
            <div className="field">
              <label>Full Name</label>
              <input
                className="input"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Phone</label>
              <input
                className="input"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              <Save size={14} /> Update Profile
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Change Password</h3>
          <form onSubmit={savePassword}>
            <div className="field">
              <label>Current Password</label>
              <PasswordInput
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              />
            </div>
            <div className="field">
              <label>New Strong Password</label>
              <PasswordInput
                required
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              />
              <PasswordChecklist value={passwords.newPassword} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              <Save size={14} /> Update Password
            </button>
          </form>
        </div>
      </div>

      {isAdmin && (
        <div className="card">
          <div className="page-header" style={{ marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0 }}>Admin System Settings</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleTestEmail}>
              <Mail size={14} /> Test SMTP Email
            </button>
          </div>
          <form onSubmit={saveSystemSettings} className="form-grid">
            <div className="field field-full">
              <label>Organization Name</label>
              <input
                className="input"
                value={sysSettings.organizationName || ''}
                onChange={(e) => setSysSettings({ ...sysSettings, organizationName: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Default Page Size</label>
              <input
                type="number"
                min={5}
                max={100}
                className="input"
                value={sysSettings.defaultPageSize ?? 10}
                onChange={(e) =>
                  setSysSettings({ ...sysSettings, defaultPageSize: Number(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label>Follow-up Reminder Window (days)</label>
              <input
                type="number"
                min={0}
                max={30}
                className="input"
                value={sysSettings.followUpReminderDays ?? 2}
                onChange={(e) =>
                  setSysSettings({ ...sysSettings, followUpReminderDays: Number(e.target.value) })
                }
              />
            </div>
            <div className="field-full">
              <button type="submit" className="btn btn-primary btn-sm">
                <Save size={14} /> Save System Settings
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
