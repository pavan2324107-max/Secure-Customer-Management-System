import { useCallback, useEffect, useState } from 'react';
import { activityApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { EmptyState, LoadingSpinner, Pagination, StatusBadge } from '../components/UiPrimitives';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ entityType: '', action: '', page: 1, limit: 25 });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await activityApi.list(filters);
      setLogs(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load activity logs'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Activity Logs</h1>
          <p>Admin-only immutable audit history of authentication and CRM events.</p>
        </div>
      </div>

      <div className="card">
        <div className="filter-bar">
          <select
            className="select"
            value={filters.entityType}
            onChange={(e) => setFilters({ ...filters, entityType: e.target.value, page: 1 })}
          >
            <option value="">All Entities</option>
            <option value="auth">Auth</option>
            <option value="user">Users</option>
            <option value="customer">Customers</option>
            <option value="note">Notes</option>
            <option value="followup">Follow-ups</option>
            <option value="import">Imports</option>
            <option value="setting">Settings</option>
          </select>
          <select
            className="select"
            value={filters.action}
            onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}
          >
            <option value="">All Actions</option>
            <option value="AUTH_LOGIN">Login</option>
            <option value="AUTH_LOGIN_FAILED">Failed Login</option>
            <option value="AUTH_REGISTER_PENDING">Signup Requested</option>
            <option value="USER_APPROVED">User Approved</option>
            <option value="USER_ROLE_UPDATED">Role Updated</option>
            <option value="USER_PASSWORD_RESET_BY_ADMIN">Admin Password Reset</option>
            <option value="CUSTOMER_CREATED">Customer Created</option>
            <option value="CUSTOMER_UPDATED">Customer Updated</option>
            <option value="CUSTOMER_ARCHIVED">Customer Archived</option>
            <option value="CUSTOMERS_IMPORTED">CSV Imported</option>
            <option value="CUSTOMERS_EXPORTED">CSV Exported</option>
          </select>
        </div>

        {error && <div className="banner banner-error">{error}</div>}
        {loading ? (
          <LoadingSpinner />
        ) : logs.length === 0 ? (
          <EmptyState title="No activity logs yet" />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td>{new Date(log.createdAt).toLocaleString()}</td>
                      <td>
                        <div>{log.actorId?.name || log.actorEmail || 'Anonymous'}</div>
                        <StatusBadge value={log.actorRole} />
                      </td>
                      <td>
                        <code>{log.action}</code>
                      </td>
                      <td>{log.entityType}</td>
                      <td className="cell-wrap">{log.description}</td>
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
