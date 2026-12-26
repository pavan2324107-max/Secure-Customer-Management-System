import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { customerApi, userApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/UiPrimitives';

export default function CustomerFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const canAssign = user?.role === 'admin' || user?.role === 'manager';

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    company: '',
    city: '',
    address: '',
    status: 'active',
    assignedTo: '',
  });
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!canAssign) return;
    userApi
      .list({ isActive: 'true', limit: 100 })
      .then((res) => setAssignees(res.data?.data || []))
      .catch(() => {});
  }, [canAssign]);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    customerApi
      .get(id)
      .then((res) => {
        if (!active) return;
        const c = res.data?.data;
        setForm({
          fullName: c.fullName || '',
          email: c.email || '',
          phone: c.phone || '',
          company: c.company || '',
          city: c.city || '',
          address: c.address || '',
          status: c.status || 'active',
          assignedTo: c.assignedTo?._id || c.assignedTo || '',
        });
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load customer'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const payload = { ...form };
    if (!canAssign || !payload.assignedTo) delete payload.assignedTo;
    try {
      if (isEdit) {
        await customerApi.update(id, payload);
        showToast('Customer updated successfully', 'success');
        navigate(`/customers/${id}`);
      } else {
        const res = await customerApi.create(payload);
        showToast('Customer created successfully', 'success');
        navigate(`/customers/${res.data?.data?._id}`);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save customer'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit Customer' : 'Add Customer'}</h1>
          <p>{isEdit ? 'Update customer profile information.' : 'Create a new CRM customer record.'}</p>
        </div>
        <Link to={isEdit ? `/customers/${id}` : '/customers'} className="btn btn-secondary">
          <ArrowLeft size={16} /> Back
        </Link>
      </div>

      <div className="card">
        {error && <div className="banner banner-error">{error}</div>}
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="fullName">Full Name *</label>
            <input
              id="fullName"
              required
              className="input"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="email">Email *</label>
            <input
              id="email"
              type="email"
              required
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="phone">Phone *</label>
            <input
              id="phone"
              required
              className="input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="company">Company</label>
            <input
              id="company"
              className="input"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="city">City *</label>
            <input
              id="city"
              required
              className="input"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              className="select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              {isEdit && <option value="archived">Archived</option>}
            </select>
          </div>
          {canAssign && (
            <div className="field">
              <label htmlFor="assignedTo">Assign To (Owner)</label>
              <select
                id="assignedTo"
                className="select"
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              >
                <option value="">Default (Myself)</option>
                {assignees.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="field field-full">
            <label htmlFor="address">Address</label>
            <textarea
              id="address"
              className="textarea"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="field-full actions-row" style={{ justifyContent: 'flex-end' }}>
            <Link to={isEdit ? `/customers/${id}` : '/customers'} className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Save size={16} />
              {busy ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
