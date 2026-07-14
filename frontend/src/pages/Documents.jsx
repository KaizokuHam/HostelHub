import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  const fetchDocuments = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (filterType !== 'all') params.set('type', filterType);

    api.get(`/documents?${params}`)
      .then((res) => {
        setDocuments(res);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDocuments();
  }, [search, filterType]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  };

  const getDocumentIcon = (fileName) => {
    if (!fileName) return '📄';
    const ext = fileName.split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png'].includes(ext)) return '🖼️';
    if (ext === 'pdf') return '📑';
    return '📄';
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Document Manager</h1>
          <p className="page-header-subtitle">Centralized repository for all student documents</p>
        </div>
      </div>

      <div className="filters-bar">
        <div style={{ display: 'flex', gap: '1rem', flex: 1, maxWidth: '600px' }}>
          <div className="search-input" style={{ flex: 1 }}>
            <input
              className="form-control"
              type="text"
              placeholder="Search by student name or document type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: '180px' }}
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">All Types</option>
            <option value="Aadhaar Card">Aadhaar Card</option>
            <option value="ID Proof">ID Proof</option>
            <option value="Address Proof">Address Proof</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading documents..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon="📂"
          title={search || filterType !== 'all' ? 'No documents found' : 'No documents uploaded yet'}
          message={search || filterType !== 'all' ? 'Try adjusting your filters.' : 'Upload documents from the student profile.'}
        />
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Student</th>
                  <th>Type</th>
                  <th>Uploaded On</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ fontSize: '1.5rem' }}>{getDocumentIcon(doc.fileName)}</div>
                        <div style={{ fontWeight: '500', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {doc.documentType}
                        </div>
                      </div>
                    </td>
                    <td>
                      {doc.student ? (
                        <div>
                          <div style={{ fontWeight: '600' }}>
                            <Link to={`/students/${doc.student.id}/edit`} style={{ color: 'var(--text)', textDecoration: 'none' }} className="hover-link">
                              {doc.student.name}
                            </Link>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {doc.student.room ? `Room ${doc.student.room.roomNumber}` : '—'}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Unknown</span>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-info">{doc.documentType}</span>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{formatDate(doc.uploadedAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <a
                          href={`http://localhost:5000/uploads/documents/${doc.fileName}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-icon"
                          title="View Document"
                        >
                          👁️
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
