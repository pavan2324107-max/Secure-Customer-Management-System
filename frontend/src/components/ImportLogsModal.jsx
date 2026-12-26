import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { customerApi } from '../services/crmServices';
import { extractErrorMessage } from '../services/api';
import { EmptyState, LoadingSpinner, StatusBadge } from './UiPrimitives';

export default function ImportLogsModal({ open, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError('');
    customerApi
      .importLogs({ limit: 15 })
      .then((res) => {
        if (active) setLogs(res.data?.data || []);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Failed to load import history'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  return (
    <Modal open={open} title="CSV Import History" onClose={onClose}>
      {error && <div className="banner banner-error">{error}</div>}
      {loading ? (
        <LoadingSpinner label="Loading import logs..." />
      ) : logs.length === 0 ? (
        <EmptyState title="No CSV imports yet" description="Uploaded CSV summaries will appear here." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>File</th>
                <th>Added / Dup / Fail</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l._id}>
                  <td style={{ fontWeight: 600 }}>{l.originalFilename}</td>
                  <td>
                    <span style={{ color: '#15803d', fontWeight: 600 }}>{l.successCount}</span> /{' '}
                    <span style={{ color: '#b45309' }}>{l.duplicateCount}</span> /{' '}
                    <span style={{ color: '#b91c1c' }}>{l.failedCount}</span>
                  </td>
                  <td>
                    <StatusBadge value={l.status} />
                  </td>
                  <td className="muted" style={{ fontSize: '0.78rem' }}>
                    {new Date(l.createdAt).toLocaleString(undefined, {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
