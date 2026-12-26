import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { userApi } from '../services/crmServices';
import { UserAvatar } from '../components/UiPrimitives';

const NAV_SECTIONS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'staff'] },
      { to: '/customers', label: 'Customers', icon: Users, roles: ['admin', 'manager', 'staff'] },
      { to: '/follow-ups', label: 'Follow-ups', icon: CalendarClock, roles: ['admin', 'manager', 'staff'] },
    ],
  },
  {
    label: 'Insights & Admin',
    items: [
      { to: '/staff-performance', label: 'Staff Performance', icon: UserCheck, roles: ['admin', 'manager'] },
      { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['admin', 'manager'] },
      { to: '/users', label: 'Users & Roles', icon: UserCog, roles: ['admin'], showPending: true },
      { to: '/activity-logs', label: 'Activity Logs', icon: Activity, roles: ['admin'] },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/settings', label: 'Settings', icon: Settings, roles: ['admin', 'manager', 'staff'] },
    ],
  },
];

function getPageTitle(pathname) {
  if (pathname.startsWith('/customers/new')) return 'Add Customer';
  if (pathname.includes('/edit')) return 'Edit Customer';
  if (pathname.startsWith('/customers/')) return 'Customer Profile';
  if (pathname.startsWith('/customers')) return 'Customers';
  if (pathname.startsWith('/follow-ups')) return 'Follow-ups';
  if (pathname.startsWith('/staff-performance')) return 'Staff Performance';
  if (pathname.startsWith('/reports')) return 'Reports & Analytics';
  if (pathname.startsWith('/users')) return 'Users & Roles';
  if (pathname.startsWith('/activity-logs')) return 'Activity Logs';
  if (pathname.startsWith('/settings')) return 'Profile & Settings';
  return 'Dashboard';
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingUsers, setPendingUsers] = useState(0);

  // Subtle pending-approvals pill in sidebar for Admin
  useEffect(() => {
    if (user?.role !== 'admin') return;
    let active = true;
    userApi
      .list({ approvalStatus: 'pending', limit: 1 })
      .then((res) => {
        if (active) setPendingUsers(res.data?.pendingCount ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.role, location.pathname]);

  async function handleLogout() {
    await logout();
    showToast('Signed out successfully', 'info');
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="sidebar-title-row">
              <span className="sidebar-title">SCMS</span>
              <span className="sidebar-tag">CRM</span>
            </div>
            <div className="sidebar-subtitle">Secure Workspace</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_SECTIONS.map((section) => {
            const visible = section.items.filter((item) => item.roles.includes(user?.role));
            if (visible.length === 0) return null;
            return (
              <div key={section.label} className="nav-section">
                <div className="nav-section-label">{section.label}</div>
                <div className="nav-section-items">
                  {visible.map(({ to, label, icon: Icon, showPending }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <span className="nav-link-inner">
                        <span className="nav-icon-wrap">
                          <Icon size={16} />
                        </span>
                        <span>{label}</span>
                      </span>
                      {showPending && pendingUsers > 0 && (
                        <span className="nav-badge" title={`${pendingUsers} pending approval(s)`}>
                          {pendingUsers}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="sidebar-user">
              <UserAvatar name={user?.name} />
              <div className="sidebar-user-meta">
                <div className="sidebar-user-name">{user?.name}</div>
                <div className="sidebar-user-role">{user?.role} account</div>
              </div>
            </div>
            <button type="button" className="sidebar-signout" onClick={handleLogout}>
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-title">{getPageTitle(location.pathname)}</div>
          </div>

          <div className="topbar-right">
            {location.pathname !== '/customers/new' && (
              <Link to="/customers/new" className="btn btn-primary btn-sm">
                <Plus size={15} /> New Customer
              </Link>
            )}
            <div className="topbar-user-pill" title={user?.email}>
              <UserAvatar name={user?.name} size="sm" />
              <span className="topbar-email" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text)' }}>
                {user?.name}
              </span>
              <span className={`badge badge-${user?.role}`}>{user?.role}</span>
            </div>
          </div>
        </header>

        <main className="content">
          {user?.mustChangePassword && (
            <div className="banner banner-warning">
              <span>
                You signed in using a temporary password set by an administrator. Please update it
                in{' '}
                <NavLink to="/settings">
                  <strong>Settings → Change Password</strong>
                </NavLink>
                .
              </span>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
