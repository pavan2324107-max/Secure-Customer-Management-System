import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, Edit2, Plus } from 'lucide-react';
import { customerApi, followUpApi, noteApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingSpinner, StatusBadge } from '../components/UiPrimitives';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [customer, setCustomer] = useState(null);
  const [notes, setNotes] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [tab, setTab] = useState('notes');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [photoVersion, setPhotoVersion] = useState(0);
  const [photoSrc, setPhotoSrc] = useState('');

  const [noteContent, setNoteContent] = useState('');
  const [followUpForm, setFollowUpForm] = useState({
    title: '',
    description: '',
    scheduledAt: '',
    priority: 'medium',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, nRes, fRes] = await Promise.all([
        customerApi.get(id),
        noteApi.list(id),
        followUpApi.list({ customerId: id }),
      ]);
      setCustomer(cRes.data?.data);
      setNotes(nRes.data?.data || []);
      setFollowUps(fRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load customer details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Fetch protected photo via Axios so Authorization Bearer token is included
  useEffect(() => {
    if (!customer?.profilePhoto) {
      setPhotoSrc('');
      return undefined;
    }
    let objectUrl = '';
    let active = true;
    customerApi
      .photoBlob(id)
      .then((res) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setPhotoSrc(objectUrl);
      })
      .catch(() => {
        if (active) setPhotoSrc('');
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, customer?.profilePhoto, photoVersion]);

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await customerApi.uploadPhoto(id, file);
      showToast('Profile photo updated', 'success');
      setPhotoVersion((v) => v + 1);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Photo upload failed'), 'error');
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      await noteApi.create(id, { content: noteContent });
      setNoteContent('');
      showToast('Note added', 'success');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add note'), 'error');
    }
  }

  async function handleAddFollowUp(e) {
    e.preventDefault();
    try {
      await followUpApi.createForCustomer(id, followUpForm);
      setFollowUpForm({ title: '', description: '', scheduledAt: '', priority: 'medium' });
      showToast('Follow-up scheduled', 'success');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to schedule follow-up'), 'error');
    }
  }

  async function handleMarkDone(fid) {
    try {
      await followUpApi.update(fid, { status: 'completed' });
      showToast('Follow-up marked completed', 'success');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update follow-up'), 'error');
    }
  }

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="banner banner-error">{error}</div>;
  if (!customer) return null;

  const initials = (customer.fullName || 'C')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{customer.fullName}</h1>
          <p>
            <code>{customer.customerCode}</code> • <StatusBadge value={customer.status} />
          </p>
        </div>
        <div className="actions-row">
          <Link to="/customers" className="btn btn-secondary">
            <ArrowLeft size={16} /> Back
          </Link>
          <Link to={`/customers/${id}/edit`} className="btn btn-primary">
            <Edit2 size={16} /> Edit
          </Link>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
          <div>
            <div className="avatar-lg">
              {photoSrc ? (
                <img src={photoSrc} alt={customer.fullName} />
              ) : (
                initials
              )}
            </div>
            <label className="btn btn-secondary btn-sm" style={{ marginTop: '0.5rem', cursor: 'pointer' }}>
              <Camera size={14} /> Upload
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhotoUpload} />
            </label>
          </div>

          <div className="form-grid" style={{ flex: 1, minWidth: 260 }}>
            <div>
              <div className="stat-label">Email</div>
              <div>{customer.email}</div>
            </div>
            <div>
              <div className="stat-label">Phone</div>
              <div>{customer.phone}</div>
            </div>
            <div>
              <div className="stat-label">Company</div>
              <div>{customer.company || '—'}</div>
            </div>
            <div>
              <div className="stat-label">City</div>
              <div>{customer.city}</div>
            </div>
            <div className="field-full">
              <div className="stat-label">Address</div>
              <div>{customer.address || '—'}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <button type="button" className={`tab-btn ${tab === 'notes' ? 'active' : ''}`} onClick={() => setTab('notes')}>
            Notes ({notes.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'followups' ? 'active' : ''}`}
            onClick={() => setTab('followups')}
          >
            Follow-ups ({followUps.length})
          </button>
        </div>

        {tab === 'notes' ? (
          <>
            <form onSubmit={handleAddNote} style={{ marginBottom: '1rem' }}>
              <div className="field">
                <label htmlFor="note">Add Note</label>
                <textarea
                  id="note"
                  className="textarea"
                  placeholder="Record meeting summary, requirements, or call outcome..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={14} /> Save Note
              </button>
            </form>

            {notes.length === 0 ? (
              <EmptyState title="No notes yet" description="Add the first interaction note above." />
            ) : (
              notes.map((n) => (
                <div key={n._id} className="note-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <strong>{n.authorId?.name || 'User'}</strong>
                    <span className="muted">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <div>{n.content}</div>
                </div>
              ))
            )}
          </>
        ) : (
          <>
            <form onSubmit={handleAddFollowUp} className="form-grid" style={{ marginBottom: '1rem' }}>
              <div className="field">
                <label>Title *</label>
                <input
                  required
                  className="input"
                  value={followUpForm.title}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, title: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Scheduled Date &amp; Time *</label>
                <input
                  type="datetime-local"
                  required
                  className="input"
                  value={followUpForm.scheduledAt}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, scheduledAt: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Priority</label>
                <select
                  className="select"
                  value={followUpForm.priority}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, priority: e.target.value })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="field">
                <label>Description</label>
                <input
                  className="input"
                  value={followUpForm.description}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, description: e.target.value })}
                />
              </div>
              <div className="field-full">
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Schedule Follow-up
                </button>
              </div>
            </form>

            {followUps.length === 0 ? (
              <EmptyState title="No follow-ups scheduled" />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Scheduled</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followUps.map((f) => (
                      <tr key={f._id}>
                        <td>{f.title}</td>
                        <td>{new Date(f.scheduledAt).toLocaleString()}</td>
                        <td>
                          <StatusBadge value={f.priority} />
                        </td>
                        <td>
                          <StatusBadge value={f.status} />
                        </td>
                        <td>
                          {f.status === 'pending' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleMarkDone(f._id)}
                            >
                              Complete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
