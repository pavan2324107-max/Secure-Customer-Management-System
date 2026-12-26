import { useEffect, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Modal } from './Modal';
import { customerApi, userApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

const TEMPLATE_CSV =
  'fullName,email,phone,company,city,address,status\n' +
  'Aarav Mehta,aarav.mehta@example.in,+919848011201,NovaTech,Hyderabad,"HITEC City, Madhapur",active\n';

export default function ImportCsvModal({ open, onClose, onImported }) {
  const { showToast } = useToast();
  const [file, setFile] = useState(null);
  const [assignedTo, setAssignedTo] = useState('');
  const [users, setUsers] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    userApi
      .list({ isActive: 'true', limit: 100 })
      .then((res) => {
        if (active) setUsers(res.data?.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  function handleDownloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scms_customers_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError('Please choose a .csv file to upload');
      return;
    }
    setUploading(true);
    setError('');
    setResult(null);
    try {
      const res = await customerApi.importCsv(file, assignedTo);
      setResult(res.data?.data);
      showToast('CSV import processed', 'success');
      if (onImported) onImported();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to import CSV'));
    } finally {
      setUploading(false);
    }
  }

  function handleClose() {
    setFile(null);
    setAssignedTo('');
    setResult(null);
    setError('');
    onClose();
  }

  return (
    <Modal open={open} title="Import Customers (CSV Stream)" onClose={handleClose}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
          Headers: <code>fullName,email,phone,company,city,address,status</code>
        </p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadTemplate}>
          <Download size={13} /> Template
        </button>
      </div>

      {error && <div className="banner banner-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="csvFile">CSV File (max 5 MB)</label>
          <input
            id="csvFile"
            type="file"
            accept=".csv,text/csv"
            className="input"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        <div className="field">
          <label htmlFor="csvAssignee">Assign Imported Customers To (optional)</label>
          <select
            id="csvAssignee"
            className="select"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
          >
            <option value="">Myself (default)</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>

        <div className="actions-row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Close
          </button>
          <button type="submit" className="btn btn-primary" disabled={uploading}>
            <Upload size={15} />
            {uploading ? 'Streaming...' : 'Import CSV'}
          </button>
        </div>
      </form>

      {result && (
        <div style={{ marginTop: '1rem' }}>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
            <div className="card">
              <div className="stat-label">Imported</div>
              <div className="stat-value" style={{ fontSize: '1.35rem', color: '#166534' }}>
                {result.successCount}
              </div>
            </div>
            <div className="card">
              <div className="stat-label">Duplicates / Failed</div>
              <div className="stat-value" style={{ fontSize: '1.35rem', color: '#991b1b' }}>
                {result.duplicateCount} / {result.failedCount}
              </div>
            </div>
          </div>
          {result.errors?.length > 0 && (
            <div className="table-wrap" style={{ maxHeight: 180, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Field</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {result.errors.map((err, i) => (
                    <tr key={`${err.rowNumber}-${i}`}>
                      <td>{err.rowNumber}</td>
                      <td>{err.field}</td>
                      <td className="cell-wrap">{err.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
