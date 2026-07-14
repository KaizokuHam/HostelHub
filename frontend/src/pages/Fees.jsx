import { useState, useEffect, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import PaymentModal from '../components/PaymentModal';

export default function Fees() {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    currentDate.toLocaleString('default', { month: 'long' })
  );
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('none');

  const [editingRow, setEditingRow] = useState(null);
  const [activePaymentFee, setActivePaymentFee] = useState(null);
  const [editForm, setEditForm] = useState({
    fees: 0,
    electricityBill: 0,
    extraBills: 0,
    paymentReceived: 0,
  });

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const years = [2023, 2024, 2025, 2026, 2027];

  // -------------------------------------------------------------------------
  // Fetch fees — GET /api/fees?month=X&year=Y
  // -------------------------------------------------------------------------
  const fetchFees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get(
        `/fees?month=${encodeURIComponent(selectedMonth)}&year=${selectedYear}`
      );
      setFees(Array.isArray(data) ? data : []);

      const lockData = await api.get(
        `/fees/lock?month=${encodeURIComponent(selectedMonth)}&year=${selectedYear}`
      );
      setIsLocked(!!lockData.locked);
    } catch (err) {
      console.error('Fetch fees error:', err);
      toast.error(err.error || err.message || 'Failed to load fees');
      setFees([]);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  // -------------------------------------------------------------------------
  // Sync — adds records for any new students that don't have one yet
  // -------------------------------------------------------------------------
  const handleSync = async () => {
    if (isLocked) {
      toast.error('This month is locked and cannot be synced.');
      return;
    }
    setLoading(true);
    try {
      const data = await api.post('/fees/generate', {
        month: selectedMonth,
        year: selectedYear,
      });
      setFees(Array.isArray(data) ? data : []);
      toast.success('Fee records synced successfully');
    } catch (err) {
      console.error('Generate fees error:', err);
      toast.error(err.error || err.message || 'Failed to sync fees');
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------------------------------------
  // Toggle Month Lock
  // -------------------------------------------------------------------------
  const handleToggleLock = async () => {
    try {
      const newLockState = !isLocked;
      await api.post('/fees/lock', {
        month: selectedMonth,
        year: selectedYear,
        locked: newLockState,
      });
      setIsLocked(newLockState);
      toast.success(newLockState ? 'Month locked successfully' : 'Month unlocked successfully');
    } catch (err) {
      console.error('Toggle lock error:', err);
      toast.error(err.error || err.message || 'Failed to update lock status');
    }
  };

  // -------------------------------------------------------------------------
  // Export
  // -------------------------------------------------------------------------
  const handleExport = () => {
    const params = new URLSearchParams({ month: selectedMonth, year: selectedYear });
    if (search.trim()) params.set('search', search.trim());
    if (filter !== 'all') params.set('filter', filter);
    api
      .download(`/export/fees?${params}`, `Fees_${selectedMonth}_${selectedYear}.xlsx`)
      .catch((err) => toast.error('Export failed: ' + (err.message || 'Unknown error')));
  };

// -------------------------------------------------------------------------
  // Client-side filtering
  // -------------------------------------------------------------------------
  const filteredFees = useMemo(() => {
    let result = fees;
    if (search.trim()) {
      const lower = search.toLowerCase();
      result = result.filter((f) => {
        const name = f.studentName?.toLowerCase() || '';
        const roomNum = f.roomNumber?.toString() || '';
        const bedId = f.bedLabel?.toLowerCase() || f.bedId?.toLowerCase() || '';
        const serial = f.studentSerialNumber?.toString() || '';
        return name.includes(lower) || roomNum.includes(lower) || bedId.includes(lower) || serial.includes(lower);
      });
    }
    if (filter === 'null_due') result = result.filter((f) => (f.dueAmount || 0) <= 0);
    if (filter === 'pending_due') result = result.filter((f) => (f.dueAmount || 0) > 0);
    if (filter === 'assigned') result = result.filter((f) => f.roomNumber != null);
    if (filter === 'unassigned') result = result.filter((f) => f.roomNumber == null);
    if (filter === 'archived') result = result.filter((f) => f.leavingDate != null && f.studentId != null);
    if (filter === 'deleted') result = result.filter((f) => f.studentId == null);

    if (sortBy === 'bedAsc') {
      result = [...result].sort((a, b) => {
        const bedA = a.bedId || '';
        const bedB = b.bedId || '';
        if (!bedA && !bedB) return 0;
        if (!bedA) return 1;
        if (!bedB) return -1;
        return bedA.localeCompare(bedB, undefined, { numeric: true, sensitivity: 'base' });
      });
    } else if (sortBy === 'bedDesc') {
      result = [...result].sort((a, b) => {
        const bedA = a.bedId || '';
        const bedB = b.bedId || '';
        if (!bedA && !bedB) return 0;
        if (!bedA) return 1;
        if (!bedB) return -1;
        return bedB.localeCompare(bedA, undefined, { numeric: true, sensitivity: 'base' });
      });
    }

    return result;
  }, [fees, search, filter, sortBy]);

  // -------------------------------------------------------------------------
  // Summary calculations (safe against NaN)
  // -------------------------------------------------------------------------
  const totalStudents = filteredFees.length;
  const totalFees = filteredFees.reduce((acc, f) => acc + (f.fees || 0), 0);
  const expectedCollection = filteredFees.reduce((acc, f) => acc + (f.totalAmount || 0), 0);
  const receivedCollection = filteredFees.reduce((acc, f) => acc + (f.paymentReceived || 0), 0);
  const dueCollection = filteredFees.reduce((acc, f) => acc + (f.dueAmount || 0), 0);

  // -------------------------------------------------------------------------
  // Edit handlers
  // -------------------------------------------------------------------------
  const handleEditClick = (feeRecord) => {
    if (isLocked) return;
    setEditingRow(feeRecord.id);
    setEditForm({
      fees: feeRecord.fees ?? 0,
      electricityBill: feeRecord.electricityBill ?? 0,
      extraBills: feeRecord.extraBills ?? 0,
      paymentReceived: feeRecord.paymentReceived ?? 0,
    });
  };

  const handleEditSave = async (id) => {
    try {
      const payload = {
        fees: Number(editForm.fees) || 0,
        electricityBill: Number(editForm.electricityBill) || 0,
        extraBills: Number(editForm.extraBills) || 0,
        paymentReceived: Number(editForm.paymentReceived) || 0,
      };
      const updated = await api.patch(`/fees/${id}`, payload);
      setFees((prev) => prev.map((f) => (f.id === id ? updated : f)));
      setEditingRow(null);
      toast.success('Fee record saved');
    } catch (err) {
      console.error('Save fee error:', err);
      toast.error(err.error || err.message || 'Failed to save');
    }
  };

  const handleDeleteStudent = async (studentId, studentName) => {
    if (!window.confirm(`Are you sure you want to remove ${studentName}? This student will be moved to Past Students and their bed will become vacant.`)) {
      return;
    }
    try {
      const res = await api.delete(`/students/${studentId}`);
      toast.success(res.message || 'Student deleted successfully');
      fetchFees();
    } catch (err) {
      console.error('Delete student error:', err);
      toast.error(err.message || 'Failed to delete student');
    }
  };

  const handlePermanentDelete = async (fee) => {
    const studentIdentifier = fee.studentName || `Serial #${fee.studentSerialNumber}`;
    if (!window.confirm("Are you sure you want to permanently delete this student's fee records? This action cannot be undone.")) {
      return;
    }
    try {
      const res = await api.delete(`/fees/deleted-student/${fee.id}`);
      toast.success(res.message || 'Fee records deleted permanently');
      fetchFees();
    } catch (err) {
      console.error('Permanent delete fee error:', err);
      toast.error(err.error || err.message || 'Failed to delete fee records');
    }
  };

  const handleEditCancel = () => {
    setEditingRow(null);
  };

  // -------------------------------------------------------------------------
  // Dynamic totals for the row being edited
  // -------------------------------------------------------------------------
  const editTotal =
    (Number(editForm.fees) || 0) +
    (Number(editForm.electricityBill) || 0) +
    (Number(editForm.extraBills) || 0);

  const editDue = editTotal - (Number(editForm.paymentReceived) || 0);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="animate-in">
      {/* Header */}
      <div className="page-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0 }}>Fees Ledger</h1>
          <select
            className="form-control"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ width: 'auto' }}
          >
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select
            className="form-control"
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            style={{ width: 'auto' }}
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          {isLocked && (
            <span 
              className="badge badge-danger" 
              style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
            >
              🔒 Locked
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={handleExport} className="btn btn-secondary">
            ⬇️ Export Excel
          </button>
          <button onClick={handleToggleLock} className={`btn ${isLocked ? 'btn-danger' : 'btn-secondary'}`}>
            {isLocked ? '🔓 Unlock Month' : '🔒 Lock Month'}
          </button>
          <button onClick={handleSync} className="btn btn-primary" disabled={isLocked}>
            🔄 Sync Ledger
          </button>
        </div>
      </div>

      {/* Sticky Summary Bar */}
      <div
        className="card"
        style={{
          position: 'sticky', top: '70px', zIndex: 10, marginBottom: '1.5rem',
          padding: '1rem', display: 'flex', gap: '2rem', flexWrap: 'wrap',
          backgroundColor: 'var(--surface)',
        }}
      >
        <div>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Students</label>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{totalStudents}</div>
        </div>
        <div>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total Rent</label>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>₹{totalFees.toLocaleString()}</div>
        </div>
        <div>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Expected</label>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--info)' }}>
            ₹{expectedCollection.toLocaleString()}
          </div>
        </div>
        <div>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Received</label>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--success)' }}>
            ₹{receivedCollection.toLocaleString()}
          </div>
        </div>
        <div>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Due</label>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--danger)' }}>
            ₹{dueCollection.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div style={{ display: 'flex', gap: '1rem', flex: 1, maxWidth: '780px' }}>
          <input
            className="form-control"
            type="text"
            placeholder="Search name, room, bed, ID... (Bed-wise (Ascending) sorting available)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1 }}
          />
          <select
            className="form-control"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ width: '180px' }}
          >
            <option value="all">All</option>
            <option value="null_due">Paid / Zero Due</option>
            <option value="pending_due">Pending Due</option>
            <option value="assigned">Assigned to Room</option>
            <option value="unassigned">Not Assigned</option>
            <option value="archived">Archived Students</option>
            <option value="deleted">Deleted Students</option>
          </select>
          <select
            className="form-control"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{ width: '200px' }}
          >
            <option value="none">Sort By</option>
            <option value="bedAsc">Bed-wise (Ascending)</option>
            <option value="bedDesc">Bed-wise (Descending)</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSpinner text={`Loading fees for ${selectedMonth} ${selectedYear}...`} />
      ) : filteredFees.length === 0 ? (
        <div className="card empty-state">
          <h3>No fee records for {selectedMonth} {selectedYear}</h3>
          <p>No eligible students found in the ledger for this month.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-container">
            <table className="table" style={{ fontSize: '0.9rem' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Room / Bed</th>
                  <th>Rent Fee</th>
                  <th>Electricity</th>
                  <th>Extra Bills</th>
                  <th>Total</th>
                  <th>Received</th>
                  <th>Due</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFees.map((fee) => (
                  <tr
                    key={fee.id}
                    style={{
                      backgroundColor: (fee.dueAmount || 0) <= 0 ? 'var(--success-bg, transparent)' : 'transparent',
                    }}
                  >
                    <td style={{ color: 'var(--text-muted)' }}>#{fee.studentSerialNumber || fee.studentId || 'N/A'}</td>
                    <td style={{ fontWeight: 600 }}>
                      {fee.studentName || '—'}
                      {!fee.studentId && (
                        <span className="badge badge-danger" style={{ marginLeft: '0.5rem', fontSize: '0.7rem' }}>Deleted</span>
                      )}
                      {fee.studentId && fee.leavingDate && (
                        <span className="badge badge-secondary" style={{ marginLeft: '0.5rem', fontSize: '0.7rem' }}>Archived</span>
                      )}
                    </td>
                    <td>
                      {fee.roomNumber ? (
                        `R: ${fee.roomNumber} | B: ${fee.bedLabel || fee.bedId || '—'}`
                      ) : (
                        <span className="badge badge-warning">Unassigned</span>
                      )}
                    </td>

                    {editingRow === fee.id ? (
                      <>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            className="form-control"
                            style={{ width: '90px', padding: '0.25rem' }}
                            value={editForm.fees}
                            onChange={(e) => setEditForm({ ...editForm, fees: e.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            className="form-control"
                            style={{ width: '90px', padding: '0.25rem' }}
                            value={editForm.electricityBill}
                            onChange={(e) => setEditForm({ ...editForm, electricityBill: e.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            className="form-control"
                            style={{ width: '90px', padding: '0.25rem' }}
                            value={editForm.extraBills}
                            onChange={(e) => setEditForm({ ...editForm, extraBills: e.target.value })}
                          />
                        </td>
                        <td style={{ fontWeight: 'bold' }}>₹{editTotal.toLocaleString()}</td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            className="form-control"
                            style={{ width: '90px', padding: '0.25rem' }}
                            value={editForm.paymentReceived}
                            onChange={(e) => setEditForm({ ...editForm, paymentReceived: e.target.value })}
                          />
                        </td>
                        <td
                          style={{
                            fontWeight: 'bold',
                            color: editDue > 0 ? 'var(--danger)' : 'var(--success)',
                          }}
                        >
                          ₹{editDue.toLocaleString()}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-primary btn-sm" onClick={() => handleEditSave(fee.id)}>
                              Save
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={handleEditCancel}>
                              Cancel
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>₹{(fee.fees || 0).toLocaleString()}</td>
                        <td>₹{(fee.electricityBill || 0).toLocaleString()}</td>
                        <td>₹{(fee.extraBills || 0).toLocaleString()}</td>
                        <td style={{ fontWeight: 'bold' }}>₹{(fee.totalAmount || 0).toLocaleString()}</td>
                        <td style={{ color: 'var(--success)' }}>₹{(fee.paymentReceived || 0).toLocaleString()}</td>
                        <td
                          style={{
                            fontWeight: 'bold',
                            color: (fee.dueAmount || 0) > 0 ? 'var(--danger)' : 'var(--success)',
                          }}
                        >
                          ₹{(fee.dueAmount || 0).toLocaleString()}
                        </td>
                        <td>
                          {isLocked ? (
                            <span title="This month is locked" style={{ opacity: 0.5, cursor: 'not-allowed' }}>🔒</span>
                          ) : (
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                className="btn btn-ghost btn-icon"
                                onClick={() => setActivePaymentFee(fee)}
                                title="Manage Payments & Receipts"
                              >
                                💳
                              </button>
                              <button
                                className="btn btn-ghost btn-icon"
                                onClick={() => handleEditClick(fee)}
                                title="Edit Record"
                              >
                                ✏️
                              </button>
                              {fee.studentId && !fee.leavingDate ? (
                                <button
                                  className="btn btn-ghost btn-icon"
                                  onClick={() => handleDeleteStudent(fee.studentId, fee.studentName)}
                                  title="Delete Student"
                                  style={{ color: 'var(--danger)' }}
                                >
                                  🗑️
                                </button>
                              ) : (
                                <button
                                  className="btn btn-ghost btn-icon"
                                  onClick={() => handlePermanentDelete(fee)}
                                  title="Delete Permanently"
                                  style={{ color: 'var(--danger)' }}
                                >
                                  🗑️
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      
      {activePaymentFee && (
        <PaymentModal 
          feeRecord={activePaymentFee} 
          onClose={() => setActivePaymentFee(null)} 
          onSuccess={() => {
            fetchFees();
          }} 
        />
      )}
    </div>
  );
}
