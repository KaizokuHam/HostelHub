import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function RoomForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    roomNumber: '',
    roomName: '',
    totalBeds: '',
    bedCharge: '',
    addBeds: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [currentBedsCount, setCurrentBedsCount] = useState(0);

  useEffect(() => {
    if (isEdit) {
      api.get(`/rooms/${id}`)
        .then((room) => {
          setCurrentBedsCount(room.totalBeds);
          setForm({
            roomNumber: room.roomNumber,
            roomName: room.roomName || '',
            totalBeds: room.totalBeds,
            addBeds: '',
            bedCharge: room.beds[0]?.monthlyCharge || '',
            description: room.description || '',
          });
        })
        .catch((err) => {
          toast.error(err.message);
          navigate('/rooms');
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, navigate]);

  const validate = () => {
    const errs = {};
    if (!form.roomNumber) errs.roomNumber = 'Room number is required';
    else if (parseInt(form.roomNumber) < 1) errs.roomNumber = 'Must be a positive number';
    
    if (!isEdit && form.totalBeds && (parseInt(form.totalBeds) < 0 || parseInt(form.totalBeds) > 50)) {
      errs.totalBeds = 'Must be between 0 and 50';
    }
    
    if (isEdit && form.addBeds && (parseInt(form.addBeds) < 0 || parseInt(form.addBeds) > 26)) {
      errs.addBeds = 'Can only add up to 26 beds at a time';
    }

    if (form.bedCharge && parseFloat(form.bedCharge) < 0) {
      errs.bedCharge = 'Must be 0 or more';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (isEdit) {
        const payload = {
          roomName: form.roomName || undefined,
          description: form.description || undefined,
        };
        if (form.addBeds) payload.addBeds = parseInt(form.addBeds);
        if (form.bedCharge !== '') payload.bedCharge = parseFloat(form.bedCharge);
        
        await api.put(`/rooms/${id}`, payload);
        toast.success('Room updated successfully');
      } else {
        const payload = {
          roomNumber: parseInt(form.roomNumber),
          roomName: form.roomName || undefined,
          totalBeds: form.totalBeds ? parseInt(form.totalBeds) : 0,
          bedCharge: form.bedCharge ? parseFloat(form.bedCharge) : 0,
          description: form.description || undefined,
        };
        await api.post('/rooms', payload);
        toast.success('Room created successfully');
      }
      navigate('/rooms');
    } catch (err) {
      toast.error(err.message || 'Failed to save room');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>{isEdit ? `Edit Room ${form.roomNumber}` : 'Create Room'}</h1>
          <p className="page-header-subtitle">
            {isEdit ? 'Update room details and manage beds' : 'Add a new room to the hostel'}
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              
              <div className="form-group">
                <label className="form-label" htmlFor="roomNumber">Room Number *</label>
                <input
                  id="roomNumber"
                  className="form-control"
                  type="number"
                  min="1"
                  placeholder="e.g. 101"
                  value={form.roomNumber}
                  onChange={handleChange('roomNumber')}
                  disabled={isEdit}
                />
                {errors.roomNumber && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.roomNumber}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="roomName">Room Name (Optional)</label>
                <input
                  id="roomName"
                  className="form-control"
                  type="text"
                  placeholder="e.g. Deluxe Room"
                  value={form.roomName}
                  onChange={handleChange('roomName')}
                />
              </div>

              {!isEdit ? (
                <div className="form-group">
                  <label className="form-label" htmlFor="totalBeds">Number of Beds (Optional)</label>
                  <input
                    id="totalBeds"
                    className="form-control"
                    type="number"
                    min="0"
                    max="50"
                    placeholder="Defaults to 0"
                    value={form.totalBeds}
                    onChange={handleChange('totalBeds')}
                  />
                  {errors.totalBeds && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.totalBeds}</span>}
                  {form.totalBeds > 0 && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                      Beds will be labeled: {Array.from({ length: Math.min(parseInt(form.totalBeds) || 0, 50) }, (_, i) => String.fromCharCode(65 + i)).slice(0, 10).join(', ')}{parseInt(form.totalBeds) > 10 ? '...' : ''}
                    </div>
                  )}
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label" htmlFor="addBeds">Add New Beds (Optional)</label>
                  <input
                    id="addBeds"
                    className="form-control"
                    type="number"
                    min="0"
                    max="26"
                    placeholder="Enter number of beds to add"
                    value={form.addBeds}
                    onChange={handleChange('addBeds')}
                  />
                  {errors.addBeds && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.addBeds}</span>}
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Current total: {currentBedsCount} bed(s)
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="bedCharge">Bed Charge (₹/month)</label>
                <input
                  id="bedCharge"
                  className="form-control"
                  type="number"
                  min="0"
                  step="100"
                  placeholder="Optional"
                  value={form.bedCharge}
                  onChange={handleChange('bedCharge')}
                />
                {errors.bedCharge && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.bedCharge}</span>}
                {isEdit && form.bedCharge !== '' && (
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    This will update the charge for ALL beds in this room.
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="roomDesc">Description</label>
                <textarea
                  id="roomDesc"
                  className="form-control"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  placeholder="Optional notes about this room..."
                  value={form.description}
                  onChange={handleChange('description')}
                />
              </div>

              <div className="form-actions full-width" style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/rooms')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : isEdit ? 'Update Room' : 'Create Room'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
