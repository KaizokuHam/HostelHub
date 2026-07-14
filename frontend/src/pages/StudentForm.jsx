import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import PhotoUpload from '../components/PhotoUpload';
import DocumentUpload from '../components/DocumentUpload';
import PaymentHistory from '../components/PaymentHistory';
import Timeline from '../components/Timeline';

export default function StudentForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    fatherName: '',
    mobile: '',
    emergencyContact: '',
    college: '',
    course: '',
    year: '',
    address: '',
    roomId: '',
    bedId: '',
    joiningDate: new Date().toISOString().split('T')[0],
    monthlyFee: '',
    securityDeposit: '',
    description: '',
    remarks: '',
  });
  const [photoPath, setPhotoPath] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [vacantBeds, setVacantBeds] = useState([]);
  const [currentBedId, setCurrentBedId] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timelineEvents, setTimelineEvents] = useState([]);

  // Fetch rooms list
  useEffect(() => {
    api.get('/rooms')
      .then(setRooms)
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (!isEdit) setLoading(false);
      });
  }, [isEdit]);

  // Fetch student data for edit mode
  useEffect(() => {
    if (isEdit) {
      api.get(`/students/${id}`)
        .then((student) => {
          setForm({
            name: student.name || '',
            fatherName: student.fatherName || '',
            mobile: student.mobile || '',
            emergencyContact: student.emergencyContact || '',
            college: student.college || '',
            course: student.course || '',
            year: student.year || '',
            address: student.address || '',
            roomId: student.roomId?.toString() || '',
            bedId: student.bedId?.toString() || '',
            joiningDate: student.joiningDate?.split('T')[0] || '',
            monthlyFee: student.monthlyFee?.toString() || '',
            securityDeposit: student.securityDeposit?.toString() || '',
            description: student.description || '',
            remarks: student.remarks || '',
          });
          setCurrentBedId(student.bedId);
          setPhotoPath(student.photoPath);
          setDocuments(student.documents || []);
          setTimelineEvents(student.timelineEvents || []);
        })
        .catch((err) => {
          toast.error(err.message);
          navigate('/students');
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, navigate]);

  // Fetch vacant beds when room changes
  useEffect(() => {
    if (form.roomId) {
      api.get(`/rooms/${form.roomId}/beds/vacant`)
        .then((beds) => {
          // In edit mode, include the student's current bed in the list
          if (isEdit && currentBedId) {
            const selectedRoom = rooms.find((r) => r.id === parseInt(form.roomId));
            const currentBed = selectedRoom?.beds?.find((b) => b.id === currentBedId);
            if (currentBed && !beds.find((b) => b.id === currentBedId)) {
              beds = [{ id: currentBed.id, bedLabel: currentBed.bedLabel, bedId: currentBed.bedId, monthlyCharge: currentBed.monthlyCharge }, ...beds];
            }
          }
          setVacantBeds(beds);
        })
        .catch(console.error);
    } else {
      setVacantBeds([]);
      setForm((prev) => ({ ...prev, bedId: '' }));
    }
  }, [form.roomId, isEdit, currentBedId, rooms]);

  const validate = () => {
    const errs = {};
    
    // Only Name is strictly required
    if (!form.name?.toString().trim()) {
      errs.name = 'Full Name is required';
    }

    if (form.mobile && !/^\d{10}$/.test(form.mobile.replace(/\D/g, ''))) {
      errs.mobile = 'Enter a valid 10-digit mobile number';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix validation errors');
      return;
    }

    setSubmitting(true);
    
    // Clean empty strings to null or undefined based on API expectations
    const payload = { ...form };
    Object.keys(payload).forEach(key => {
      if (payload[key] === '') payload[key] = undefined;
    });

    try {
      if (isEdit) {
        await api.put(`/students/${id}`, payload);
        toast.success('Student updated successfully');
      } else {
        const res = await api.post('/students', payload);
        toast.success('Student created. You can now upload their photo and documents.');
        navigate(`/students/${res.id}/edit`);
        return;
      }
      navigate('/students');
    } catch (err) {
      toast.error(err.message || err.error || 'Failed to save student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));

    if (field === 'roomId') {
      setForm((prev) => ({ ...prev, roomId: e.target.value, bedId: '' }));
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit Student' : 'Add Student'}</h1>
          <p className="page-header-subtitle">
            {isEdit ? 'Update student information and manage files' : 'Register a new student in the hostel'}
          </p>
        </div>
      </div>

      <div className="card">
        {isEdit && (
          <div className="card-body" style={{ paddingBottom: 0 }}>
            <PhotoUpload 
              studentId={id} 
              currentPhotoPath={photoPath} 
              onPhotoUpdated={setPhotoPath} 
            />
          </div>
        )}

        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              
              {/* --- Personal Information --- */}
              <div className="form-section-title" style={{ marginTop: 0 }}>Personal Information</div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="name">Full Name *</label>
                <input id="name" className="form-control" type="text" placeholder="Student's full name" value={form.name} onChange={handleChange('name')} />
                {errors.name && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fatherName">Father's Name</label>
                <input id="fatherName" className="form-control" type="text" placeholder="Optional" value={form.fatherName} onChange={handleChange('fatherName')} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="mobile">Mobile Number</label>
                <input id="mobile" className="form-control" type="tel" placeholder="10-digit number" value={form.mobile} onChange={handleChange('mobile')} />
                {errors.mobile && <span className="form-error" style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{errors.mobile}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="emergencyContact">Emergency Contact</label>
                <input id="emergencyContact" className="form-control" type="tel" placeholder="Optional" value={form.emergencyContact} onChange={handleChange('emergencyContact')} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="college">College</label>
                <input id="college" className="form-control" type="text" placeholder="Optional" value={form.college} onChange={handleChange('college')} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="course">Course</label>
                <input id="course" className="form-control" type="text" placeholder="Optional" value={form.course} onChange={handleChange('course')} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="year">Year</label>
                <select id="year" className="form-control" value={form.year} onChange={handleChange('year')}>
                  <option value="">Not Specified</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="5th Year">5th Year</option>
                  <option value="PG 1st Year">PG 1st Year</option>
                  <option value="PG 2nd Year">PG 2nd Year</option>
                </select>
              </div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="address">Address</label>
                <textarea id="address" className="form-control" style={{ minHeight: '80px', resize: 'vertical' }} placeholder="Optional residential address" value={form.address} onChange={handleChange('address')} />
              </div>

              {/* --- Hostel Information --- */}
              <div className="form-section-title" style={{ marginTop: '2rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--primary)', fontWeight: '600' }}>Hostel Assignment</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', width: '100%' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="roomId">Room</label>
                  <select id="roomId" className="form-control" value={form.roomId} onChange={handleChange('roomId')}>
                    <option value="">Not Assigned</option>
                    {rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        Room {room.roomNumber}
                        {room.roomName ? ` — ${room.roomName}` : ''}
                        {' '}({room.vacantBeds} bed{room.vacantBeds !== 1 ? 's' : ''} vacant)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="bedId">Bed</label>
                  <select
                    id="bedId"
                    className="form-control"
                    value={form.bedId}
                    onChange={handleChange('bedId')}
                    disabled={!form.roomId}
                  >
                    <option value="">{form.roomId ? 'Not Assigned' : 'Select a room first'}</option>
                    {vacantBeds.map((bed) => (
                      <option key={bed.id} value={bed.id}>
                        {bed.bedId} — ₹{bed.monthlyCharge?.toLocaleString()}/mo
                        {bed.id === currentBedId ? ' (current)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* --- Additional Information --- */}
              <div className="form-section-title" style={{ marginTop: '2rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', color: 'var(--primary)', fontWeight: '600' }}>Financials & Additional Info</div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem', width: '100%' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="joiningDate">Joining Date</label>
                  <input id="joiningDate" className="form-control" type="date" value={form.joiningDate} onChange={handleChange('joiningDate')} />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="monthlyFee">Monthly Fee (₹)</label>
                  <input id="monthlyFee" className="form-control" type="number" min="0" step="100" placeholder="Optional" value={form.monthlyFee} onChange={handleChange('monthlyFee')} />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="securityDeposit">Security Deposit (₹)</label>
                  <input id="securityDeposit" className="form-control" type="number" min="0" step="100" placeholder="Optional" value={form.securityDeposit} onChange={handleChange('securityDeposit')} />
                </div>
              </div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="description">Description / Notes</label>
                <textarea id="description" className="form-control" style={{ minHeight: '80px', resize: 'vertical' }} placeholder="Any additional notes..." value={form.description} onChange={handleChange('description')} />
              </div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="remarks">Remarks</label>
                <textarea id="remarks" className="form-control" style={{ minHeight: '80px', resize: 'vertical' }} placeholder="Student remarks..." value={form.remarks} onChange={handleChange('remarks')} />
              </div>

              {/* Actions */}
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => navigate('/students')}>
                  Back
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {isEdit && (
        <>
          <DocumentUpload 
            studentId={id}
            documents={documents}
            onDocumentAdded={(doc) => setDocuments(prev => [...prev, doc])}
            onDocumentDeleted={(docId) => setDocuments(prev => prev.filter(d => d.id !== docId))}
          />
          <PaymentHistory studentId={id} />
          
          <div className="card" style={{ marginTop: '2rem' }}>
            <div className="card-header">
              <h2>Student Timeline</h2>
            </div>
            <div className="card-body">
              <Timeline events={timelineEvents} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
