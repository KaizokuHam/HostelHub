import { useState, useEffect } from 'react';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Diagnostics() {
  const [data, setData] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDiagnostics = async () => {
    setLoading(true);
    setError('');
    try {
      const [diagRes, auditRes] = await Promise.all([
        api.get('/diagnostics'),
        api.get('/diagnostics/audit')
      ]);
      setData(diagRes);
      if (auditRes) setAuditLogs(auditRes);
    } catch (err) {
      setError(err.message || 'Failed to load diagnostics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  if (loading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-600 rounded">
        <p className="font-medium">Error loading diagnostics</p>
        <p className="text-sm">{error}</p>
        <button onClick={fetchDiagnostics} className="mt-2 px-3 py-1 bg-red-100 rounded text-red-800 hover:bg-red-200">Retry</button>
      </div>
    );
  }

  if (!data) return null;

  const { dbStats, systemStats, processStats, storageStats, timestamp } = data;

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">System Diagnostics</h1>
        <button onClick={fetchDiagnostics} className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">Refresh Data</button>
      </div>

      <p className="text-sm text-gray-500">Last updated: {new Date(timestamp).toLocaleString()}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Database Stats */}
        <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">Database Stats</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Admins</dt><dd className="font-medium">{dbStats.admins}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Students</dt><dd className="font-medium">{dbStats.students}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Rooms</dt><dd className="font-medium">{dbStats.rooms}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Beds</dt><dd className="font-medium">{dbStats.beds}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Fee Records</dt><dd className="font-medium">{dbStats.feeRecords}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Documents</dt><dd className="font-medium">{dbStats.documents}</dd></div>
          </dl>
        </div>

        {/* System Stats */}
        <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">System Stats (Server)</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Platform</dt><dd className="font-medium">{systemStats.platform} ({systemStats.arch})</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">CPUs</dt><dd className="font-medium">{systemStats.cpus}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Total Memory</dt><dd className="font-medium">{systemStats.totalMemory}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Free Memory</dt><dd className="font-medium">{systemStats.freeMemory}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">System Uptime</dt><dd className="font-medium">{Math.floor(systemStats.uptime / 3600)}h {Math.floor((systemStats.uptime % 3600) / 60)}m</dd></div>
          </dl>
        </div>

        {/* Process Stats */}
        <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">Process Stats</h2>
          <dl className="space-y-2 text-sm break-all">
            <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">PID</dt><dd className="font-medium">{processStats.pid}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">Node Version</dt><dd className="font-medium">{processStats.nodeVersion}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">Heap Used</dt><dd className="font-medium">{(processStats.memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">RSS</dt><dd className="font-medium">{(processStats.memoryUsage.rss / 1024 / 1024).toFixed(2)} MB</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">Process Uptime</dt><dd className="font-medium">{Math.floor(processStats.uptime / 3600)}h {Math.floor((processStats.uptime % 3600) / 60)}m</dd></div>
          </dl>
        </div>
        {/* Storage Stats */}
        {storageStats && (
          <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">Storage Stats</h2>
            <dl className="space-y-2 text-sm break-all">
              <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">Backups Folder</dt><dd className="font-medium">{formatSize(storageStats.backupsSize)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">Uploads Folder</dt><dd className="font-medium">{formatSize(storageStats.uploadsSize)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-gray-500 whitespace-nowrap">Logs Folder</dt><dd className="font-medium">{formatSize(storageStats.logsSize)}</dd></div>
            </dl>
          </div>
        )}
      </div>
      
      {/* Raw Process Environment/Cwd for debug */}
      <div className="bg-white p-6 rounded-lg shadow border border-gray-100">
         <h2 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">Environment</h2>
         <p className="text-sm text-gray-600 font-mono bg-gray-50 p-2 rounded border">
           CWD: {processStats.cwd}
         </p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Recent Audit Logs</h2>
        </div>
        <div className="table-container">
          <table className="table" style={{ fontSize: '0.9rem' }}>
            <thead>
              <tr>
                <th>Time</th>
                <th>Admin</th>
                <th>Action</th>
                <th>Affected Record</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map(log => (
                <tr key={log.id}>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleString()}</td>
                  <td style={{ fontWeight: 500 }}>{log.adminName || 'System'}</td>
                  <td><span className={`badge badge-${log.action.includes('CREATE') ? 'success' : log.action.includes('DELETE') ? 'danger' : 'info'}`}>{log.action}</span></td>
                  <td>{log.affectedRecord || '—'}</td>
                  <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.details}>
                    {log.details || '—'}
                  </td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No audit logs found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
