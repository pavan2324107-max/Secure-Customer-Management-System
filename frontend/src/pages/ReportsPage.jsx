import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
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
import { Download, Printer } from 'lucide-react';
import { customerApi, reportApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingSpinner, StatCard } from '../components/UiPrimitives';

const STATUS_COLORS = {
  active: '#16a34a',
  inactive: '#d97706',
  archived: '#64748b',
};

export default function ReportsPage() {
  const { showToast } = useToast();
  const [months, setMonths] = useState(6);
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([reportApi.summary(), reportApi.customers(months)])
      .then(([sRes, aRes]) => {
        if (!active) return;
        setSummary(sRes.data?.data);
        setAnalytics(aRes.data?.data);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load reports'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [months]);

  async function handleExport() {
    try {
      const res = await customerApi.exportCsv({});
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'customers-report-export.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV exported', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Export failed'), 'error');
    }
  }

  if (loading) return <LoadingSpinner label="Generating analytics..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports &amp; Analytics</h1>
          <p>MongoDB aggregation insights on customer growth, status, cities, and follow-ups.</p>
        </div>
        <div className="actions-row">
          <select
            className="select"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          >
            <option value={3}>Last 3 Months</option>
            <option value={6}>Last 6 Months</option>
            <option value={12}>Last 12 Months</option>
          </select>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={16} /> Print / PDF
          </button>
          <button type="button" className="btn btn-primary" onClick={handleExport}>
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {error && <div className="banner banner-error">{error}</div>}

      <div className="stats-grid">
        <StatCard label="Total Customers" value={summary?.customers?.total ?? 0} />
        <StatCard label="Active" value={summary?.customers?.active ?? 0} />
        <StatCard label="Inactive" value={summary?.customers?.inactive ?? 0} />
        <StatCard label="Archived" value={summary?.customers?.archived ?? 0} />
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Customer Growth Trend</h3>
          {analytics?.monthlyGrowth?.length ? (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <AreaChart data={analytics.monthlyGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#1e40af" fill="#bfdbfe" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No growth data yet" />
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Distribution by City</h3>
          {analytics?.byCity?.length ? (
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={analytics.byCity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="city" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No city data yet" />
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Status Breakdown</h3>
          {analytics?.byStatus?.length ? (
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={analytics.byStatus}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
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

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Follow-up Statistics</h3>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
            <StatCard label="Pending" value={summary?.followUps?.pending ?? 0} />
            <StatCard label="Completed" value={summary?.followUps?.completed ?? 0} />
            <StatCard label="Overdue" value={summary?.followUps?.overdue ?? 0} />
            <StatCard label="Cancelled" value={summary?.followUps?.cancelled ?? 0} />
          </div>
        </div>
      </div>
    </div>
  );
}
