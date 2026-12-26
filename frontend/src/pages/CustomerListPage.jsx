import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, Download, Edit2, Eye, History, Plus, RotateCcw, Search, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import { customerApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { ConfirmDialog } from '../components/Modal';
import ImportCsvModal from '../components/ImportCsvModal';
import ImportLogsModal from '../components/ImportLogsModal';
import {
  EmptyState,
  LoadingSpinner,
  Pagination,
  StatusBadge,
  UserAvatar,
} from '../components/UiPrimitives';

export default function CustomerListPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const createdByFilter = searchParams.get('createdBy') || '';
  const canManageBulk = user?.role === 'admin' || user?.role === 'manager';

  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [cityInput, setCityInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const debouncedCity = useDebounce(cityInput, 300);

  const [filters, setFilters] = useState({
    status: '',
    sortBy: 'createdAt',
    order: 'desc',
    page: 1,
    limit: 10,
  });

  const [importOpen, setImportOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyArchive, setBusyArchive] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        ...filters,
        search: debouncedSearch,
        city: debouncedCity,
      };
      if (createdByFilter) params.createdBy = createdByFilter;
      const res = await customerApi.list(params);
      setCustomers(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load customers'));
    } finally {
      setLoading(false);
    }
  }, [filters, debouncedSearch, debouncedCity, createdByFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function handleExport() {
    try {
      const res = await customerApi.exportCsv({
        search: debouncedSearch,
        status: filters.status,
        city: debouncedCity,
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'customers-export.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV exported successfully', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Export failed'), 'error');
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return;
    setBusyArchive(true);
    try {
      await customerApi.remove(archiveTarget._id, false);
      showToast(`Archived ${archiveTarget.customerCode}`, 'success');
      setArchiveTarget(null);
      loadCustomers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Archive failed'), 'error');
    } finally {
      setBusyArchive(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusyArchive(true);
    try {
      await customerApi.remove(deleteTarget._id, true);
      showToast(`Permanently deleted ${deleteTarget.customerCode}`, 'info');
      setDeleteTarget(null);
      loadCustomers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Permanent delete failed'), 'error');
    } finally {
      setBusyArchive(false);
    }
  }

  async function handleRestore(c) {
    try {
      await customerApi.update(c._id, { status: 'active' });
      showToast(`Restored ${c.customerCode}`, 'success');
      loadCustomers();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Restore failed'), 'error');
    }
  }

  const hasActiveFilters = Boolean(searchInput || cityInput || filters.status || createdByFilter);

  function clearFilters() {
    setSearchInput('');
    setCityInput('');
    if (createdByFilter) setSearchParams({});
    setFilters({ status: '', sortBy: 'createdAt', order: 'desc', page: 1, limit: 10 });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p>Search, filter, sort, import, export, and manage customer records.</p>
        </div>
        <div className="actions-row">
          {canManageBulk && (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setLogsOpen(true)}>
                <History size={15} /> History
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setImportOpen(true)}>
                <Upload size={15} /> Import CSV
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleExport}>
                <Download size={15} /> Export CSV
              </button>
            </>
          )}
          <Link to="/customers/new" className="btn btn-primary">
            <Plus size={16} /> Add Customer
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="filter-bar">
          <div className="input-icon-wrap">
            <Search size={16} />
            <input
              type="search"
              className="input"
              placeholder="Search name, email, phone, ID..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setFilters((prev) => ({ ...prev, page: 1 }));
              }}
            />
          </div>
          <input
            type="text"
            className="input"
            style={{ maxWidth: 170 }}
            placeholder="Filter by city"
            value={cityInput}
            onChange={(e) => {
              setCityInput(e.target.value);
              setFilters((prev) => ({ ...prev, page: 1 }));
            }}
          />
          <select
            className="select"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
          >
            <option value="">Active &amp; Inactive</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
          <select
            className="select"
            value={`${filters.sortBy}:${filters.order}`}
            onChange={(e) => {
              const [sortBy, order] = e.target.value.split(':');
              setFilters({ ...filters, sortBy, order, page: 1 });
            }}
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="fullName:asc">Name A–Z</option>
            <option value="fullName:desc">Name Z–A</option>
            <option value="city:asc">City A–Z</option>
          </select>
          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {error && (
          <div className="banner banner-error">
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadCustomers}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading customers..." />
        ) : customers.length === 0 ? (
          <EmptyState
            title="No matching customers"
            description="Try adjusting your search/filter or add a new customer."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>City</th>
                    {canManageBulk && <th>Added By</th>}
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <code>{c.customerCode}</code>
                      </td>
                      <td>
                        <Link to={`/customers/${c._id}`} className="entity-cell" style={{ color: 'var(--text)' }}>
                          <UserAvatar name={c.fullName} size="sm" />
                          <div>
                            <strong>{c.fullName}</strong>
                            {c.company && <div className="muted" style={{ fontSize: '0.78rem' }}>{c.company}</div>}
                          </div>
                        </Link>
                      </td>
                      <td>
                        <div>{c.email}</div>
                        <div className="muted" style={{ fontSize: '0.78rem' }}>{c.phone}</div>
                      </td>
                      <td>{c.city}</td>
                      {canManageBulk && (
                        <td className="muted" style={{ fontSize: '0.78rem' }}>
                          {c.createdBy?.name || '—'}
                        </td>
                      )}
                      <td>
                        <StatusBadge value={c.status} />
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/customers/${c._id}`} className="btn btn-secondary btn-sm" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link to={`/customers/${c._id}/edit`} className="btn btn-secondary btn-sm" title="Edit">
                            <Edit2 size={13} />
                          </Link>
                          {canManageBulk && c.status !== 'archived' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              title="Archive"
                              onClick={() => setArchiveTarget(c)}
                            >
                              <Archive size={13} />
                            </button>
                          )}
                          {canManageBulk && c.status === 'archived' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                title="Restore customer"
                                onClick={() => handleRestore(c)}
                              >
                                <RotateCcw size={13} />
                              </button>
                              {user?.role === 'admin' && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  title="Permanently delete"
                                  onClick={() => setDeleteTarget(c)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </>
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

      <ImportCsvModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={loadCustomers}
      />

      <ImportLogsModal open={logsOpen} onClose={() => setLogsOpen(false)} />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive Customer?"
        message={`Archive ${archiveTarget?.fullName} (${archiveTarget?.customerCode})? Records and notes remain preserved and can be restored anytime.`}
        confirmText="Archive"
        busy={busyArchive}
        onConfirm={handleConfirmArchive}
        onCancel={() => setArchiveTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Permanently Delete Customer?"
        message={`Permanently delete ${deleteTarget?.fullName} (${deleteTarget?.customerCode}) along with all notes, follow-ups, and profile photo? This CANNOT be undone.`}
        confirmText="Delete Forever"
        busy={busyArchive}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
