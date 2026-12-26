import { Inbox } from 'lucide-react';

const AVATAR_COLORS = [
  '#2563eb',
  '#7c3aed',
  '#0891b2',
  '#059669',
  '#d97706',
  '#dc2626',
  '#4f46e5',
  '#0d9488',
];

export function getInitials(name = '?') {
  return String(name)
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';
}

export function getAvatarColor(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function UserAvatar({ name = '?', size = 'md' }) {
  return (
    <span
      className={`avatar-circle ${size === 'sm' ? 'avatar-sm' : ''}`}
      style={{ background: getAvatarColor(name) }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

export function StatCard({ label, value, icon: Icon, subtitle, accent = '' }) {
  return (
    <div className={`card stat-card ${accent}`.trim()}>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subtitle && <div className="stat-sub">{subtitle}</div>}
      </div>
      {Icon && (
        <div className="stat-icon">
          <Icon size={21} />
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ value }) {
  const safe = String(value || '').toLowerCase();
  return <span className={`badge badge-${safe}`}>{value}</span>;
}

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="pagination">
      <span>
        Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> (
        {pagination.totalItems} records)
      </span>
      <div className="actions-row">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!pagination.hasPrevPage}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!pagination.hasNextPage}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="skeleton-wrap" aria-label={label}>
      <div className="skeleton" style={{ width: '40%', height: 22 }} />
      <div className="skeleton" style={{ width: '100%', height: 48 }} />
      <div className="skeleton" style={{ width: '100%', height: 48 }} />
      <div className="skeleton" style={{ width: '88%', height: 48 }} />
    </div>
  );
}

export function EmptyState({ title, description, action, icon: Icon = Inbox }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={24} />
      </div>
      <h3 style={{ margin: '0 0 0.35rem', color: 'var(--text)', fontSize: '1.05rem' }}>{title}</h3>
      {description && <p className="muted" style={{ margin: 0 }}>{description}</p>}
      {action && <div style={{ marginTop: '0.95rem' }}>{action}</div>}
    </div>
  );
}
