import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';

export default function PastStudents() {
  const [students, setStudents] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteStudent, setDeleteStudent] = useState(null);

  const fetchStudents = useCallback((page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({
      active: 'false',
      page: page.toString(),
      limit: '15',
      sortBy: 'id',
      sortOrder: 'desc',
    });

    if (search.trim()) {
      params.set('search', search.trim());
    }

    api.get(`/students?${params}`)
      .then((data) => {
        setStudents(data.students);
        setPagination(data.pagination);
        setSelectedIds([]);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(students.map(s => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to PERMANENTLY delete ${selectedIds.length} student(s)? This CANNOT be undone.`)) return;
    try {
      const res = await api.post('/students/bulk-delete', { studentIds: selectedIds });
      toast.success(res.message);
      fetchStudents(pagination.page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePermanentDelete = async () => {
    try {
      const res = await api.delete(`/students/${deleteStudent.id}/permanent`);
      toast.success(res.message);
      setDeleteStudent(null);
      fetchStudents(pagination.page);
    } catch (err) {
      toast.error(err.message);
    }
  };


  const handleExport = () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    api.download(`/export/past-students?${params}`, 'Past_Students.xlsx')
      .catch(err => toast.error('Export failed: ' + err.message));
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Past Students</h1>
          <p className="page-header-subtitle">{pagination.total} record{pagination.total !== 1 ? 's' : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} className="btn btn-secondary" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>
              Bulk Delete ({selectedIds.length})
            </button>
          )}
          <button onClick={handleExport} className="btn btn-secondary">
            ⬇️ Export Excel
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="filters-bar">
        <div style={{ display: 'flex', gap: '1rem', flex: 1, maxWidth: '400px' }}>
          <div className="search-input" style={{ flex: 1 }}>
            <input
              className="form-control"
              type="text"
              placeholder="Search by name or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading past students..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon="📁"
          title={search ? 'No results found' : 'No past students'}
          message={search ? 'Try a different search term.' : 'Students who leave the hostel will appear here.'}
        />
      ) : (
        <>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>
                      <input 
                        type="checkbox" 
                        checked={students.length > 0 && selectedIds.length === students.length} 
                        onChange={toggleSelectAll} 
                      />
                    </th>
                    <th>S.No.</th>
                    <th>Name</th>
                    <th>Previous Room</th>
                    <th>Previous Bed</th>
                    <th>Leaving Date</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => (
                    <tr key={student.id} className={selectedIds.includes(student.id) ? 'selected-row' : ''}>
                      <td>
                        <input 
                          type="checkbox" 
                          checked={selectedIds.includes(student.id)} 
                          onChange={() => toggleSelect(student.id)} 
                        />
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{(pagination.page - 1) * pagination.limit + index + 1}</td>
                      <td style={{ fontWeight: '500' }}>{student.name}</td>
                      <td>
                        {student.previousRoomNumber ? (
                          <span className="badge badge-warning">Room {student.previousRoomNumber}</span>
                        ) : '—'}
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{student.previousBedId || '—'}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{formatDate(student.leavingDate)}</td>
                      <td>
                        <span style={{ color: 'var(--text-muted)' }}>{student.description || '—'}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-ghost btn-icon"
                            style={{ color: 'var(--danger)' }}
                            title="Permanently Delete"
                            onClick={() => setDeleteStudent(student)}
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={fetchStudents}
          />
        </>
      )}

      {/* Permanent Delete Confirmation */}
      {deleteStudent && (
        <ConfirmDialog
          title="Permanently Delete?"
          message={`This will permanently remove ${deleteStudent.name}'s record including their photo and documents. This action CANNOT be undone.`}
          confirmLabel="Permanently Delete"
          onConfirm={handlePermanentDelete}
          onCancel={() => setDeleteStudent(null)}
        />
      )}
    </div>
  );
}
