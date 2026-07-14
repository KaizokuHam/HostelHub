import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { API_URL } from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import { generatePDF } from '../utils/pdfExport';

export default function Students() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('name');
  const [assignedFilter, setAssignedFilter] = useState('all'); // 'all', 'assigned', 'unassigned'
  const [sortBy, setSortBy] = useState('newest');
  const [deleteStudent, setDeleteStudent] = useState(null);

  const sortedStudents = useMemo(() => {
    let result = [...students];
    if (sortBy === 'bedAsc') {
      result.sort((a, b) => {
        const bedA = a.bed?.bedId;
        const bedB = b.bed?.bedId;
        if (!bedA && !bedB) return 0;
        if (!bedA) return 1;
        if (!bedB) return -1;
        return bedA.localeCompare(bedB, undefined, { numeric: true, sensitivity: 'base' });
      });
    } else if (sortBy === 'bedDesc') {
      result.sort((a, b) => {
        const bedA = a.bed?.bedId;
        const bedB = b.bed?.bedId;
        if (!bedA && !bedB) return 0;
        if (!bedA) return 1;
        if (!bedB) return -1;
        return bedB.localeCompare(bedA, undefined, { numeric: true, sensitivity: 'base' });
      });
    }
    return result;
  }, [students, sortBy]);
  
  // Excel Import state
  const [importPreview, setImportPreview] = useState(null);
  const [importing, setImporting] = useState(false);

  const fetchStudents = useCallback((page = 1) => {
    setLoading(true);

    const params = new URLSearchParams({
      active: 'true',
      page: page.toString(),
      limit: '15',
      sortBy,
    });

    if (assignedFilter === 'assigned') params.set('assigned', 'true');
    if (assignedFilter === 'unassigned') params.set('assigned', 'false');

    if (search.trim()) {
      if (filterType === 'room') {
        params.set('room', search.trim());
      } else {
        params.set('search', search.trim());
      }
    }

    api.get(`/students?${params}`)
      .then((data) => {
        setStudents(data.students);
        setPagination(data.pagination);
        setSelectedIds([]); // clear selection on new fetch
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [search, filterType, assignedFilter, sortBy]);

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

  const handleBulkCheckout = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to checkout (archive) ${selectedIds.length} student(s)?`)) return;
    try {
      const res = await api.post('/students/bulk-checkout', { studentIds: selectedIds });
      toast.success(res.message);
      fetchStudents(pagination.page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to PERMANENTLY delete ${selectedIds.length} student(s)?`)) return;
    try {
      const res = await api.post('/students/bulk-delete', { studentIds: selectedIds });
      toast.success(res.message);
      fetchStudents(pagination.page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleBulkFeeGeneration = async () => {
    if (selectedIds.length === 0) return;
    const currentMonth = new Date().toLocaleString('default', { month: 'long' });
    const currentYear = new Date().getFullYear();
    if (!window.confirm(`Generate fees for ${currentMonth} ${currentYear} for ${selectedIds.length} student(s)?`)) return;
    try {
      const res = await api.post('/fees/generate-bulk', { 
        month: currentMonth, 
        year: currentYear,
        studentIds: selectedIds 
      });
      toast.success(res.message);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch(`${API_URL}/students/import-preview`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('hostel_token')}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Preview failed');
      setImportPreview(data.data.rows);
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = ''; // reset file input
  };

  const confirmImport = async () => {
    if (!importPreview) return;
    setImporting(true);
    
    // Only send valid rows
    const validStudents = importPreview.filter(row => row.isValid);
    if (validStudents.length === 0) {
      toast.error('No valid students to import.');
      setImporting(false);
      return;
    }

    try {
      const res = await api.post('/students/bulk-import', { students: validStudents });
      toast.success(res.message);
      setImportPreview(null);
      fetchStudents(1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImporting(false);
    }
  };


  const handleDelete = async () => {
    try {
      const res = await api.delete(`/students/${deleteStudent.id}`);
      toast.success(res.message);
      setDeleteStudent(null);
      fetchStudents(pagination.page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExport = () => {
    const params = new URLSearchParams();
    if (search.trim()) {
      if (filterType === 'room') params.set('room', search.trim());
      else params.set('search', search.trim());
    }
    api.download(`/export/students?${params}`, 'Active_Students.xlsx')
      .catch(err => toast.error('Export failed: ' + err.message));
  };

  const handleExportPDF = () => {
    const columns = [
      { header: 'Name', field: 'name' },
      { header: 'Room', field: 'roomStr' },
      { header: 'Mobile', field: 'mobile' },
      { header: 'Joining Date', field: 'joiningDate' }
    ];
    
    const formattedData = students.map(s => ({
      ...s,
      roomStr: s.room ? `${s.room.roomNumber}-${s.bed?.bedLabel || ''}` : 'Unassigned',
      joiningDate: formatDate(s.joiningDate)
    }));
    
    generatePDF('Active Students List', columns, formattedData, 'Active_Students.pdf');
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
          <h1>Students</h1>
          <p className="page-header-subtitle">
            {pagination.total} active student{pagination.total !== 1 ? 's' : ''}
            {pagination.total > 0 && (
              <span style={{ marginLeft: '1rem', paddingLeft: '1rem', borderLeft: '1px solid var(--border)' }}>
                Last Student Serial Number: {pagination.total}
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {selectedIds.length > 0 && (
            <div className="dropdown" style={{ position: 'relative', display: 'inline-block' }}>
              <select 
                className="btn btn-secondary form-control" 
                style={{ width: 'auto', paddingRight: '2rem', appearance: 'auto' }}
                value=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'archive') handleBulkCheckout();
                  if (val === 'delete') handleBulkDelete();
                  if (val === 'fees') handleBulkFeeGeneration();
                  e.target.value = '';
                }}
              >
                <option value="" disabled>Bulk Actions ({selectedIds.length})</option>
                <option value="archive">Archive (Checkout)</option>
                <option value="delete">Delete Permanently</option>
                <option value="fees">Generate Monthly Fee</option>
              </select>
            </div>
          )}
          <label className="btn btn-secondary" style={{ cursor: 'pointer', margin: 0 }}>
            ⬆️ Import Excel
            <input type="file" accept=".xlsx" onChange={handleImport} style={{ display: 'none' }} />
          </label>
          <button onClick={handleExport} className="btn btn-secondary">
            ⬇️ Excel
          </button>
          <button onClick={handleExportPDF} className="btn btn-secondary">
            ⬇️ PDF
          </button>
          <Link to="/students/new" className="btn btn-primary">
            ➕ Add Student
          </Link>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="filters-bar">
        <div style={{ display: 'flex', gap: '1rem', flex: 1, maxWidth: '600px' }}>
          <div className="search-input" style={{ flex: 1 }}>
            <input
              className="form-control"
              type="text"
              placeholder={`Search by ${filterType}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: '150px' }}
            value={filterType}
            onChange={(e) => { setFilterType(e.target.value); setSearch(''); }}
          >
            <option value="name">By Name</option>
            <option value="mobile">By Mobile</option>
            <option value="room">By Room</option>
          </select>
          <select
            className="form-control"
            style={{ width: '180px' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Recently Added</option>
            <option value="oldest">Oldest Added</option>
            <option value="nameAsc">Student Name (A-Z)</option>
            <option value="nameDesc">Student Name (Z-A)</option>
            <option value="roomAsc">Room Number (Asc)</option>
            <option value="roomDesc">Room Number (Desc)</option>
            <option value="bedAsc">Bed-wise (Ascending)</option>
            <option value="bedDesc">Bed-wise (Descending)</option>
          </select>
        </div>
        
        <div className="filter-tabs">
          <button 
            className={`filter-tab ${assignedFilter === 'all' ? 'active' : ''}`}
            onClick={() => setAssignedFilter('all')}
          >
            All
          </button>
          <button 
            className={`filter-tab ${assignedFilter === 'assigned' ? 'active' : ''}`}
            onClick={() => setAssignedFilter('assigned')}
          >
            Assigned
          </button>
          <button 
            className={`filter-tab ${assignedFilter === 'unassigned' ? 'active' : ''}`}
            onClick={() => setAssignedFilter('unassigned')}
          >
            Unassigned
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading students..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon="👨‍🎓"
          title={search || assignedFilter !== 'all' ? 'No results found' : 'No students yet'}
          message={search || assignedFilter !== 'all' ? 'Try adjusting your filters.' : 'Add your first student to get started.'}
          action={!search && assignedFilter === 'all' && (
            <Link to="/students/new" className="btn btn-primary">
              Add First Student
            </Link>
          )}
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
                    <th>Room</th>
                    <th>Room Rent</th>
                    <th>Bed</th>
                    <th>Contact</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedStudents.map((student, index) => (
                    <tr key={student.id} className={selectedIds.includes(student.id) ? 'selected-row' : ''}>
                      <td>
                        <input 
                          type="checkbox" 
                          checked={selectedIds.includes(student.id)} 
                          onChange={() => toggleSelect(student.id)} 
                        />
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{(pagination.page - 1) * pagination.limit + index + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ 
                            width: '40px', height: '40px', borderRadius: '50%', 
                            backgroundColor: 'var(--surface-light)', display: 'flex', 
                            alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                            border: '1px solid var(--border)'
                          }}>
                            {student.photoPath ? (
                              <img 
                                src={`http://localhost:5000/uploads/photos/${student.photoPath}`} 
                                alt={student.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{student.name.charAt(0)}</span>
                            )}
                          </div>
                          <div>
                            <div style={{ fontWeight: '600' }}>{student.name}</div>
                            {student.course && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{student.course}</div>}
                          </div>
                        </div>
                      </td>
                      <td>
                        {student.room ? (
                          <span className="badge badge-info">Room {student.room.roomNumber}</span>
                        ) : (
                          <span className="badge badge-warning">Not Assigned</span>
                        )}
                      </td>
                      <td>
                        {student.bed?.monthlyCharge ? `₹${student.bed.monthlyCharge.toLocaleString()}` : '—'}
                      </td>
                      <td>
                        {student.bed ? (
                          <span style={{ fontSize: '0.9rem', color: 'var(--text)' }}>Bed {student.bed.bedId}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <div>{student.mobile || '—'}</div>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{formatDate(student.joiningDate)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => navigate(`/students/${student.id}/edit`)}
                          >
                            ✏️
                          </button>
                          <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => setDeleteStudent(student)}
                            style={{ color: 'var(--danger)' }}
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

      {/* Delete Confirmation */}
      {deleteStudent && (
        <ConfirmDialog
          title={`Remove ${deleteStudent.name}?`}
          message="This student will be moved to Past Students. Their bed will become vacant. You can permanently delete them later."
          confirmLabel="Remove Student"
          onConfirm={handleDelete}
          onCancel={() => setDeleteStudent(null)}
        />
      )}

      {/* Import Preview Modal */}
      {importPreview && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '800px', width: '90%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2>Import Preview</h2>
              <button className="btn-icon" onClick={() => setImportPreview(null)}>✕</button>
            </div>
            
            <div className="modal-body" style={{ overflowY: 'auto', flex: 1 }}>
              <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem' }}>
                <div className="stat-card" style={{ flex: 1, padding: '1rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Rows</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{importPreview.length}</div>
                </div>
                <div className="stat-card" style={{ flex: 1, padding: '1rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--success-light)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--success)' }}>Valid (Will Import)</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>{importPreview.filter(r => r.isValid).length}</div>
                </div>
                <div className="stat-card" style={{ flex: 1, padding: '1rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--danger-light)', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--danger)' }}>Invalid (Will Skip)</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--danger)' }}>{importPreview.filter(r => !r.isValid).length}</div>
                </div>
              </div>

              <table className="table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Name</th>
                    <th>Mobile</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {importPreview.map((row, idx) => (
                    <tr key={idx} style={{ opacity: row.isValid ? 1 : 0.6 }}>
                      <td>{row.id}</td>
                      <td>{row.name || <span style={{ color: 'var(--text-muted)' }}>(Empty)</span>}</td>
                      <td>{row.mobile || <span style={{ color: 'var(--text-muted)' }}>(Empty)</span>}</td>
                      <td>
                        {row.isValid ? (
                          <span className="badge badge-success">Valid</span>
                        ) : (
                          <span className="badge badge-danger" title={row.error}>Invalid: {row.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="modal-actions" style={{ padding: '1rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setImportPreview(null)} disabled={importing}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={confirmImport} 
                disabled={importing || importPreview.filter(r => r.isValid).length === 0}
              >
                {importing ? 'Importing...' : `Import ${importPreview.filter(r => r.isValid).length} Students`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
