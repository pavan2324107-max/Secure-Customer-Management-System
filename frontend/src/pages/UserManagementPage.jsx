import { useCallback, useEffect, useState } from 'react';
import { Check, KeyRound, Search, X } from 'lucide-react';
import useDebounce from '../hooks/useDebounce';
import { userApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog, Modal } from '../components/Modal';
import PasswordInput from '../components/PasswordInput';
import PasswordChecklist from '../components/PasswordChecklist';
import {
  EmptyState,
  LoadingSpinner,
  Pagination,
  StatusBadge,
  UserAvatar,
} from '../components/UiPrimitives';

export default function UserManagementPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [approvalFilter, setApprovalFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const [resetTarget, setResetTarget] = useState(null);
  const [tempPassword, setTempPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');

  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 20 };
      if (approvalFilter) params.approvalStatus = approvalFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await userApi.list(params);
      setUsers(res.data?.data || []);
      setPendingCount(res.data?.pendingCount ?? 0);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load users'));
    } finally {
      setLoading(false);
    }
  }, [page, approvalFilter, debouncedSearch]);

  useEffect(() => {
    userApi
      .list({ role: 'manager', isActive: 'true', limit: 100 })
      .then((res) => setManagers(res.data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleRoleChange(userId, role) {
    try {
      await userApi.updateRole(userId, { role });
      showToast('Role updated', 'success');
      load();
      userApi.list({ role: 'manager', isActive: 'true', limit: 100 }).then((r) => setManagers(r.data?.data || [])).catch(() => {});
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not update role'), 'error');
    }
  }

  async function handleManagerAssign(u, managerId) {
    try {
      await userApi.updateRole(u._id, { role: u.role, managerId: managerId || null });
      showToast(`Updated manager for ${u.name}`, 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not assign manager'), 'error');
    }
  }

  async function handleApprove(u) {
    try {
      await userApi.updateStatus(u._id, true, 'approved');
      showToast(`Approved ${u.email}`, 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not approve user'), 'error');
    }
  }

  async function executeConfirmAction() {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.type === 'reject') {
        await userApi.updateStatus(confirmAction.user._id, false, 'rejected');
        showToast(`Rejected ${confirmAction.user.email}`, 'info');
      } else {
        const nextActive = !confirmAction.user.isActive;
        await userApi.updateStatus(confirmAction.user._id, nextActive, 'approved');
        showToast(`Account ${nextActive ? 'activated' : 'deactivated'}`, 'success');
      }
      setConfirmAction(null);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Action failed'), 'error');
    } finally {
      setConfirmBusy(false);
    }
  }

  async function handleAdminReset(e) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetBusy(true);
    setResetError('');
    try {
      await userApi.resetPassword(resetTarget._id, tempPassword);
      showToast(`Temporary password set for ${resetTarget.email}`, 'success');
      setResetTarget(null);
      setTempPassword('');
    } catch (err) {
      setResetError(extractErrorMessage(err, 'Could not reset password'));
    } finally {
      setResetBusy(false);
    }
  }

  const switchTab = (next) => {
    setApprovalFilter(next);
    setPage(1);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Users &amp; Roles</h1>
          <p>Approve pending signup requests, assign roles, and manage account status.</p>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <div className="tabs" style={{ marginBottom: 0, borderBottom: 'none' }}>
            <button type="button" className={`tab-btn ${approvalFilter === '' ? 'active' : ''}`} onClick={() => switchTab('')}>
              All Users
            </button>
            <button type="button" className={`tab-btn ${approvalFilter === 'pending' ? 'active' : ''}`} onClick={() => switchTab('pending')}>
              Pending Approvals {pendingCount > 0 ? `(${pendingCount})` : ''}
            </button>
            <button type="button" className={`tab-btn ${approvalFilter === 'approved' ? 'active' : ''}`} onClick={() => switchTab('approved')}>
              Approved
            </button>
            <button type="button" className={`tab-btn ${approvalFilter === 'rejected' ? 'active' : ''}`} onClick={() => switchTab('rejected')}>
              Rejected
            </button>
          </div>

          <div className="input-icon-wrap" style={{ maxWidth: 260 }}>
            <Search size={15} />
            <input
              type="search"
              className="input"
              placeholder="Search name or email..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {error && (
          <div className="banner banner-error">
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : users.length === 0 ? (
          <EmptyState
            title={approvalFilter === 'pending' ? 'No pending requests' : 'No users found'}
            description={
              approvalFilter === 'pending'
                ? 'All account requests have been reviewed.'
                : 'Try adjusting your search or switching tabs.'
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Manager</th>
                    <th>Approval</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const approval = u.approvalStatus || 'approved';
                    return (
                      <tr key={u._id}>
                        <td>
                          <div className="entity-cell">
                            <UserAvatar name={u.name} size="sm" />
                            <strong style={{ fontWeight: 600 }}>{u.name}</strong>
                          </div>
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <select
                            className="select"
                            style={{ minWidth: 96, padding: '0.3rem 0.45rem', fontSize: '0.8rem' }}
                            value={u.role}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          >
                            <option value="admin">Admin</option>
                            <option value="manager">Manager</option>
                            <option value="staff">Staff</option>
                          </select>
                        </td>
                        <td>
                          {u.role === 'staff' ? (
                            <select
                              className="select"
                              style={{ minWidth: 112, padding: '0.3rem 0.45rem', fontSize: '0.79rem' }}
                              value={u.managerId?._id || u.managerId || ''}
                              onChange={(e) => handleManagerAssign(u, e.target.value)}
                            >
                              <option value="">Unassigned</option>
                              {managers.map((m) => (
                                <option key={m._id} value={m._id}>
                                  {m.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge value={approval} />
                        </td>
                        <td>
                          <StatusBadge value={u.isActive ? 'active' : 'inactive'} />
                        </td>
                        <td className="muted" style={{ fontSize: '0.78rem' }}>
                          {u.lastLoginAt
                            ? new Date(u.lastLoginAt).toLocaleString(undefined, {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })
                            : 'Never'}
                        </td>
                        <td>
                          {approval === 'pending' ? (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleApprove(u)}
                              >
                                <Check size={13} /> Approve
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => setConfirmAction({ type: 'reject', user: u })}
                              >
                                <X size={13} /> Reject
                              </button>
                            </div>
                          ) : approval === 'rejected' ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleApprove(u)}
                            >
                              Approve
                            </button>
                          ) : (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                title="Reset password"
                                onClick={() => {
                                  setResetTarget(u);
                                  setTempPassword('');
                                  setResetError('');
                                }}
                              >
                                <KeyRound size={13} /> Reset PW
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  if (u.isActive) {
                                    setConfirmAction({ type: 'deactivate', user: u });
                                  } else {
                                    handleApprove(u);
                                  }
                                }}
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        open={Boolean(resetTarget)}
        title={`Reset Password — ${resetTarget?.name || ''}`}
        onClose={() => setResetTarget(null)}
      >
        <p className="muted" style={{ marginTop: 0 }}>
          Set a strong temporary password for <strong>{resetTarget?.email}</strong>. They will be
          prompted to change it after signing in.
        </p>
        {resetError && <div className="banner banner-error">{resetError}</div>}
        <form onSubmit={handleAdminReset}>
          <div className="field">
            <label htmlFor="admin-temp-pw">Temporary Strong Password</label>
            <PasswordInput
              id="admin-temp-pw"
              required
              placeholder="Min 8 chars, upper, lower, digit, symbol"
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
            />
            <PasswordChecklist value={tempPassword} />
          </div>
          <div className="actions-row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setResetTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={resetBusy}>
              {resetBusy ? 'Updating...' : 'Set Temporary Password'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.type === 'reject' ? 'Reject Account Request?' : 'Deactivate User?'}
        message={
          confirmAction?.type === 'reject'
            ? `Reject ${confirmAction?.user?.email}? They will not be able to sign in unless approved later.`
            : `Deactivate ${confirmAction?.user?.email}? Their active session will be blocked immediately.`
        }
        confirmText={confirmAction?.type === 'reject' ? 'Reject' : 'Deactivate'}
        busy={confirmBusy}
        onConfirm={executeConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
