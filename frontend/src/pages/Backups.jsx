import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Backups() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchBackups();
  }, []);

  const fetchBackups = async () => {
    setLoading(true);
    try {
      const res = await api.get('/backup');
      setBackups(res);
    } catch (err) {
      toast.error('Failed to load backups');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    setProcessing(true);
    try {
      const res = await api.post('/backup');
      toast.success(res.message);
      fetchBackups();
    } catch (err) {
      toast.error(err.error || 'Failed to create backup');
    } finally {
      setProcessing(false);
    }
  };

  const handleRestore = async (filename) => {
    if (!window.confirm(`WARNING: This will overwrite your current database with ${filename}. Are you sure?`)) {
      return;
    }
    setProcessing(true);
    try {
      const res = await api.post('/backup/restore', { filename });
      toast.success(res.message);
    } catch (err) {
      toast.error(err.error || 'Failed to restore backup');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (filename) => {
    if (!window.confirm('Delete this backup permanently?')) return;
    try {
      await api.delete(`/backup/${filename}`);
      toast.success('Backup deleted');
      fetchBackups();
    } catch (err) {
      toast.error('Failed to delete backup');
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Database Backups</h1>
          <p className="page-header-subtitle">Manage, create, and restore database backups.</p>
        </div>
        <button onClick={handleCreateBackup} className="btn btn-primary" disabled={processing}>
          {processing ? 'Processing...' : '➕ Create Manual Backup'}
        </button>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner />
        ) : backups.length === 0 ? (
          <div className="empty-state">
            <h3>No backups found</h3>
            <p>Create your first backup to secure your data.</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Filename</th>
                <th>Created At</th>
                <th>Size</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {backups.map(b => (
                <tr key={b.filename}>
                  <td style={{ fontWeight: 500 }}>{b.filename}</td>
                  <td>{new Date(b.createdAt).toLocaleString()}</td>
                  <td>{formatSize(b.size)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-sm btn-secondary" onClick={() => handleRestore(b.filename)} disabled={processing}>
                        Restore
                      </button>
                      <button className="btn btn-sm btn-ghost" onClick={() => handleDelete(b.filename)} style={{ color: 'var(--danger)' }} disabled={processing}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
