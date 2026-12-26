import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { followUpApi, notificationApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { EmptyState, LoadingSpinner, Pagination, StatusBadge } from '../components/UiPrimitives';

export default function FollowUpsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canRemind = user?.role === 'admin' || user?.role === 'manager';

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '', overdue: '', page: 1 });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await followUpApi.list(filters);
      setItems(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load follow-ups'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id, status) {
    try {
      await followUpApi.update(id, { status });
      showToast(`Follow-up marked ${status}`, 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Update failed'), 'error');
    }
  }

  async function sendReminder(id) {
    try {
      const res = await notificationApi.sendReminder(id);
      const sent = res.data?.data?.emailSent;
      showToast(
        sent ? 'Reminder email sent' : res.data?.data?.reason || 'SMTP unavailable (safe fallback)',
        sent ? 'success' : 'info'
      );
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not send reminder'), 'error');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Follow-ups</h1>
          <p>Track scheduled, pending, overdue, and completed customer follow-ups.</p>
        </div>
      </div>

      <div className="card">
        <div className="filter-bar">
          <select
            className="select"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            className="select"
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value, page: 1 })}
          >
            <option value="">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            className="select"
            value={filters.overdue}
            onChange={(e) => setFilters({ ...filters, overdue: e.target.value, page: 1 })}
          >
            <option value="">All Dates</option>
            <option value="true">Overdue Only</option>
          </select>
        </div>

        {error && <div className="banner banner-error">{error}</div>}

        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState
            title="No follow-ups found"
            description="Open any customer profile to schedule a follow-up."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Customer</th>
                    <th>Assigned To</th>
                    <th>Due</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((f) => (
                    <tr key={f._id}>
                      <td>
                        <strong>{f.title}</strong>
                        {f.description && <div className="muted">{f.description}</div>}
                      </td>
                      <td>
                        {f.customerId ? (
                          <Link to={`/customers/${f.customerId._id}`}>
                            {f.customerId.fullName} ({f.customerId.customerCode})
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{f.assignedTo?.name || '—'}</td>
                      <td>{new Date(f.scheduledAt).toLocaleString()}</td>
                      <td>
                        <StatusBadge value={f.priority} />
                      </td>
                      <td>
                        <StatusBadge value={f.status} />
                      </td>
                      <td>
                        <div className="table-actions">
                          {f.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => updateStatus(f._id, 'completed')}
                              >
                                <Check size={13} /> Done
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                title="Cancel follow-up"
                                onClick={() => updateStatus(f._id, 'cancelled')}
                              >
                                <X size={13} />
                              </button>
                            </>
                          )}
                          {canRemind && f.status === 'pending' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              title="Send email reminder"
                              onClick={() => sendReminder(f._id)}
                            >
                              <Bell size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              pagination={pagination}
              onPageChange={(page) => setFilters({ ...filters, page })}
            />
          </>
        )}
      </div>
    </div>
  );
}
