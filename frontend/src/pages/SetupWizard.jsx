import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { API_URL, redirectToRoute } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function SetupWizard() {
  const navigate = useNavigate();
  const { checkSetupStatus } = useAuth();
  const [loading, setLoading] = useState(true);
  const [viewState, setViewState] = useState('form'); // 'form' | 'initializing'
  const [testResult, setTestResult] = useState(null); // { success: boolean, message: string }
  const [saveResult, setSaveResult] = useState(null); // { success: boolean, message: string }
  const [errorMessage, setErrorMessage] = useState('');

  // Form Fields
  const [dbData, setDbData] = useState({
    host: 'localhost',
    port: '3306',
    user: 'root',
    password: '',
    database: 'hostel'
  });

  const [ownerData, setOwnerData] = useState({
    fullName: '',
    username: 'admin',
    email: 'admin@hostel.local',
    password: '',
    confirmPassword: ''
  });

  // Stepper State
  const [steps, setSteps] = useState({
    connecting: 'pending', // 'pending' | 'running' | 'success' | 'failed'
    generating: 'pending',
    migrating: 'pending',
    seeding: 'pending',
    completed: 'pending'
  });

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${API_URL}/setup/status`);
      const data = await res.json();
      if (data.success) {
        if (data.dbConnected && data.adminExists) {
          // System is already fully set up, redirect to login
          redirectToRoute('/login');
          return;
        }
        // Pre-populate with existing backend config if available
        if (data.dbConfig) {
          setDbData({
            host: data.dbConfig.host || 'localhost',
            port: data.dbConfig.port || '3306',
            user: data.dbConfig.user || 'root',
            password: data.dbConfig.password || '',
            database: data.dbConfig.database || 'hostel'
          });
        }
      }
    } catch (err) {
      console.error('Failed to get status:', err);
      toast.error('Could not connect to backend service.');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!dbData.host || !dbData.host.trim()) {
      toast.error('MySQL Host is required.');
      return false;
    }
    if (!dbData.port || !dbData.port.trim()) {
      toast.error('MySQL Port is required.');
      return false;
    }
    if (!dbData.database || !dbData.database.trim()) {
      toast.error('Database Name is required.');
      return false;
    }
    if (!dbData.user || !dbData.user.trim()) {
      toast.error('MySQL Username is required.');
      return false;
    }
    return true;
  };

  const validateOwnerForm = () => {
    if (!ownerData.fullName || !ownerData.fullName.trim()) {
      toast.error('Owner Full Name is required.');
      return false;
    }
    if (!ownerData.username || !ownerData.username.trim()) {
      toast.error('Owner Username is required.');
      return false;
    }
    if (!ownerData.email || !ownerData.email.trim()) {
      toast.error('Owner Email is required.');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(ownerData.email.trim())) {
      toast.error('Please enter a valid email address.');
      return false;
    }
    if (!ownerData.password || ownerData.password.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return false;
    }
    if (ownerData.password !== ownerData.confirmPassword) {
      toast.error('Passwords do not match.');
      return false;
    }
    return true;
  };

  const handleTestConnection = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    setTestResult(null);
    setSaveResult(null);
    try {
      const res = await fetch(`${API_URL}/setup/test-connection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbData)
      });
      const data = await res.json();
      if (data.success) {
        setTestResult({ success: true, message: data.message });
      } else {
        setTestResult({ success: false, message: data.message });
      }
    } catch (err) {
      setTestResult({ success: false, message: 'Could not connect to MySQL server. Please verify if the service is running.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    setSaveResult(null);
    setTestResult(null);
    try {
      const res = await fetch(`${API_URL}/setup/save-config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbData)
      });
      const data = await res.json();
      if (data.success) {
        setSaveResult({ success: true, message: '✅ Configuration Saved Successfully!' });
        toast.success('Configuration saved.');
      } else {
        setSaveResult({ success: false, message: `❌ Failed to save configuration: ${data.message}` });
      }
    } catch (err) {
      setSaveResult({ success: false, message: '❌ Error: Failed to communicate with backend.' });
    } finally {
      setLoading(false);
    }
  };

  const handleInitialize = async (e) => {
    e.preventDefault();
    if (!validateForm() || !validateOwnerForm()) return;
    setLoading(true);
    setViewState('initializing');
    setErrorMessage('');
    
    // Reset steps
    setSteps({
      connecting: 'running',
      generating: 'pending',
      migrating: 'pending',
      seeding: 'pending',
      completed: 'pending'
    });

    try {
      const response = await fetch(`${API_URL}/setup/initialize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...dbData,
          ownerName: ownerData.fullName,
          ownerUsername: ownerData.username,
          ownerEmail: ownerData.email,
          ownerPassword: ownerData.password,
          ownerConfirmPassword: ownerData.confirmPassword
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || `Server returned error: ${response.statusText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // Save the partial line for the next chunk
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            
            if (data.step === 'failed') {
              setSteps(prev => {
                // Find whichever step was running and mark it as failed
                const updated = { ...prev };
                Object.keys(updated).forEach(k => {
                  if (updated[k] === 'running') {
                    updated[k] = 'failed';
                  }
                });
                return updated;
              });
              setErrorMessage(data.message || 'Initialization failed.');
              setViewState('initializing');
              setLoading(false);
              return;
            }

            // Update step status
            setSteps(prev => {
              const updated = { ...prev, [data.step]: data.status };
              
              // If previous step succeeded, and we got a new step, automatically set new step to running
              // and make sure prior steps are success
              if (data.status === 'success') {
                if (data.step === 'connecting') updated.generating = 'running';
                if (data.step === 'generating') updated.migrating = 'running';
                if (data.step === 'migrating') updated.seeding = 'running';
                if (data.step === 'seeding') updated.completed = 'running';
              }
              return updated;
            });

            // If setup completes, automatically redirect
            if (data.step === 'completed' && data.status === 'success') {
              toast.success('Database initialization complete!');
              checkSetupStatus().then(() => {
                setTimeout(() => {
                  redirectToRoute('/login');
                }, 1800);
              });
            }

          } catch (jsonErr) {
            console.error('Failed to parse progress line:', line, jsonErr);
          }
        }
      }

    } catch (err) {
      setSteps(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(k => {
          if (updated[k] === 'running') {
            updated[k] = 'failed';
          }
        });
        return updated;
      });
      setErrorMessage(err.message || 'An error occurred during network streaming.');
      setLoading(false);
    }
  };

  const getStepIcon = (status) => {
    switch (status) {
      case 'success':
        return (
          <span style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            backgroundColor: 'var(--success-bg)',
            color: 'var(--success)',
            fontWeight: 'bold',
            fontSize: '0.85rem'
          }}>✓</span>
        );
      case 'failed':
        return (
          <span style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger)',
            fontWeight: 'bold',
            fontSize: '0.85rem'
          }}>✗</span>
        );
      case 'running':
        return (
          <div style={{
            width: '20px',
            height: '20px',
            border: '3px solid var(--border)',
            borderTop: '3px solid var(--primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
        );
      case 'pending':
      default:
        return (
          <div style={{
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            border: '2px dashed var(--text-muted)',
            opacity: 0.6
          }} />
        );
    }
  };

  if (loading && viewState === 'form') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: 'var(--bg)' }}>
        <div style={{ width: '50px', height: '50px', border: '5px solid var(--border)', borderTop: '5px solid var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
        <p style={{ color: 'var(--text-muted)' }}>Checking connection settings...</p>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: 'var(--bg)',
      padding: '2rem',
      backgroundImage: 'radial-gradient(circle at top right, rgba(59, 130, 246, 0.08), transparent), radial-gradient(circle at bottom left, rgba(59, 130, 246, 0.03), transparent)'
    }}>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
        .setup-card {
          max-width: 540px;
          width: 100%;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-md);
          padding: 2.5rem;
          transition: var(--transition);
          position: relative;
          overflow: hidden;
        }
        .setup-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, var(--primary), var(--primary-hover));
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
        .btn-setup {
          padding: 0.75rem 1rem;
          border-radius: var(--radius);
          font-weight: 600;
          font-size: 0.9rem;
          transition: var(--transition);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }
        .btn-test {
          background-color: var(--surface-light);
          color: var(--text);
          border: 1px solid var(--border);
        }
        .btn-test:hover:not(:disabled) {
          background-color: var(--border);
        }
        .btn-save {
          background-color: transparent;
          color: var(--primary);
          border: 1px solid var(--primary);
        }
        .btn-save:hover:not(:disabled) {
          background-color: rgba(59, 130, 246, 0.1);
        }
        .btn-init {
          background-color: var(--primary);
          color: white;
          grid-column: span 2;
        }
        .btn-init:hover:not(:disabled) {
          background-color: var(--primary-hover);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.25);
        }
        .setup-alert {
          border-radius: var(--radius);
          padding: 1rem;
          margin-bottom: 1.5rem;
          font-size: 0.9rem;
          line-height: 1.4;
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
        }
        .alert-success {
          background-color: var(--success-bg);
          color: var(--success);
          border: 1px solid rgba(34, 197, 94, 0.2);
        }
        .alert-error {
          background-color: var(--danger-bg);
          color: var(--danger);
          border: 1px solid rgba(239, 68, 68, 0.2);
        }
        .step-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          border-radius: var(--radius);
          background-color: rgba(255, 255, 255, 0.02);
          border: 1px solid transparent;
          margin-bottom: 0.75rem;
          transition: var(--transition);
        }
        .step-item.running {
          background-color: rgba(59, 130, 246, 0.05);
          border-color: rgba(59, 130, 246, 0.15);
          animation: pulse 2s infinite ease-in-out;
        }
        .step-item.success {
          background-color: rgba(34, 197, 94, 0.02);
        }
        .step-label {
          font-weight: 500;
          font-size: 0.95rem;
        }
        .step-label.pending {
          color: var(--text-muted);
        }
        .step-label.running {
          color: var(--text);
          font-weight: 600;
        }
        .step-label.success {
          color: var(--success);
        }
        .step-label.failed {
          color: var(--danger);
        }
      `}</style>

      <div className="setup-card">
        {viewState === 'form' ? (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.5rem' }}>
                HostelHub Database Setup
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Let's configure your database connection to get started.
              </p>
            </div>

            {testResult && (
              <div className={`setup-alert ${testResult.success ? 'alert-success' : 'alert-error'}`}>
                <span style={{ fontSize: '1.1rem' }}>{testResult.success ? '✅' : '❌'}</span>
                <div>
                  <strong style={{ display: 'block', marginBottom: '0.15rem' }}>
                    {testResult.success ? 'Connection Successful' : 'Connection Failed'}
                  </strong>
                  {testResult.message}
                </div>
              </div>
            )}

            {saveResult && (
              <div className={`setup-alert ${saveResult.success ? 'alert-success' : 'alert-error'}`}>
                <div>{saveResult.message}</div>
              </div>
            )}

            <form>
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                  MySQL Host
                </label>
                <input
                  type="text"
                  className="form-control"
                  style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                  value={dbData.host}
                  onChange={e => setDbData({ ...dbData, host: e.target.value })}
                  placeholder="localhost"
                  required
                />
              </div>

              <div className="form-row" style={{ marginBottom: '1.25rem' }}>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                    MySQL Port
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                    value={dbData.port}
                    onChange={e => setDbData({ ...dbData, port: e.target.value })}
                    placeholder="3306"
                    required
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                    Database Name
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                    value={dbData.database}
                    onChange={e => setDbData({ ...dbData, database: e.target.value })}
                    placeholder="hostel"
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                  MySQL Username
                </label>
                <input
                  type="text"
                  className="form-control"
                  style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                  value={dbData.user}
                  onChange={e => setDbData({ ...dbData, user: e.target.value })}
                  placeholder="root"
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '2rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }}>
                  MySQL Password
                </label>
                <input
                  type="password"
                  className="form-control"
                  style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                  value={dbData.password}
                  onChange={e => setDbData({ ...dbData, password: e.target.value })}
                  placeholder="MySQL User Password"
                />
              </div>

              {/* Owner Account Section */}
              <div style={{ margin: '2rem 0 1.5rem 0', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.5rem' }}>👤 Owner Account Configuration</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                  Create the primary administrator account for this system. Default credentials will be replaced with these values.
                </p>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }} htmlFor="owner-fullname">
                  Owner Full Name
                </label>
                <input
                  id="owner-fullname"
                  type="text"
                  className="form-control"
                  style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                  value={ownerData.fullName}
                  onChange={e => setOwnerData({ ...ownerData, fullName: e.target.value })}
                  placeholder="System Owner"
                  required
                />
              </div>

              <div style={{ marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }} htmlFor="owner-username">
                    Username
                  </label>
                  <input
                    id="owner-username"
                    type="text"
                    className="form-control"
                    style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                    value={ownerData.username}
                    onChange={e => setOwnerData({ ...ownerData, username: e.target.value })}
                    placeholder="admin"
                    required
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }} htmlFor="owner-email">
                    Email Address
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    className="form-control"
                    style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                    value={ownerData.email}
                    onChange={e => setOwnerData({ ...ownerData, email: e.target.value })}
                    placeholder="admin@hostel.local"
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: '2rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }} htmlFor="owner-password">
                    Password
                  </label>
                  <input
                    id="owner-password"
                    type="password"
                    className="form-control"
                    style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                    value={ownerData.password}
                    onChange={e => setOwnerData({ ...ownerData, password: e.target.value })}
                    placeholder="Min 6 characters"
                    required
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text)' }} htmlFor="owner-confirm-password">
                    Confirm Password
                  </label>
                  <input
                    id="owner-confirm-password"
                    type="password"
                    className="form-control"
                    style={{ width: '100%', background: 'var(--surface-light)', border: '1px solid var(--border)', color: 'var(--text)', padding: '0.75rem', borderRadius: 'var(--radius)' }}
                    value={ownerData.confirmPassword}
                    onChange={e => setOwnerData({ ...ownerData, confirmPassword: e.target.value })}
                    placeholder="Repeat password"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <button
                  type="button"
                  className="btn-setup btn-test"
                  onClick={handleTestConnection}
                  disabled={loading}
                >
                  Test Connection
                </button>
                
                <button
                  type="button"
                  className="btn-setup btn-save"
                  onClick={handleSaveConfig}
                  disabled={loading}
                >
                  Save Configuration
                </button>

                <button
                  type="button"
                  className="btn-setup btn-init"
                  onClick={handleInitialize}
                  disabled={loading}
                  style={{ cursor: 'pointer' }}
                >
                  Initialize Database
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text)', marginBottom: '0.5rem' }}>
                Initializing System
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Please wait while we set up your system. Do not close this window.
              </p>
            </div>

            {/* Steps Progress list */}
            <div>
              <div className={`step-item ${steps.connecting}`}>
                {getStepIcon(steps.connecting)}
                <span className={`step-label ${steps.connecting}`}>
                  Connecting & Creating Database
                </span>
              </div>

              <div className={`step-item ${steps.generating}`}>
                {getStepIcon(steps.generating)}
                <span className={`step-label ${steps.generating}`}>
                  Generating Prisma Client
                </span>
              </div>

              <div className={`step-item ${steps.migrating}`}>
                {getStepIcon(steps.migrating)}
                <span className={`step-label ${steps.migrating}`}>
                  Applying Database Schema
                </span>
              </div>

              <div className={`step-item ${steps.seeding}`}>
                {getStepIcon(steps.seeding)}
                <span className={`step-label ${steps.seeding}`}>
                  Seeding Database Default Records
                </span>
              </div>

              <div className={`step-item ${steps.completed}`}>
                {getStepIcon(steps.completed)}
                <span className={`step-label ${steps.completed}`}>
                  Finalizing Setup & Restarting Services
                </span>
              </div>
            </div>

            {/* Error console log */}
            {errorMessage && (
              <div style={{ marginTop: '2rem' }}>
                <div className="setup-alert alert-error" style={{ marginBottom: '1rem' }}>
                  <span style={{ fontSize: '1.1rem' }}>❌</span>
                  <div>
                    <strong>Initialization Failed</strong>
                    <div style={{ marginTop: '0.25rem', fontSize: '0.85rem' }}>{errorMessage}</div>
                  </div>
                </div>

                <div style={{
                  background: '#020617',
                  border: '1px solid #334155',
                  borderRadius: 'var(--radius)',
                  padding: '1rem',
                  fontFamily: 'monospace',
                  fontSize: '0.82rem',
                  color: '#ef4444',
                  overflowX: 'auto',
                  maxHeight: '150px',
                  whiteSpace: 'pre-wrap',
                  marginBottom: '1.5rem'
                }}>
                  {`[ERROR] System setup halted.
Please verify that:
1. MySQL Server is running on port ${dbData.port} at ${dbData.host}.
2. Credentials for user "${dbData.user}" are correct.
3. User has administrative rights to CREATE databases.
4. Database "${dbData.database}" is not locked.

Detailed Logs:
${errorMessage}`}
                </div>

                <button
                  type="button"
                  className="btn-setup btn-test"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setViewState('form');
                    setTestResult(null);
                    setSaveResult(null);
                    setErrorMessage('');
                  }}
                >
                  ← Go Back and Adjust Settings
                </button>
              </div>
            )}

            {steps.completed === 'success' && !errorMessage && (
              <div style={{
                marginTop: '2rem',
                textAlign: 'center',
                padding: '1rem',
                backgroundColor: 'rgba(34, 197, 94, 0.05)',
                border: '1px solid rgba(34, 197, 94, 0.2)',
                borderRadius: 'var(--radius)',
                color: 'var(--success)'
              }}>
                <div style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.25rem' }}>🎉 Setup Completed Successfully!</div>
                <div style={{ fontSize: '0.88rem', opacity: 0.8 }}>Redirecting you to the Login Screen...</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
