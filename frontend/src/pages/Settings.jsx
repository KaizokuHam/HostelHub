import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Settings() {
  const [settings, setSettings] = useState({
    hostelName: '',
    ownerName: '',
    address: '',
    phone: '',
    email: '',
    receiptPrefix: 'REC',
    currency: 'INR',
    backupPath: '',
    uploadPath: ''
  });
  const [license, setLicense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetForm, setResetForm] = useState({
    password: '',
    confirmText: '',
    backupBeforeReset: true,
  });
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/settings'),
      api.get('/settings/license')
    ]).then(([resSettings, resLicense]) => {
      if (resSettings) setSettings(resSettings);
      if (resLicense) setLicense(resLicense);
    }).catch(err => {
      toast.error('Failed to load settings');
    }).finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/settings', settings);
      setSettings(res);
      toast.success('Settings saved successfully');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleFactoryReset = async () => {
    if (resetForm.confirmText !== 'RESET') {
      return toast.error('Please type RESET to confirm');
    }
    if (!resetForm.password) {
      return toast.error('Password is required');
    }
    setResetting(true);
    try {
      const res = await api.post('/settings/factory-reset', {
        password: resetForm.password,
        confirmResetText: resetForm.confirmText,
        backupBeforeReset: resetForm.backupBeforeReset,
      });
      toast.success(res.message || 'Factory reset successful');
      localStorage.removeItem('hostel_token');
      if (window.electron && typeof window.electron.relaunch === 'function') {
        window.electron.relaunch();
      } else {
        window.location.href = '/#/setup';
        window.location.reload();
      }
    } catch (err) {
      console.error('Factory reset error:', err);
      toast.error(err.message || err.error || 'Failed to perform factory reset');
    } finally {
      setResetting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Hostel Settings</h1>
          <p className="page-header-subtitle">Configure application settings and receipt templates.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <form onSubmit={handleSave}>
          <div className="form-section-title" style={{ marginTop: 0 }}>General Details</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Hostel Name</label>
              <input type="text" className="form-control" name="hostelName" value={settings.hostelName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Owner / Admin Name</label>
              <input type="text" className="form-control" name="ownerName" value={settings.ownerName} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label>Address</label>
            <textarea className="form-control" name="address" value={settings.address} onChange={handleChange} rows={2}></textarea>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
            <div className="form-group">
              <label>Phone</label>
              <input type="text" className="form-control" name="phone" value={settings.phone} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" className="form-control" name="email" value={settings.email} onChange={handleChange} />
            </div>
          </div>

          <div className="form-section-title" style={{ marginTop: '2rem' }}>Financial Settings</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Receipt Prefix</label>
              <input type="text" className="form-control" name="receiptPrefix" value={settings.receiptPrefix} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Currency</label>
              <input type="text" className="form-control" name="currency" value={settings.currency} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Financial Year</label>
              <input type="text" className="form-control" name="financialYear" value={settings.financialYear} onChange={handleChange} />
            </div>
          </div>

          <div className="form-section-title" style={{ marginTop: '2rem' }}>System Folders</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Backup Path</label>
              <input type="text" className="form-control" name="backupPath" value={settings.backupPath || ''} onChange={handleChange} placeholder="e.g. C:\backups" />
            </div>
            <div className="form-group">
              <label>Upload Path</label>
              <input type="text" className="form-control" name="uploadPath" value={settings.uploadPath || ''} onChange={handleChange} placeholder="e.g. C:\uploads" />
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: '2rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '2rem auto' }}>
        <div className="form-section-title" style={{ marginTop: 0 }}>License Information</div>
        {license ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <p className="text-muted" style={{ margin: '0 0 4px 0', fontSize: '0.9rem' }}>Status</p>
              <span className={`badge ${license.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>{license.status}</span>
            </div>
            <div>
              <p className="text-muted" style={{ margin: '0 0 4px 0', fontSize: '0.9rem' }}>Version</p>
              <strong>{license.version}</strong>
            </div>
            {license.licenseKey && (
              <>
                <div>
                  <p className="text-muted" style={{ margin: '0 0 4px 0', fontSize: '0.9rem' }}>Customer Name</p>
                  <strong>{license.customerName || 'N/A'}</strong>
                </div>
                <div>
                  <p className="text-muted" style={{ margin: '0 0 4px 0', fontSize: '0.9rem' }}>License Key</p>
                  <code style={{ background: 'var(--bg-secondary)', padding: '2px 4px', borderRadius: '4px' }}>{license.licenseKey}</code>
                </div>
              </>
            )}
          </div>
        ) : (
          <p className="text-muted">No license information available.</p>
        )}
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '2rem auto', border: '1px solid var(--danger)' }}>
        <div className="form-section-title" style={{ marginTop: 0, color: 'var(--danger)' }}>Danger Zone</div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Performing a factory reset will permanently delete all students, rooms, beds, transactions, monthly fees, documents, audit logs, configurations, and user accounts.
        </p>
        <button type="button" className="btn btn-danger" onClick={() => setShowResetModal(true)}>
          Factory Reset
        </button>
      </div>

      {showResetModal && (
        <div className="modal-overlay" style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex',
          justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '2rem' }}>
            <h2 style={{ color: 'var(--danger)', marginTop: 0 }}>⚠️ Factory Reset</h2>
            <p style={{ fontSize: '0.95rem', lineHeight: '1.5', margin: '1rem 0' }}>
              Are you sure you want to perform a factory reset? This will <strong>permanently delete all data</strong> and restart the application into first-time setup mode. This action cannot be undone.
            </p>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>To confirm, type <strong>RESET</strong> in the box below:</label>
              <input
                type="text"
                className="form-control"
                placeholder="RESET"
                value={resetForm.confirmText}
                onChange={(e) => setResetForm(prev => ({ ...prev, confirmText: e.target.value }))}
                disabled={resetting}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Enter Owner Password:</label>
              <input
                type="password"
                className="form-control"
                placeholder="Owner Password"
                value={resetForm.password}
                onChange={(e) => setResetForm(prev => ({ ...prev, password: e.target.value }))}
                disabled={resetting}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="checkbox"
                id="backupBeforeReset"
                checked={resetForm.backupBeforeReset}
                onChange={(e) => setResetForm(prev => ({ ...prev, backupBeforeReset: e.target.checked }))}
                disabled={resetting}
              />
              <label htmlFor="backupBeforeReset" style={{ margin: 0, cursor: 'pointer' }}>Create a database backup before resetting</label>
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setShowResetModal(false);
                  setResetForm({ password: '', confirmText: '', backupBeforeReset: true });
                }}
                disabled={resetting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleFactoryReset}
                disabled={resetting || resetForm.confirmText !== 'RESET' || !resetForm.password}
              >
                {resetting ? 'Resetting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
