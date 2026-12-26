import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { customerApi, followUpApi, reportApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import {
  EmptyState,
  LoadingSpinner,
  StatCard,
  StatusBadge,
  UserAvatar,
} from '../components/UiPrimitives';

const STATUS_COLORS = {
  active: '#16a34a',
  inactive: '#d97706',
  archived: '#64748b',
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const isAnalyst = user?.role === 'admin' || user?.role === 'manager';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [staffCustomers, setStaffCustomers] = useState([]);
  const [staffFollowUps, setStaffFollowUps] = useState([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (isAnalyst) {
          const [sRes, aRes] = await Promise.all([reportApi.summary(), reportApi.customers(6)]);
          if (!active) return;
          setSummary(sRes.data?.data);
          setAnalytics(aRes.data?.data);
        } else {
          const [cRes, fRes] = await Promise.all([
            customerApi.list({ limit: 5 }),
            followUpApi.list({ status: 'pending', limit: 5 }),
          ]);
          if (!active) return;
          setStaffCustomers(cRes.data?.data || []);
          setStaffFollowUps(fRes.data?.data || []);
          setSummary({
            customers: { total: cRes.data?.pagination?.totalItems || 0 },
            followUps: { pending: fRes.data?.pagination?.totalItems || 0 },
          });
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load dashboard'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [isAnalyst]);

  if (loading) {
    return (
      <div className="card">
        <LoadingSpinner label="Loading dashboard..." />
      </div>
    );
  }

  const recentRows = isAnalyst ? summary?.recentCustomers || [] : staffCustomers;

  return (
    <div>
      <section className="welcome-banner">
        <div>
          <h1>
            {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
          </h1>
          <p>
            Here is your live summary of customers, follow-ups, and team performance.
          </p>
        </div>
        <div className="quick-actions">
          <Link to="/customers/new" className="btn btn-white btn-sm">
            <Plus size={15} /> Add Customer
          </Link>
          <Link to="/follow-ups" className="btn btn-glass btn-sm">
            <CalendarClock size={15} /> Follow-ups
          </Link>
          {isAnalyst && (
            <Link to="/reports" className="btn btn-glass btn-sm">
              <BarChart3 size={15} /> Reports
            </Link>
          )}
        </div>
      </section>

      {error && <div className="banner banner-error">{error}</div>}

      <div className="stats-grid">
        <StatCard
          label="Total Customers"
          value={summary?.customers?.total ?? 0}
          icon={Users}
          subtitle={isAnalyst ? 'All CRM records' : 'Assigned & created by you'}
        />
        {isAnalyst && (
          <StatCard
            label="Active Customers"
            value={summary?.customers?.active ?? 0}
            icon={UserCheck}
            accent="accent-green"
            subtitle={`+${summary?.customers?.addedLast30Days ?? 0} in last 30 days`}
          />
        )}
        <StatCard
          label="Pending Follow-ups"
          value={summary?.followUps?.pending ?? 0}
          icon={CalendarClock}
          accent="accent-amber"
          subtitle={
            isAnalyst ? `${summary?.followUps?.overdue ?? 0} overdue tasks` : 'Awaiting completion'
          }
        />
        {isAnalyst && (
          <StatCard
            label="Completed Follow-ups"
            value={summary?.followUps?.completed ?? 0}
            icon={CheckCircle2}
            accent="accent-green"
            subtitle="Closed successfully"
          />
        )}
      </div>

      {isAnalyst && analytics && (
        <div className="grid-2">
          <div className="card">
            <h3 className="card-title">Customers by City</h3>
            {analytics.byCity?.length ? (
              <div style={{ width: '100%', height: 265 }}>
                <ResponsiveContainer>
                  <BarChart data={analytics.byCity} margin={{ top: 8, right: 8, left: -16, bottom: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf2" vertical={false} />
                    <XAxis
                      dataKey="city"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      interval={0}
                      angle={-22}
                      textAnchor="end"
                    />
                    <YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e5eaf2',
                        boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                      }}
                    />
                    <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No city data yet" description="Add customers to see regional trends." />
            )}
          </div>

          <div className="card">
            <h3 className="card-title">Customer Status Breakdown</h3>
            {analytics.byStatus?.length ? (
              <div style={{ width: '100%', height: 265 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={analytics.byStatus}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={92}
                      paddingAngle={3}
                      label
                    >
                      {analytics.byStatus.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#64748b'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No status data yet" />
            )}
          </div>
        </div>
      )}

      <div className="card">
        <div className="page-header" style={{ marginBottom: '0.85rem' }}>
          <h3 className="card-title" style={{ margin: 0 }}>
            Recent Customers
          </h3>
          <Link to="/customers" className="btn btn-secondary btn-sm">
            View All <ArrowRight size={14} />
          </Link>
        </div>
        {recentRows.length === 0 ? (
          <EmptyState
            title="No customers yet"
            description="Create your first customer record to get started."
            action={
              <Link to="/customers/new" className="btn btn-primary btn-sm">
                <Plus size={14} /> Add Customer
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Code</th>
                  <th>Email</th>
                  <th>City</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentRows.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <Link to={`/customers/${c._id}`} className="entity-cell" style={{ color: 'var(--text)', fontWeight: 600 }}>
                        <UserAvatar name={c.fullName} size="sm" />
                        <span>{c.fullName}</span>
                      </Link>
                    </td>
                    <td>
                      <code>{c.customerCode}</code>
                    </td>
                    <td className="muted">{c.email}</td>
                    <td>{c.city}</td>
                    <td>
                      <StatusBadge value={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!isAnalyst && staffFollowUps.length > 0 && (
        <div className="card" style={{ marginTop: '1.1rem' }}>
          <h3 className="card-title">Your Pending Follow-ups</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Customer</th>
                  <th>Due</th>
                  <th>Priority</th>
                </tr>
              </thead>
              <tbody>
                {staffFollowUps.map((f) => (
                  <tr key={f._id}>
                    <td style={{ fontWeight: 600 }}>{f.title}</td>
                    <td>{f.customerId?.fullName}</td>
                    <td className="muted">{new Date(f.scheduledAt).toLocaleString()}</td>
                    <td>
                      <StatusBadge value={f.priority} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
