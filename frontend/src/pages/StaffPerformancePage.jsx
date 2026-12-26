import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Eye, Search, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { reportApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import {
  EmptyState,
  LoadingSpinner,
  StatCard,
  StatusBadge,
  UserAvatar,
} from '../components/UiPrimitives';

export default function StaffPerformancePage() {
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await reportApi.staffPerformance(roleFilter);
      setData(res.data?.data || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load staff performance'));
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredMembers = useMemo(() => {
    const list = data?.members || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
    );
  }, [data, search]);

  const chartData = useMemo(
    () =>
      filteredMembers.slice(0, 10).map((m) => ({
        name: m.name.split(' ')[0],
        fullName: m.name,
        added: m.customersAdded,
        assigned: m.assignedCount,
      })),
    [filteredMembers]
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Staff Performance</h1>
          <p>See which team members added customers, exact counts, and drill down into their records.</p>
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
        <div className="card">
          <LoadingSpinner label="Loading staff performance..." />
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Team Members"
              value={data?.summary?.totalMembers ?? 0}
              icon={Users}
            />
            <StatCard
              label="Total Customers Added"
              value={data?.summary?.totalCustomersAdded ?? 0}
              accent="accent-green"
            />
            <StatCard
              label="Top Contributor"
              value={data?.summary?.topContributor?.name?.split(' ')[0] || '—'}
              icon={Award}
              accent="accent-amber"
              subtitle={
                data?.summary?.topContributor
                  ? `${data.summary.topContributor.count} customer(s) added`
                  : 'No customers added yet'
              }
            />
          </div>

          {chartData.length > 0 && (
            <div className="card" style={{ marginBottom: '1.25rem' }}>
              <h3 className="card-title">Customers Added vs. Assigned</h3>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf2" vertical={false} />
                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e5eaf2',
                        boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                      }}
                    />
                    <Bar dataKey="added" name="Added" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={38} />
                    <Bar dataKey="assigned" name="Assigned" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="card">
            <div className="filter-bar">
              <div className="input-icon-wrap">
                <Search size={15} />
                <input
                  type="search"
                  className="input"
                  placeholder="Search member name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="staff">Staff Only</option>
                <option value="manager">Managers Only</option>
                <option value="admin">Admins Only</option>
              </select>
            </div>

            {filteredMembers.length === 0 ? (
              <EmptyState title="No team members found" description="Try changing the role filter or search text." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Added</th>
                      <th>Active</th>
                      <th>Inactive</th>
                      <th>Archived</th>
                      <th>Assigned</th>
                      <th>Last Added</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((m) => (
                      <tr key={m._id}>
                        <td>
                          <div className="entity-cell">
                            <UserAvatar name={m.name} size="sm" />
                            <div>
                              <strong style={{ fontWeight: 600 }}>{m.name}</strong>
                              <div className="muted" style={{ fontSize: '0.76rem' }}>{m.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <StatusBadge value={m.role} />
                        </td>
                        <td>
                          <strong style={{ color: 'var(--primary-deep)', fontSize: '0.92rem' }}>
                            {m.customersAdded}
                          </strong>
                        </td>
                        <td>{m.activeCount}</td>
                        <td>{m.inactiveCount}</td>
                        <td>{m.archivedCount}</td>
                        <td>{m.assignedCount}</td>
                        <td className="muted" style={{ fontSize: '0.78rem' }}>
                          {m.lastAddedAt
                            ? new Date(m.lastAddedAt).toLocaleString(undefined, {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })
                            : 'Never'}
                        </td>
                        <td>
                          <Link
                            to={`/customers?createdBy=${m._id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Eye size={13} /> View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
